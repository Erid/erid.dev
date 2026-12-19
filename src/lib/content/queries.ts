import { getCollection, getEntry } from 'astro:content'
import { buildResume, type ResumeModel } from '../resume/model.ts'
import {
  compareProjects,
  type Education,
  type Entry,
  type Experience,
  type Profile,
  type Project,
  type Resume,
  type ResumeProfile,
  type Skill,
} from './schemas.ts'

export { compareProjects, type Entry }

/** Page-facing content queries. */
export async function getProfile(): Promise<Profile> {
  const entry = await getEntry('profile', 'profile')
  if (!entry) throw new Error('Missing profile content: src/content/profile.yaml')
  return entry.data
}

export async function getSkills(): Promise<Skill[]> {
  const entry = await getEntry('skills', 'skills')
  if (!entry) throw new Error('Missing skills content: src/content/skills.yaml')
  return entry.data.skills
}

export async function getResumeContent(): Promise<Resume> {
  const entry = await getEntry('resume', 'resume')
  if (!entry) throw new Error('Missing résumé content: src/content/resume.yaml')
  return entry.data
}

/** Résumé profiles, primary first. Content checks guarantee exactly one primary. */
export async function getResumeProfiles(): Promise<Entry<ResumeProfile>[]> {
  const entries = await getCollection('resumeProfiles')
  return entries
    .map(({ id, data }) => ({ id, data }))
    .sort((a, b) => Number(b.data.primary) - Number(a.data.primary) || a.id.localeCompare(b.id))
}

/** Composes one profile's résumé (the primary one when no id is given). */
export async function getResumeModel(website: string, profileId?: string): Promise<ResumeModel> {
  const [resume, profiles, experience, education, skills] = await Promise.all([
    getResumeContent(),
    getResumeProfiles(),
    getAllExperienceById(),
    getEducationById(),
    getSkills(),
  ])
  const profile = profileId
    ? profiles.find((entry) => entry.id === profileId)
    : profiles.find((entry) => entry.data.primary)
  if (!profile) throw new Error(`Missing résumé profile: ${profileId ?? 'primary'}`)
  return buildResume({ resume, profile, experience, education, skills, website })
}

/** Published roles, most recent first. */
export async function getExperience(): Promise<Entry<Experience>[]> {
  const entries = await getCollection('experience', ({ data }) => data.published)
  return entries.sort(compareExperience)
}

export async function getAllExperienceById(): Promise<Record<string, Experience>> {
  const entries = await getCollection('experience')
  return Object.fromEntries(entries.map((entry) => [entry.id, entry.data]))
}

export async function getEducationById(): Promise<Record<string, Education>> {
  const entries = await getCollection('education')
  return Object.fromEntries(entries.map((entry) => [entry.id, entry.data]))
}

export async function getProjects(): Promise<Entry<Project>[]> {
  const [entries, experienceById] = await Promise.all([
    getCollection('projects', ({ data }) => data.published),
    getAllExperienceById(),
  ])
  return entries.sort((a, b) => compareProjects(a, b, experienceById))
}

/** Returns published posts, newest first. Drafts never reach routes, navigation, or the sitemap. */
export async function getPosts() {
  const published = await getCollection('posts', ({ data }) => !data.draft)
  return published.sort((a, b) => b.data.publishedOn.localeCompare(a.data.publishedOn))
}

function compareExperience(a: Entry<Experience>, b: Entry<Experience>): number {
  // Current roles (no end) sort first, then by start date, newest first.
  const byEnd = (b.data.end ?? '9999-99').localeCompare(a.data.end ?? '9999-99')
  return byEnd !== 0 ? byEnd : b.data.start.localeCompare(a.data.start)
}
