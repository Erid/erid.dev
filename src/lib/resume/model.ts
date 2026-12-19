import { currentYearMonth, formatRange, formatRoleDuration } from '../content/dates.ts'
import type {
  Education,
  Experience,
  PrintDetail,
  Resume,
  ResumeProfile,
  Skill,
} from '../content/schemas.ts'

export interface ResumeRole {
  id: string
  /** Print-only: `brief` roles collapse into "Earlier experience", `hidden` ones are left out. */
  printDetail: PrintDetail
  title: string
  employer: string
  location: string | undefined
  range: string
  duration: string
  bullets: string[]
  technologies: string[]
}

export interface ResumeEducation {
  id: string
  institution: string
  qualification: string
  range: string
}

export interface ResumeSkillGroup {
  label: string
  items: string[]
}

export interface ResumeModel {
  profileId: string
  headline: string
  summary: string
  portraitInPdf: boolean
  website: string
  skillGroups: ResumeSkillGroup[]
  roles: ResumeRole[]
  education: ResumeEducation[]
  /** Core skills from skills.yaml, used by the social preview card. */
  skills: string[]
}

export interface ResumeSources {
  resume: Resume
  profile: { id: string; data: ResumeProfile }
  experience: Record<string, Experience>
  education: Record<string, Education>
  skills: readonly Skill[]
  website: string
  nowMonth?: string
}

/**
 * Builds one résumé profile (for example Staff or Senior) from the shared base and the same
 * normalized records the website uses. A profile only re-orders and re-words verified facts:
 * its headline, summary, skill-category order, and per-role print detail or bullets.
 */
export function buildResume({
  resume,
  profile,
  experience,
  education,
  skills,
  website,
  nowMonth = currentYearMonth(),
}: ResumeSources): ResumeModel {
  const overrides = new Map(profile.data.roles.map((role) => [role.experience, role]))
  const categories = new Map(resume.skillCategories.map((category) => [category.id, category]))

  return {
    profileId: profile.id,
    headline: profile.data.headline,
    summary: profile.data.summary,
    portraitInPdf: profile.data.portraitInPdf,
    website,
    skillGroups: profile.data.skills.flatMap((id) => {
      const category = categories.get(id)
      return category ? [{ label: category.label, items: category.items }] : []
    }),
    roles: resume.roles.flatMap((role) => {
      const entry = experience[role.experience]
      if (!entry?.published) return []
      const override = overrides.get(role.experience)
      return [
        {
          id: role.experience,
          printDetail: override?.printDetail ?? role.printDetail,
          title: entry.title,
          employer: entry.employer,
          location: entry.location,
          range: formatRange(entry.start, entry.end),
          duration: formatRoleDuration(entry.start, entry.end, nowMonth),
          bullets: firstNonEmpty(override?.bullets, role.bullets, entry.contributions),
          technologies: entry.technologies,
        },
      ]
    }),
    education: resume.education.flatMap((id) => {
      const entry = education[id]
      if (!entry) return []
      const subject = entry.subject ? `, ${entry.subject}` : ''
      return [
        {
          id,
          institution: entry.institution,
          qualification: `${entry.qualification}${subject}`,
          range: entry.end ? `${entry.start} – ${entry.end}` : entry.start,
        },
      ]
    }),
    skills: skills.map((skill) => skill.name),
  }
}

/** Roles shown in full in print, and the ones condensed into "Earlier experience". */
export function splitPrintedRoles(roles: readonly ResumeRole[]): {
  full: ResumeRole[]
  brief: ResumeRole[]
} {
  return {
    full: roles.filter((role) => role.printDetail === 'full'),
    brief: roles.filter((role) => role.printDetail === 'brief'),
  }
}

/** A URL as people type it ("github.com/name"), so parsers that read only text still get it. */
export function displayUrl(url: string): string {
  const { host, pathname } = new URL(url)
  return `${host.replace(/^www\./, '')}${pathname.replace(/\/$/, '')}`
}

function firstNonEmpty(...lists: (string[] | undefined)[]): string[] {
  return lists.find((list) => list && list.length > 0) ?? []
}
