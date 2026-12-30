import { z } from 'astro/zod'

// Fields that exist to present content on the homepage and in project dossiers, kept apart from the
// factual records in schemas.ts.

/** The homepage opening: headline, summary, and up to three proof points. */
export const heroSchema = z.object({
  // One entry per headline line. Wrap one phrase in *asterisks* to emphasize it.
  lines: z.array(z.string().min(1)).min(1).max(4),
  summary: z.string().min(1),
  proof: z
    .array(
      z.object({
        figure: z.string().min(1).max(24),
        label: z.string().min(1).max(120),
        highlight: z.boolean().default(false),
      }),
    )
    .max(3)
    .default([]),
})

/**
 * A short dossier: what was hard, what I did, and what changed. The site shows these as flowing text
 * without labels, so each one must read well as a full sentence on its own.
 */
export const briefSchema = z.preprocess(
  // Keystatic saves an untouched group with empty strings; that means "no brief".
  (value) => (isBlankGroup(value, ['challenge', 'contribution', 'outcome']) ? undefined : value),
  z
    .object({
      challenge: z.string().min(1).max(160),
      contribution: z.string().min(1).max(240),
      outcome: z.string().min(1).max(160),
      // Sets the outcome apart as a callout. Use it for at most one featured project.
      highlightOutcome: z.boolean().default(false),
    })
    .optional(),
)

/** One or more left-to-right flows, drawn as a small architecture diagram. */
export const diagramSchema = z.preprocess(
  (value) => (isBlankGroup(value, ['caption', 'lanes']) ? undefined : value),
  z
    .object({
      caption: z.string().min(1).max(60),
      lanes: z
        .array(
          z.object({
            // Names the lane; only needed when a diagram has more than one.
            label: z.string().max(24).default(''),
            stages: z
              .array(
                z.object({
                  title: z.string().min(1).max(32),
                  note: z.string().max(48).default(''),
                  highlight: z.boolean().default(false),
                }),
              )
              .min(2)
              .max(5),
          }),
        )
        .min(1)
        .max(2),
    })
    .optional(),
)

export type Hero = z.infer<typeof heroSchema>
export type Brief = NonNullable<z.infer<typeof briefSchema>>
export type Diagram = NonNullable<z.infer<typeof diagramSchema>>

function isBlankGroup(value: unknown, keys: string[]): boolean {
  if (value === null || value === '') return true
  if (typeof value !== 'object') return false
  const group = value as Record<string, unknown>
  return keys.every((key) => {
    const field = group[key]
    return field === undefined || field === '' || (Array.isArray(field) && field.length === 0)
  })
}
