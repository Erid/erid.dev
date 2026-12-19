import { defineCollection } from 'astro:content'
import { glob } from 'astro/loaders'
import {
  educationSchema,
  experienceSchema,
  postSchema,
  profileSchema,
  projectSchema,
  resumeProfileSchema,
  resumeSchema,
  skillsSchema,
} from './lib/content/schemas.ts'

// Keystatic writes singletons as bare YAML objects; the glob loader reads each as one entry.
const profile = defineCollection({
  loader: glob({ pattern: 'profile.yaml', base: './src/content' }),
  schema: profileSchema,
})

const skills = defineCollection({
  loader: glob({ pattern: 'skills.yaml', base: './src/content' }),
  schema: skillsSchema,
})

const resume = defineCollection({
  loader: glob({ pattern: 'resume.yaml', base: './src/content' }),
  schema: resumeSchema,
})

const resumeProfiles = defineCollection({
  loader: glob({ pattern: '*.yaml', base: './src/content/resume-profiles' }),
  schema: resumeProfileSchema,
})

const experience = defineCollection({
  loader: glob({ pattern: '*.yaml', base: './src/content/experience' }),
  schema: experienceSchema,
})

const education = defineCollection({
  loader: glob({ pattern: '*.yaml', base: './src/content/education' }),
  schema: educationSchema,
})

const projects = defineCollection({
  loader: glob({ pattern: '*.yaml', base: './src/content/projects' }),
  schema: projectSchema,
})

const posts = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/posts' }),
  schema: postSchema,
})

export const collections = {
  profile,
  skills,
  resume,
  resumeProfiles,
  experience,
  education,
  projects,
  posts,
}
