import { fullName, type Profile, type Skill } from './content/schemas.ts'
import { MONOGRAM } from './monogram.ts'
import type { ResumeModel } from './resume/model.ts'
import { OG_IMAGE_HEIGHT, OG_IMAGE_WIDTH } from './site.ts'

export interface SocialCardOptions {
  profile: Profile
  resume: ResumeModel
  portraitDataUri?: string | undefined
  /** `@font-face` rules with embedded files; the card is rendered without a server to fetch from. */
  fontFaces?: string
}

const CARD_SKILL_COUNT = 6

/**
 * Builds a short, mobile-friendly meta and Open Graph description (~100 characters) that fits
 * cleanly inside a phone link preview without truncating or repeating the title.
 */
export function buildHomeDescription(_profile: Profile, skills: readonly Skill[]): string {
  const coreSkills = skills
    .slice(0, CARD_SKILL_COUNT)
    .map((skill) => skill.name)
    .join(', ')
  return `15+ years building web and mobile products. ${coreSkills}.`
}

/**
 * Builds concise accessible alt text for the Open Graph preview card.
 */
export function buildSocialImageAlt(profile: Profile, skills: readonly Skill[]): string {
  const name = fullName(profile)
  const coreSkills = skills
    .slice(0, CARD_SKILL_COUNT)
    .map((skill) => skill.name)
    .join(', ')
  return `${name} — ${profile.headline} (${coreSkills})`
}

/**
 * Renders the 1200×630 link preview in the site's light theme. Text stays large because chat apps
 * show the card at phone size.
 */
export function renderSocialCardHtml({
  profile,
  resume,
  portraitDataUri,
  fontFaces = '',
}: SocialCardOptions): string {
  const name = fullName(profile)
  const skills = resume.skills.slice(0, CARD_SKILL_COUNT)

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>${escapeHtml(name)} — Social Preview</title>
    <style>
      ${fontFaces}
      *, *::before, *::after {
        box-sizing: border-box;
      }
      html, body {
        margin: 0;
        width: ${OG_IMAGE_WIDTH}px;
        height: ${OG_IMAGE_HEIGHT}px;
        overflow: hidden;
      }
      body {
        display: grid;
        grid-template-rows: 1fr auto;
        padding: 56px 64px 44px;
        /* Flat on purpose: gradients push the PNG past the 300 KB that chat apps accept. */
        background: #eae4d7;
        color: #211f1c;
        font-family: 'Inter', sans-serif;
        -webkit-font-smoothing: antialiased;
      }
      main {
        display: grid;
        grid-template-columns: 1fr ${portraitDataUri ? '318px' : ''};
        gap: 56px;
        align-items: center;
      }
      .mark {
        display: block;
        margin-bottom: 30px;
      }
      h1 {
        margin: 0 0 22px;
        font-family: 'Newsreader', serif;
        font-size: 92px;
        font-weight: 300;
        letter-spacing: -0.025em;
        line-height: 1;
      }
      .headline {
        margin: 0 0 16px;
        color: #124d3b;
        font-size: 33px;
        font-weight: 600;
        letter-spacing: -0.01em;
        line-height: 1.25;
      }
      .tagline {
        margin: 0;
        color: #565148;
        font-size: 27px;
      }
      .portrait {
        width: 318px;
        height: 340px;
        border: 1px solid #cbc2b0;
        border-radius: 12px;
        object-fit: cover;
        object-position: center 20%;
        box-shadow: 0 24px 48px -24px rgb(33 31 28 / 40%);
      }
      .skills {
        display: flex;
        justify-content: space-between;
        list-style: none;
        margin: 0;
        padding: 26px 0 0;
        border-top: 2px solid #cbc2b0;
        font-family: 'IBM Plex Mono', monospace;
        font-size: 25px;
        font-weight: 500;
        white-space: nowrap;
      }
    </style>
  </head>
  <body>
    <main>
      <div>
        <svg class="mark" width="64" height="64" viewBox="0 0 36 36" fill="none">
          <rect x="1.5" y="1.5" width="33" height="33" rx="5" stroke="#124d3b" stroke-width="1.5" />
          <path d="${MONOGRAM.e}" stroke="#211f1c" stroke-width="1.8" stroke-linecap="square" />
          <path d="${MONOGRAM.b}" stroke="#124d3b" stroke-width="1.8" stroke-linecap="square" />
        </svg>
        <h1>${escapeHtml(name)}</h1>
        <p class="headline">${escapeHtml(profile.headline)}</p>
        <p class="tagline">15+ years · Architect, Team Lead &amp; CTO</p>
      </div>
      ${
        portraitDataUri
          ? `<img class="portrait" src="${portraitDataUri}" alt="${escapeHtml(profile.portraitAlt ?? name)}" />`
          : ''
      }
    </main>
    <ul class="skills" aria-label="Core stack">
      ${skills.map((skill) => `<li>${escapeHtml(skill)}</li>`).join('\n      ')}
    </ul>
  </body>
</html>`
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}
