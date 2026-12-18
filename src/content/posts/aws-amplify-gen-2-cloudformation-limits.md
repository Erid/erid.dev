---
title: Working around CloudFormation resource limits in AWS Amplify Gen 2
summary: >-
  How I split initial AWS Amplify Gen 2 environment deployments into two batches
  with a small TypeScript helper to stay under CloudFormation's single-operation
  resource limit, plus the trade-offs involved.
publishedOn: '2025-11-14'
relatedExperience: empat-speech
draft: false
---

When we initially deployed the [Empat Speech](/experience/empat-speech/) backend on AWS Amplify Gen 2, spinning up a brand-new environment (such as a preview branch) could hit a hard CloudFormation ceiling:

> `CREATE_FAILED: exceeded the limit on the number of resources in a single stack operation`

Existing environments can continue receiving incremental updates, because each update only modifies a delta of resources. A fresh environment, however, tries to create every model, table, resolver, and relationship in one stack operation.

## Splitting initial deployments into batches

To work around this, I grouped the data models into batches:

1. **Batch 0 (first deploy):** deploy only the core models.
2. **Batch 1 (second deploy):** add the remaining models and any relationships pointing to them.

The main catch was that several core models referenced secondary models. Including those relationships in batch 0 fails because the target models do not exist yet, so those references also had to be gated behind the batch check.

## Keeping the Amplify `Schema` type stable

I controlled the active batch with an environment variable (`AMPLIFY_INITIAL_BATCH`) and a small TypeScript helper:

```typescript
// New environments start with batch 0.
export const DEPLOY_BATCH = parseInt(process.env.AMPLIFY_INITIAL_BATCH ?? '1', 10)

/**
 * Conditionally include a configuration/object fragment.
 *
 * At runtime, when the condition is falsy, an empty object is
 * returned so spreading (`...includeIf(...)`) adds nothing.
 * For the type system, we always return `T` so callers do not
 * need to cast at each use-site.
 */
export function includeIf<T extends object>(condition: boolean, value: T): T {
  if (!condition) return {} as T

  return value
}
```

Casting the empty `{}` to `T` is intentional: it keeps the generated Amplify `Schema` type stable across batches so application code always sees the full schema without sprinkling casts at every call site.

In the schema definition, secondary models are spread conditionally:

```typescript
export const schema = a.schema({
  ...coreModels,
  ...includeIf(DEPLOY_BATCH >= 1, secondaryModels),
})
```

And on any core model that references a secondary model, the relationship field uses the same guard:

```typescript
const Author = a.model({
  // ...
  ...includeIf(DEPLOY_BATCH >= 1, { books: a.hasMany('Book', 'authorId') }),
})
```

Because `DEPLOY_BATCH` is numeric, the pattern can be extended beyond two batches if a schema grows further.

## Environment variable configuration and safety

To make new environments default to the staged path without putting live stacks at risk:

- Set `AMPLIFY_INITIAL_BATCH` to `"0"` globally so every new environment (such as previews) starts on batch 0.
- Explicitly override existing long-lived environments (such as staging and production) to a high value like `"10"` so they never drop models by accident.
- Enable deletion protection on staging and production environments as an extra safeguard.

## Trade-offs

This workaround got new environments deploying reliably, but it is not an ideal permanent solution:

- **Cross-dependency discipline:** You have to stay aware of model cross-references and deployment order whenever you add or refactor models.
- **More complex automation:** Provisioning a new environment requires at least two deployment passes plus updating `AMPLIFY_INITIAL_BATCH` after the first pass succeeds.
- **Longer provisioning times:** Running two sequential deploys increases the time it takes to bring up a fresh environment.

---

I originally shared this workaround and discussion on [GitHub (aws-amplify/amplify-cli#14252)](https://github.com/aws-amplify/amplify-cli/issues/14252#issuecomment-3530732524).
