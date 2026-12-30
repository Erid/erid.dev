import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  formatApproximateDuration,
  formatDate,
  formatDay,
  formatRange,
  formatRoleDuration,
} from '../src/lib/content/dates.ts'
import {
  educationSchema,
  experienceSchema,
  profileSchema,
  resumeProfileSchema,
  resumeSchema,
} from '../src/lib/content/schemas.ts'
import { renderResumeDocx } from '../src/lib/resume/docx.ts'
import { buildResume, displayUrl, splitPrintedRoles } from '../src/lib/resume/model.ts'
import {
  buildHomeDescription,
  buildSocialImageAlt,
  renderSocialCardHtml,
} from '../src/lib/social-preview.ts'

const WEBSITE = 'https://example.test'

function role(overrides: Record<string, unknown> = {}) {
  return experienceSchema.parse({
    entry: 'x',
    employer: 'Acme',
    title: 'Engineer',
    start: '2020-01',
    contributions: ['From the role'],
    ...overrides,
  })
}

function resumeProfile(overrides: Record<string, unknown> = {}) {
  return {
    id: 'staff',
    data: resumeProfileSchema.parse({
      entry: 'Staff',
      label: 'Staff',
      primary: true,
      headline: 'Staff Engineer',
      summary: 'Summary',
      skills: ['backend', 'languages'],
      ...overrides,
    }),
  }
}

const SKILL_CATEGORIES = [
  { id: 'languages', label: 'Languages', items: ['TypeScript'] },
  { id: 'backend', label: 'Backend', items: ['Node.js', 'GraphQL'] },
  { id: 'testing', label: 'Testing', items: ['Playwright'] },
]

test('date labels keep the precision they were given', () => {
  assert.equal(formatDate('2023-12'), 'Dec 2023')
  assert.equal(formatDate('2011'), '2011')
  assert.equal(formatRange('2023-12'), 'Dec 2023 – Present')
  assert.equal(formatRange('2022-06', '2022-09'), 'Jun 2022 – Sep 2022')
  assert.equal(formatRoleDuration('2022-06', '2022-09'), '4 mos')
  assert.equal(formatRoleDuration('2022-09', '2023-12'), '1 yr 4 mos')
  assert.equal(formatRoleDuration('2023-12', undefined, '2026-10'), '2 yrs 11 mos')
  assert.equal(formatApproximateDuration(101), '~8 yrs')
  assert.equal(formatApproximateDuration(46), '~4 yrs')
  assert.equal(formatApproximateDuration(12), '~1 yr')
  assert.equal(formatDay('2026-10-07'), 'Oct 7, 2026')
})

test('a profile tailors wording and print detail over the shared résumé', () => {
  const experience = {
    one: role(),
    two: role({ title: 'Lead' }),
    three: role(),
    draft: role({ published: false }),
  }
  const education = {
    school: educationSchema.parse({
      entry: 's',
      institution: 'School',
      qualification: 'Degree',
      subject: 'Software',
      start: '2008',
      end: '2011',
    }),
  }
  const resume = resumeSchema.parse({
    roles: [
      { experience: 'one', bullets: ['Résumé wording'] },
      { experience: 'two', bullets: ['Shared wording'] },
      { experience: 'three', printDetail: 'brief' },
      { experience: 'draft' },
    ],
    skillCategories: SKILL_CATEGORIES,
    education: ['school'],
  })
  const sources = {
    resume,
    experience,
    education,
    skills: [{ name: 'TypeScript' }],
    website: WEBSITE,
  }

  const shared = buildResume({ ...sources, profile: resumeProfile(), nowMonth: '2021-01' })
  assert.equal(shared.headline, 'Staff Engineer')
  assert.deepEqual(shared.skills, ['TypeScript'])
  assert.equal(shared.roles[0]?.duration, '1 yr 1 mo')
  assert.deepEqual(
    shared.roles.map((r) => [r.id, r.printDetail, r.bullets]),
    [
      ['one', 'full', ['Résumé wording']],
      ['two', 'full', ['Shared wording']],
      ['three', 'brief', ['From the role']],
    ],
    'résumé bullets win over contributions, and drafts are excluded',
  )
  assert.deepEqual(
    shared.skillGroups.map((group) => group.label),
    ['Backend', 'Languages'],
    'the profile chooses and orders skill categories',
  )
  assert.equal(shared.education[0]?.range, '2008 – 2011')

  const tailored = buildResume({
    ...sources,
    profile: resumeProfile({
      headline: 'Senior Engineer',
      skills: ['testing'],
      roles: [
        { experience: 'two', bullets: ['Profile wording'] },
        { experience: 'three', printDetail: 'hidden' },
        { experience: 'one', printDetail: '' },
      ],
    }),
  })
  assert.equal(tailored.headline, 'Senior Engineer')
  assert.deepEqual(tailored.skillGroups, [{ label: 'Testing', items: ['Playwright'] }])
  assert.deepEqual(
    tailored.roles.map((r) => [r.id, r.printDetail, r.bullets[0]]),
    [
      ['one', 'full', 'Résumé wording'],
      ['two', 'full', 'Profile wording'],
      ['three', 'hidden', 'From the role'],
    ],
  )
  const { full, brief } = splitPrintedRoles(tailored.roles)
  assert.deepEqual(
    full.map((r) => r.id),
    ['one', 'two'],
  )
  assert.deepEqual(brief, [], 'hidden roles are neither full nor brief')
})

test('displayUrl prints a URL as people type it', () => {
  assert.equal(displayUrl('https://www.linkedin.com/in/erid/'), 'linkedin.com/in/erid')
  assert.equal(displayUrl('https://github.com/Erid'), 'github.com/Erid')
  assert.equal(displayUrl('https://erid.dev'), 'erid.dev')
})

test('renderResumeDocx generates a valid .docx archive from the résumé model', async () => {
  const profile = profileSchema.parse({
    firstName: 'Erid',
    lastName: 'Baldioceda',
    headline: 'Senior Full Stack Engineer',
    location: 'Costa Rica',
    introduction: 'Intro',
    hero: { lines: ['Headline'], summary: 'Summary' },
    links: [{ label: 'GitHub', url: 'https://github.com/Erid' }],
    languages: [{ name: 'English', proficiency: 'Full professional proficiency' }],
  })
  const model = buildResume({
    resume: resumeSchema.parse({
      roles: [
        { experience: 'one', bullets: ['Shipped software'] },
        { experience: 'old', printDetail: 'brief' },
      ],
      skillCategories: SKILL_CATEGORIES,
      education: ['school'],
    }),
    profile: resumeProfile(),
    experience: { one: role({ start: '2023-01' }), old: role({ title: 'Junior Developer' }) },
    education: {
      school: educationSchema.parse({
        entry: 'University — BSc',
        institution: 'University',
        qualification: 'BSc',
        start: '2010',
      }),
    },
    skills: [{ name: 'TypeScript' }, { name: 'React' }],
    website: WEBSITE,
  })

  const buffer = await renderResumeDocx({ profile, resume: model })
  // ZIP magic bytes: PK\x03\x04
  assert.equal(buffer[0], 0x50)
  assert.equal(buffer[1], 0x4b)
  assert.equal(buffer[2], 0x03)
  assert.equal(buffer[3], 0x04)
  assert.ok(buffer.includes(Buffer.from('word/document.xml')))
  const xml = await documentXml(buffer)
  assert.match(xml, /Backend: <\/w:t>.*Node\.js, GraphQL/s, 'skills read "Category: items"')
  assert.match(xml, /Earlier experience.*Junior Developer/s)
  assert.match(xml, /github\.com\/Erid/, 'links print their URL, not only a label')
})

test('social preview helpers lead with core skills and render the 1200x630 card HTML', () => {
  const profile = profileSchema.parse({
    firstName: 'Erid',
    lastName: 'Baldioceda',
    headline: 'Senior Full Stack & AI Engineer',
    location: 'Escazú, Costa Rica',
    introduction: 'I build web and mobile products from architecture through delivery.',
    hero: { lines: ['Headline'], summary: 'Summary' },
    links: [{ label: 'GitHub', url: 'https://github.com/Erid' }],
    languages: [{ name: 'English', proficiency: 'Full professional proficiency' }],
  })
  const skills = [{ name: 'React' }, { name: 'TypeScript' }, { name: 'Node.js' }]
  const description = buildHomeDescription(profile, skills)
  assert.equal(
    description,
    '15+ years building web and mobile products. React, TypeScript, Node.js.',
  )
  assert.ok(!description.startsWith('Erid Baldioceda'))

  const alt = buildSocialImageAlt(profile, skills)
  assert.match(alt, /Erid Baldioceda — Senior Full Stack & AI Engineer/)
  assert.match(alt, /React, TypeScript, Node\.js/)

  const model = buildResume({
    resume: resumeSchema.parse({
      roles: [{ experience: 'one' }],
      skillCategories: SKILL_CATEGORIES,
    }),
    profile: resumeProfile(),
    experience: { one: role({ end: '2023-12', technologies: ['React', 'TypeScript'] }) },
    education: {},
    skills,
    website: WEBSITE,
    nowMonth: '2024-01',
  })

  const html = renderSocialCardHtml({ profile, resume: model })
  assert.match(html, /Erid Baldioceda/)
  assert.match(html, /Senior Full Stack &amp; AI Engineer/)
  assert.match(html, /TypeScript/)
})

/** Reads word/document.xml from a .docx (a ZIP archive) without an unzip dependency. */
async function documentXml(docx: Buffer): Promise<string> {
  const { inflateRawSync } = await import('node:zlib')
  const name = Buffer.from('word/document.xml')
  const header = docx.indexOf(Buffer.concat([Buffer.from([0x50, 0x4b, 0x03, 0x04])]), 0)
  for (
    let offset = header;
    offset >= 0;
    offset = docx.indexOf(Buffer.from([0x50, 0x4b, 0x03, 0x04]), offset + 4)
  ) {
    const nameLength = docx.readUInt16LE(offset + 26)
    const extraLength = docx.readUInt16LE(offset + 28)
    if (!docx.subarray(offset + 30, offset + 30 + nameLength).equals(name)) continue
    const method = docx.readUInt16LE(offset + 8)
    const size = docx.readUInt32LE(offset + 18)
    const start = offset + 30 + nameLength + extraLength
    const data = docx.subarray(start, start + size)
    return (method === 8 ? inflateRawSync(data) : data).toString('utf8')
  }
  throw new Error('word/document.xml not found')
}
