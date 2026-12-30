import type {
  CaseStudy,
  Education,
  Experience,
  Post,
  Profile,
  Project,
  Resume,
  ResumeProfile,
} from './schemas.ts'

export interface ContentSet {
  profile?: Profile | undefined
  experience: Record<string, Experience>
  education: Record<string, Education>
  projects?: Record<string, Project>
  posts?: Record<string, Post>
  resume: Resume
  resumeProfiles: Record<string, ResumeProfile>
  /** Reports whether a path relative to src/assets exists; omitted in pure tests. */
  imageExists?: (src: string) => boolean
}

/** Checks relationships and constraints that per-file schemas cannot express. */
export function validateContent(content: ContentSet): string[] {
  return [
    ...checkDates(content),
    ...checkResume(content),
    ...checkResumeSkills(content),
    ...checkResumeProfiles(content),
    ...checkProjects(content),
    ...checkPosts(content),
    ...checkImages(content),
  ]
}

function checkDates({ experience, education }: ContentSet): string[] {
  const problems: string[] = []
  for (const [id, entry] of Object.entries(experience)) {
    if (entry.end && entry.end < entry.start) {
      problems.push(`experience/${id}: end ${entry.end} is before start ${entry.start}`)
    }
    problems.push(...checkCaseStudy(`experience/${id}`, entry.caseStudy))
  }
  for (const [id, entry] of Object.entries(education)) {
    if (entry.end && entry.end < entry.start) {
      problems.push(`education/${id}: end ${entry.end} is before start ${entry.start}`)
    }
  }
  return problems
}

function checkResume({ experience, education, resume }: ContentSet): string[] {
  const problems: string[] = []
  const seenRoles = new Set<string>()
  for (const role of resume.roles) {
    const entry = experience[role.experience]
    if (!entry) {
      problems.push(`resume: unknown experience "${role.experience}"`)
    } else if (!entry.published) {
      problems.push(`resume: experience "${role.experience}" is an unpublished draft`)
    }
    if (seenRoles.has(role.experience)) {
      problems.push(`resume: experience "${role.experience}" is listed twice`)
    }
    seenRoles.add(role.experience)
  }
  for (const id of resume.education) {
    if (!education[id]) problems.push(`resume: unknown education "${id}"`)
  }
  return problems
}

/**
 * Every résumé skill must be backed by a published role, so the skills section can never claim
 * something the experience does not show.
 */
function checkResumeSkills({ experience, resume }: ContentSet): string[] {
  const published = Object.values(experience).filter((entry) => entry.published)
  const technologies = new Set(published.flatMap((entry) => entry.technologies.map(normalize)))
  const prose = published.flatMap((entry) => entry.contributions).join('\n')
  const problems: string[] = []
  const seenIds = new Set<string>()
  for (const category of resume.skillCategories) {
    if (seenIds.has(category.id)) {
      problems.push(`resume: skill category "${category.id}" is listed twice`)
    }
    seenIds.add(category.id)
    for (const item of category.items) {
      if (!technologies.has(normalize(item)) && !mentions(prose, item)) {
        problems.push(
          `resume: skill "${item}" (${category.id}) is not in any published role; ` +
            'add it to the role where you used it',
        )
      }
    }
  }
  return problems
}

function normalize(value: string): string {
  return value.trim().toLowerCase()
}

/** Whole-word, case-insensitive match, so "SQL" is not satisfied by "PostgreSQL". */
function mentions(text: string, term: string): boolean {
  const escaped = term.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return new RegExp(`(^|[^\\p{L}\\p{N}])${escaped}($|[^\\p{L}\\p{N}])`, 'iu').test(text)
}

function checkResumeProfiles({ resume, resumeProfiles }: ContentSet): string[] {
  const problems: string[] = []
  const entries = Object.entries(resumeProfiles)
  const primaries = entries.filter(([, profile]) => profile.primary).map(([id]) => id)
  if (primaries.length !== 1) {
    problems.push(
      `resume-profiles: exactly one profile must be primary, found ${primaries.length}` +
        (primaries.length ? ` (${primaries.join(', ')})` : ''),
    )
  }
  const categories = new Set(resume.skillCategories.map((category) => category.id))
  const roles = new Set(resume.roles.map((role) => role.experience))
  for (const [id, profile] of entries) {
    for (const skill of profile.skills) {
      if (!categories.has(skill)) {
        problems.push(`resume-profiles/${id}: unknown skill category "${skill}"`)
      }
    }
    if (new Set(profile.skills).size !== profile.skills.length) {
      problems.push(`resume-profiles/${id}: a skill category is listed twice`)
    }
    const overridden = new Set<string>()
    for (const role of profile.roles) {
      if (!roles.has(role.experience)) {
        problems.push(`resume-profiles/${id}: role "${role.experience}" is not in resume roles`)
      }
      if (overridden.has(role.experience)) {
        problems.push(`resume-profiles/${id}: role "${role.experience}" is overridden twice`)
      }
      overridden.add(role.experience)
    }
  }
  return problems
}

function checkProjects({ experience, projects = {} }: ContentSet): string[] {
  const problems: string[] = []
  for (const [id, project] of Object.entries(projects)) {
    const related = project.relatedExperience
    if (related && !experience[related]) {
      problems.push(`projects/${id}: unknown related experience "${related}"`)
    }
    problems.push(...checkCaseStudy(`projects/${id}`, project.caseStudy))
    if (project.featured && !project.brief) {
      problems.push(`projects/${id}: featured project needs a brief`)
    }
  }
  return problems
}

function checkPosts({ experience, posts = {} }: ContentSet): string[] {
  const problems: string[] = []
  for (const [id, post] of Object.entries(posts)) {
    if (post.updatedOn && post.updatedOn < post.publishedOn) {
      problems.push(`posts/${id}: updatedOn is before publishedOn`)
    }
    const related = post.relatedExperience
    if (related && !experience[related]) {
      problems.push(`posts/${id}: unknown related experience "${related}"`)
    }
  }
  return problems
}

function checkImages({ profile, projects = {}, posts = {}, imageExists }: ContentSet): string[] {
  if (!imageExists) return []
  const problems: string[] = []
  const check = (owner: string, src: string | undefined) => {
    if (src && !imageExists(src)) problems.push(`${owner}: image "${src}" not found in src/assets`)
  }

  if (profile?.portrait && !profile.portraitAlt)
    problems.push('profile: portrait needs portraitAlt')
  check('profile', profile?.portrait)
  for (const [id, project] of Object.entries(projects)) {
    for (const image of project.images) check(`projects/${id}`, image.src)
  }
  for (const [id, post] of Object.entries(posts)) check(`posts/${id}`, post.cover?.src)
  return problems
}

/** A published case study must have the minimum sections that make it a story. */
function checkCaseStudy(owner: string, study: CaseStudy): string[] {
  if (!study.published) return []
  const missing = (['challenge', 'contribution'] as const).filter((key) => !study[key])
  return missing.map((key) => `${owner}: published case study is missing "${key}"`)
}
