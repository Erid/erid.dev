import { z } from 'astro/zod'
import { briefSchema, diagramSchema, heroSchema } from './showcase-schemas.ts'

// Single source of truth for content shape. Used by Astro collections and by
// scripts/content-check.ts. Keystatic's forms are declared separately in
// keystatic.config.ts; tests/keystatic-schema.test.ts keeps the field names aligned.

/** Keystatic saves untouched optional text fields as ''; treat that as "not provided". */
const emptyToUndefined = (value: unknown) => (value === '' || value === null ? undefined : value)

function optional<T extends z.ZodType>(schema: T) {
  return z.preprocess(emptyToUndefined, schema.optional())
}

const monthDate = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Use YYYY-MM')
const yearDate = z.string().regex(/^\d{4}$/, 'Use YYYY')
const isoDay = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/, 'Use YYYY-MM-DD')
const url = z.url({ protocol: /^https?$/ })
const timeZone = z.string().refine(isTimeZone, 'Use an IANA name such as America/Costa_Rica')
const textList = z.array(z.string().min(1)).default([])
const labeledLinks = z.array(z.object({ label: z.string().min(1), url })).default([])

const imageRef = z.object({
  // Path relative to src/assets, for example images/example.jpg.
  src: z.string().min(1),
  alt: z.string().min(1),
})

// A case study is published only when `published` is set; empty sections are not shown.
const caseStudySchema = z
  .object({
    published: z.boolean().default(false),
    challenge: optional(z.string()),
    contribution: optional(z.string()),
    decisions: optional(z.string()),
    outcomes: optional(z.string()),
  })
  .default({ published: false })

export const profileSchema = z.object({
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  headline: z.string().min(1),
  location: z.string().min(1),
  introduction: z.string().min(1),
  hero: heroSchema,
  // Short status beside the homepage role line; leave empty to hide it.
  availability: optional(z.string().max(40)),
  // One sentence naming the roles that would be a good fit.
  targetRoles: optional(z.string()),
  // IANA name, used to show the current local time.
  timeZone: optional(timeZone),
  biography: optional(z.string()),
  hobbies: z
    .array(
      z.object({
        name: z.string().min(1),
        description: optional(z.string()),
      }),
    )
    .default([]),
  links: labeledLinks,
  schedulingUrl: optional(url),
  languages: z
    .array(z.object({ name: z.string().min(1), proficiency: z.string().min(1) }))
    .default([]),
  // Path relative to src/assets.
  portrait: optional(z.string()),
  portraitAlt: optional(z.string()),
})

export const skillSchema = z.object({
  name: z.string().min(1),
  description: optional(z.string()),
})

export const skillsSchema = z.object({
  skills: z.array(skillSchema).min(1),
})

export const experienceSchema = z.object({
  entry: z.string().min(1),
  employer: z.string().min(1),
  title: z.string().min(1),
  // Month precision only; a missing `end` means the role is current.
  start: monthDate,
  end: optional(monthDate),
  location: optional(z.string()),
  employmentType: optional(z.enum(['Full-time', 'Contract'])),
  contributions: z.array(z.string().min(1)).min(1),
  technologies: textList,
  links: labeledLinks,
  caseStudy: caseStudySchema,
  // Shown among the homepage's selected roles; every published role stays on /experience/.
  featured: z.boolean().default(false),
  published: z.boolean().default(true),
})

export const educationSchema = z.object({
  entry: z.string().min(1),
  institution: z.string().min(1),
  qualification: z.string().min(1),
  subject: optional(z.string()),
  // Year precision, exactly as supplied.
  start: yearDate,
  end: optional(yearDate),
  details: optional(z.string()),
})

export const projectSchema = z.object({
  entry: z.string().min(1),
  title: z.string().min(1),
  order: z.preprocess(
    (value) => (value === '' || value === null ? undefined : value),
    z.number().int().optional(),
  ),
  // Short kind of work, such as "AI systems", shown above the title.
  category: optional(z.string().max(32)),
  summary: z.string().min(1),
  // Required for featured projects; see checkProjects in validate.ts.
  brief: briefSchema,
  diagram: diagramSchema,
  role: optional(z.string()),
  date: optional(monthDate),
  technologies: textList,
  outcomes: textList,
  // Link types stay separate so labels can never blur a demo, source, and case study.
  demoUrl: optional(url),
  apiDocsUrl: optional(url),
  features: z
    .array(z.object({ name: z.string().min(1), description: z.string().min(1) }))
    .default([]),
  videoUrl: optional(url),
  repositoryUrl: optional(url),
  images: z.array(imageRef).default([]),
  // Experience entry ID this project belongs to, when it was professional work.
  relatedExperience: optional(z.string()),
  caseStudy: caseStudySchema,
  featured: z.boolean().default(false),
  published: z.boolean().default(false),
})

/** Frontmatter of a post; the body is the Markdoc content of the same file. */
export const postSchema = z.object({
  title: z.string().min(1),
  summary: z.string().min(1),
  publishedOn: isoDay,
  updatedOn: optional(isoDay),
  // Experience entry ID this article relates to, when tied to a specific role.
  relatedExperience: optional(z.string()),
  // Keystatic saves an untouched cover as { src: '', alt: '' }; that means "no cover".
  cover: z.preprocess(
    (value) =>
      typeof value === 'object' && value && 'src' in value && value.src === '' ? undefined : value,
    imageRef.optional(),
  ),
  draft: z.boolean().default(true),
})

// How much of a role the printed résumé shows. The website always shows every role in full;
// `brief` keeps only title, employer, and dates in print, and `hidden` drops it from print.
const printDetail = z.enum(['full', 'brief', 'hidden'])

/** Shared résumé base: role order, print detail, the skill catalog, and education. */
export const resumeSchema = z.object({
  // Order here is the order shown on the résumé.
  roles: z
    .array(
      z.object({
        experience: z.string().min(1),
        printDetail: printDetail.default('full'),
        // Résumé-specific wording; when empty the role's own contributions are used.
        bullets: textList,
      }),
    )
    .min(1),
  // Each item must be backed by a published role's technologies or contributions.
  skillCategories: z
    .array(
      z.object({
        id: z.string().regex(/^[a-z0-9-]+$/, 'Use lowercase letters, digits, and dashes'),
        label: z.string().min(1),
        items: z.array(z.string().min(1)).min(1),
      }),
    )
    .default([]),
  education: textList,
})

/**
 * A résumé profile (for example Staff or Senior) tailors the shared base: its own headline,
 * summary, skill-category order, and optional per-role overrides. The primary profile is the
 * public one; the others are only rendered for local exports.
 */
export const resumeProfileSchema = z.object({
  entry: z.string().min(1),
  label: z.string().min(1),
  primary: z.boolean().default(false),
  headline: z.string().min(1),
  summary: z.string().min(1),
  // Category ids from resume.skillCategories, in display order.
  skills: z.array(z.string().min(1)).min(1),
  // US-market résumés usually omit photos, so printed copies leave it out unless enabled.
  portraitInPdf: z.boolean().default(false),
  roles: z
    .array(
      z.object({
        experience: z.string().min(1),
        printDetail: optional(printDetail),
        bullets: textList,
      }),
    )
    .default([]),
})

export type Profile = z.infer<typeof profileSchema>

export interface Entry<T> {
  id: string
  data: T
}

export function fullName(profile: Pick<Profile, 'firstName' | 'lastName'>): string {
  return `${profile.firstName} ${profile.lastName}`
}

export function compareProjects(
  a: Entry<Project>,
  b: Entry<Project>,
  experienceById: Record<string, Experience>,
): number {
  const aOrder = a.data.order ?? Number.POSITIVE_INFINITY
  const bOrder = b.data.order ?? Number.POSITIVE_INFINITY
  if (aOrder !== bOrder) return aOrder - bOrder

  const effectiveDate = (project: Project): string => {
    if (project.date) return project.date
    const role = project.relatedExperience ? experienceById[project.relatedExperience] : undefined
    if (!role) return ''
    return role.end ?? '9999-99'
  }
  const byDate = effectiveDate(b.data).localeCompare(effectiveDate(a.data))
  return byDate !== 0 ? byDate : a.data.title.localeCompare(b.data.title)
}
export type Skill = z.infer<typeof skillSchema>
export type Skills = z.infer<typeof skillsSchema>
export type Experience = z.infer<typeof experienceSchema>
export type Education = z.infer<typeof educationSchema>
export type Project = z.infer<typeof projectSchema>
export type Post = z.infer<typeof postSchema>
export type Resume = z.infer<typeof resumeSchema>
export type ResumeProfile = z.infer<typeof resumeProfileSchema>
export type PrintDetail = z.infer<typeof printDetail>
export type CaseStudy = z.infer<typeof caseStudySchema>

function isTimeZone(value: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: value })
    return true
  } catch {
    return false
  }
}
