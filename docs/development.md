# Development

- Requires Node 24+ and pnpm (version pinned in `package.json`). Run `pnpm install`.
- `pnpm dev` serves the site and the local-only Keystatic editor at <http://127.0.0.1:4321/keystatic>.
- `pnpm fix` applies autofixes. See the complete `pnpm check` sequence below.

## TypeScript 7 and the TypeScript 6 compatibility package

`typescript` is aliased to `@typescript/typescript6` because ESLint (typescript-eslint) and Astro's
language tooling still need the TypeScript 6 JavaScript API. The native TypeScript 7 compiler is
installed as `@typescript/native` and run directly by `pnpm typecheck` (its `tsc` bin collides with
the alias, so the script calls it by path). `astro check` additionally checks `.astro` files and
uses the TypeScript 6 API, so not every tool runs on TypeScript 7. Remove the alias once those
tools support TypeScript 7.

## Editor exclusion

`astro.config.ts` adds Keystatic only when the process is `astro dev`. Builds and previews omit the
integration; `dist/` contains no editor routes.


## Checks

`pnpm check` runs, in order: lint, format check, typecheck, content check, unit tests, build,
`verify:build`, and browser tests (`test:e2e`, which needs `pnpm exec playwright install chromium`).
`pnpm typecheck` runs `sst install` first, which downloads SST's provider types but provisions
nothing and needs no credentials; `sst.config.ts` has its own `tsconfig.sst.json` because SST's
generated types do not satisfy the strict site configuration.

CI (`.github/workflows/ci.yml`) runs `pnpm check` without secrets. See [deployment.md](deployment.md).

## Résumé downloads

The résumé is one shared base plus profiles. `src/content/resume.yaml` holds the role order,
each role's print detail, the skill catalog, and education. Each file in
`src/content/resume-profiles/` (Staff, Senior) sets a headline, summary, which skill categories
to show and in what order, and optional per-role overrides. Exactly one profile is `primary`:
it is the website's `/resume/` page and the public PDF and Word downloads.

`printDetail` only affects print: `brief` lists a role under "Earlier experience", `hidden`
leaves it out. The website always shows every role in full. `pnpm content:check` fails if a
skill is not in a published role's technologies or contributions.

Run `pnpm resumes` to export every profile to the ignored `profile/resumes/` folder: a human
PDF, an ATS PDF (one column, no portrait, visible URLs), and a Word file for each. Local exports
default to erid.dev even when .env points to staging; override with
`SITE_DOMAIN=example.com pnpm resumes`. This build also creates `/resume/<profile>/` pages in
`dist/` to print from, so run `pnpm build` again before deploying; `pnpm verify:build` fails while
they are there. Check the PDFs for page breaks, and paste an ATS copy into a plain-text editor
to confirm its reading order.
