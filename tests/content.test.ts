import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  compareProjects,
  educationSchema,
  experienceSchema,
  fullName,
  postSchema,
  profileSchema,
  projectSchema,
  resumeProfileSchema,
  resumeSchema,
} from '../src/lib/content/schemas.ts'
import { parseEmphasis, parseInlineCode, parseProseBlocks } from '../src/lib/content/prose.ts'
import { buildSkillSummaries, formatDuration } from '../src/lib/content/skills.ts'
import type { ContentSet } from '../src/lib/content/validate.ts'
import { validateContent } from '../src/lib/content/validate.ts'

function baseExperience(overrides: Record<string, unknown> = {}) {
  return experienceSchema.parse({
    entry: 'Role',
    employer: 'Acme',
    title: 'Engineer',
    start: '2020-01',
    contributions: ['Built APIs with PostgreSQL.'],
    technologies: ['TypeScript'],
    ...overrides,
  })
}

function baseProfile(overrides: Record<string, unknown> = {}) {
  return resumeProfileSchema.parse({
    entry: 'Staff',
    label: 'Staff Engineer',
    primary: true,
    headline: 'Staff Engineer',
    summary: 'Summary',
    skills: ['languages'],
    ...overrides,
  })
}

function baseResume(overrides: Record<string, unknown> = {}) {
  return resumeSchema.parse({
    roles: [{ experience: 'acme' }],
    skillCategories: [{ id: 'languages', label: 'Languages', items: ['TypeScript'] }],
    ...overrides,
  })
}

function baseSet(overrides: Partial<ContentSet> = {}): ContentSet {
  return {
    experience: { acme: baseExperience() },
    education: {
      school: educationSchema.parse({
        entry: 'School',
        institution: 'School',
        qualification: 'Degree',
        start: '2008',
      }),
    },
    resume: baseResume(),
    resumeProfiles: { staff: baseProfile() },
    ...overrides,
  }
}

function profileInput(overrides: Record<string, unknown> = {}) {
  return {
    firstName: 'Erid',
    lastName: 'Baldioceda',
    headline: 'Senior Full Stack Engineer',
    location: 'Costa Rica',
    introduction: 'Intro',
    hero: { lines: ['Building *things*'], summary: 'Summary' },
    ...overrides,
  }
}

const brief = { challenge: 'It was hard.', contribution: 'I built it.', outcome: 'It works.' }

function projectInput(overrides: Record<string, unknown> = {}) {
  return { entry: 'Tool', title: 'Tool', summary: 'Summary', published: true, ...overrides }
}

test('a consistent content set has no problems', () => {
  assert.deepEqual(validateContent(baseSet()), [])
})

test('resume references to unknown experience or education are reported', () => {
  const resume = baseResume({ roles: [{ experience: 'missing' }], education: ['nowhere'] })
  const problems = validateContent(baseSet({ resume }))
  assert.equal(problems.length, 2)
})

test('duplicate résumé roles and draft roles are reported', () => {
  const resume = baseResume({ roles: [{ experience: 'acme' }, { experience: 'acme' }] })
  const draft = { acme: baseExperience({ published: false }) }
  assert.equal(validateContent(baseSet({ resume })).length, 1)
  assert.ok(
    validateContent(baseSet({ experience: draft })).some((p) => p.includes('unpublished draft')),
  )
})

test('résumé skills must be backed by a published role’s technologies or contributions', () => {
  const resume = (items: string[]) =>
    baseResume({ skillCategories: [{ id: 'languages', label: 'Languages', items }] })
  assert.deepEqual(validateContent(baseSet({ resume: resume(['typescript', 'postgresql']) })), [])
  // Whole words only: "SQL" is not backed by "PostgreSQL".
  const problems = validateContent(baseSet({ resume: resume(['SQL', 'DynamoDB']) }))
  assert.equal(problems.length, 2)
  assert.match(problems[0] ?? '', /"SQL".*add it to the role/)
  const draftOnly = { acme: baseExperience({ published: false }) }
  assert.ok(
    validateContent(baseSet({ experience: draftOnly })).some((p) => p.includes('"TypeScript"')),
    'a draft role does not back a skill',
  )
})

test('résumé profiles need one primary and known categories and roles', () => {
  const problems = (resumeProfiles: ContentSet['resumeProfiles']) =>
    validateContent(baseSet({ resumeProfiles }))
  assert.equal(problems({ a: baseProfile(), b: baseProfile() }).length, 1, 'two primaries')
  assert.equal(problems({ a: baseProfile({ primary: false }) }).length, 1, 'no primary')
  assert.equal(problems({ a: baseProfile({ skills: ['languages', 'nope'] }) }).length, 1)
  assert.equal(
    problems({ a: baseProfile({ roles: [{ experience: 'elsewhere' }] }) }).length,
    1,
    'overrides must name a shared résumé role',
  )
})

test('end dates before start dates are reported', () => {
  const experience = { acme: baseExperience({ end: '2019-12' }) }
  assert.equal(validateContent(baseSet({ experience })).length, 1)
})

test('posts referencing unknown relatedExperience are reported', () => {
  const validPost = postSchema.parse({
    title: 'Note',
    summary: 'Summary',
    publishedOn: '2025-11-14',
    relatedExperience: 'acme',
    draft: false,
  })
  assert.deepEqual(validateContent(baseSet({ posts: { note: validPost } })), [])

  const brokenPost = postSchema.parse({
    title: 'Note',
    summary: 'Summary',
    publishedOn: '2025-11-14',
    relatedExperience: 'missing',
    draft: false,
  })
  const problems = validateContent(baseSet({ posts: { note: brokenPost } }))
  assert.equal(problems.length, 1)
  assert.match(problems[0] ?? '', /unknown related experience "missing"/)
})

test('date precision is enforced and empty optional fields count as absent', () => {
  assert.throws(() => baseExperience({ start: '2020' }))
  assert.throws(() => baseExperience({ start: '2020-13' }))
  const entry = baseExperience({ end: '', employmentType: '', location: '' })
  assert.equal(entry.end, undefined)
  assert.equal(entry.employmentType, undefined)
})

test('profile firstName and lastName format as fullName', () => {
  const profile = profileSchema.parse(profileInput())
  assert.equal(fullName(profile), 'Erid Baldioceda')
})

test('profile schedulingUrl accepts https URLs and normalizes empty values', () => {
  const base = profileInput()
  const parsedValid = profileSchema.parse({
    ...base,
    schedulingUrl: 'https://meet.erid.dev',
  })
  assert.equal(parsedValid.schedulingUrl, 'https://meet.erid.dev')

  const parsedEmpty = profileSchema.parse({ ...base, schedulingUrl: '' })
  assert.equal(parsedEmpty.schedulingUrl, undefined)

  const parsedNull = profileSchema.parse({ ...base, schedulingUrl: null })
  assert.equal(parsedNull.schedulingUrl, undefined)

  assert.throws(() => profileSchema.parse({ ...base, schedulingUrl: 'javascript:alert(1)' }))
})

test('the profile time zone must be a real IANA name, and blank homepage fields count as absent', () => {
  const parsed = profileSchema.parse(profileInput({ timeZone: 'America/Costa_Rica' }))
  assert.equal(parsed.timeZone, 'America/Costa_Rica')
  assert.throws(() => profileSchema.parse(profileInput({ timeZone: 'Costa Rica' })))

  const blank = profileSchema.parse(profileInput({ availability: '', targetRoles: '' }))
  assert.equal(blank.availability, undefined)
  assert.equal(blank.targetRoles, undefined)
})

test('project briefs enforce their length limits', () => {
  const parse = (overrides: Record<string, unknown>) =>
    projectSchema.parse(projectInput({ brief: { ...brief, ...overrides } }))
  assert.equal(parse({}).brief?.highlightOutcome, false)
  assert.throws(() => parse({ challenge: 'x'.repeat(161) }))
  assert.throws(() => parse({ contribution: 'x'.repeat(241) }))
  assert.throws(() => parse({ outcome: 'x'.repeat(161) }))
  assert.throws(() => parse({ outcome: '' }), 'a half-written brief is an error, not an absent one')
})

test('groups the editor saves untouched count as absent', () => {
  const project = projectSchema.parse(
    projectInput({
      brief: { challenge: '', contribution: '', outcome: '', highlightOutcome: false },
      diagram: { caption: '', lanes: [] },
    }),
  )
  assert.equal(project.brief, undefined)
  assert.equal(project.diagram, undefined)
})

test('a featured project without a brief is reported', () => {
  const problems = (overrides: Record<string, unknown>) =>
    validateContent(baseSet({ projects: { tool: projectSchema.parse(projectInput(overrides)) } }))
  assert.match(problems({ featured: true })[0] ?? '', /projects\/tool: featured project needs/)
  assert.deepEqual(problems({ featured: true, brief }), [])
  assert.deepEqual(problems({ featured: false }), [])
})

test('parseEmphasis marks the asterisk-wrapped phrase and leaves plain lines whole', () => {
  assert.deepEqual(parseEmphasis('systems *from architecture* on'), [
    { text: 'systems ', emphasis: false },
    { text: 'from architecture', emphasis: true },
    { text: ' on', emphasis: false },
  ])
  assert.deepEqual(parseEmphasis('no emphasis'), [{ text: 'no emphasis', emphasis: false }])
})

test('projects sort by explicit order first, then by date and title', () => {
  const makeProject = (id: string, overrides: Record<string, unknown>) => ({
    id,
    data: projectSchema.parse({
      entry: id,
      title: id,
      summary: 'Summary',
      published: true,
      ...overrides,
    }),
  })
  const items = [
    makeProject('unranked-newer', { date: '2026-10', order: null }),
    makeProject('second', { date: '2020-01', order: 2 }),
    makeProject('first', { date: '2018-05', order: 1 }),
    makeProject('unranked-older', { date: '2023-01' }),
  ]
  const sorted = [...items].sort((a, b) => compareProjects(a, b, {}))
  assert.deepEqual(
    sorted.map((item) => item.id),
    ['first', 'second', 'unranked-newer', 'unranked-older'],
  )
})

test('buildSkillSummaries merges overlapping and shared boundary months across roles', () => {
  const roles = [
    {
      id: 'catch-health',
      data: baseExperience({
        employer: '(catch) health',
        title: 'Sr. Full Stack Engineer',
        start: '2022-09',
        end: '2023-12',
        technologies: ['React', 'TypeScript'],
      }),
    },
    {
      id: 'clevertech',
      data: baseExperience({
        employer: 'Clevertech',
        title: 'Sr. Full Stack Developer',
        start: '2022-06',
        end: '2022-09',
        technologies: ['React'],
      }),
    },
  ]

  const summaries = buildSkillSummaries(
    [{ name: 'React', description: 'UI library' }, { name: 'TypeScript' }],
    roles,
    [],
    '2026-10',
  )

  const react = summaries.find((s) => s.name === 'React')
  const ts = summaries.find((s) => s.name === 'TypeScript')
  assert.ok(react)
  assert.ok(ts)
  // Jun 2022 through Dec 2023 inclusive = 19 months (Sep 2022 shared boundary is counted once).
  assert.equal(react.totalMonths, 19)
  assert.equal(react.totalDuration, '1 yr 7 mos')
  assert.equal(react.roles.length, 2)
  assert.equal(ts.totalMonths, 16)
  assert.equal(formatDuration(12), '1 yr')
})

test('parseInlineCode splits inline backtick spans and leaves plain text intact', () => {
  assert.deepEqual(parseInlineCode('Run `pnpm content:check` in `src/content/`.'), [
    { type: 'text', value: 'Run ' },
    { type: 'code', value: 'pnpm content:check' },
    { type: 'text', value: ' in ' },
    { type: 'code', value: 'src/content/' },
    { type: 'text', value: '.' },
  ])
  assert.deepEqual(parseInlineCode('No code here'), [{ type: 'text', value: 'No code here' }])
})

test('parseProseBlocks extracts fenced code blocks and paragraphs with inline code', () => {
  const input = [
    'First paragraph with `pnpm dev` and `/keystatic`.',
    '',
    '```sh',
    'pnpm fix',
    '',
    'pnpm check',
    '```',
    '',
    'Closing paragraph.',
  ].join('\n')

  assert.deepEqual(parseProseBlocks(input), [
    {
      type: 'paragraph',
      segments: [
        { type: 'text', value: 'First paragraph with ' },
        { type: 'code', value: 'pnpm dev' },
        { type: 'text', value: ' and ' },
        { type: 'code', value: '/keystatic' },
        { type: 'text', value: '.' },
      ],
    },
    {
      type: 'code',
      language: 'sh',
      code: 'pnpm fix\n\npnpm check',
    },
    {
      type: 'paragraph',
      segments: [{ type: 'text', value: 'Closing paragraph.' }],
    },
  ])
})
