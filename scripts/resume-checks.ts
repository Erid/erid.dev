import { readFileSync } from 'node:fs'
import { inflateSync } from 'node:zlib'
import type { Page } from 'playwright'
import type { Profile } from '../src/lib/content/schemas.ts'
import { displayUrl, type ResumeModel } from '../src/lib/resume/model.ts'
import { OG_IMAGE_HEIGHT, OG_IMAGE_PATH, OG_IMAGE_WIDTH } from '../src/lib/site.ts'

export type Layout = 'human' | 'ats'

// Visible section headings, in reading order, that each PDF layout must produce.
const EXPECTED_HEADINGS: Record<Layout, string[]> = {
  human: ['Summary', 'Skills', 'Education', 'Languages', 'Experience', 'Earlier experience'],
  ats: ['Summary', 'Skills', 'Experience', 'Earlier experience', 'Education', 'Languages'],
}

/**
 * Checks what the PDF will contain, in print media: identity, visible section order, printed
 * roles, links, and that nothing in the sheet is positioned. Chrome writes PDF text in paint
 * order, so a positioned box would be read after everything else by an ATS parser.
 */
export async function verifyRenderedResumeDom(
  page: Page,
  expectedName: string,
  resume: ResumeModel,
  profile: Profile,
  layout: Layout,
): Promise<void> {
  const label = `${resume.profileId}/${layout}`
  const rendered = await page.evaluate(() => {
    const sheet = document.querySelector<HTMLElement>('.resume-sheet')
    if (!sheet) return undefined
    const visible = (el: Element) => el.getClientRects().length > 0
    const elements = Array.from(sheet.querySelectorAll('*')).filter(visible)
    return {
      name: sheet.querySelector('h1')?.textContent?.trim() ?? '',
      text: sheet.innerText,
      headings: elements.filter((el) => el.tagName === 'H2').map((el) => el.textContent?.trim()),
      positioned: elements
        .filter((el) => getComputedStyle(el).position !== 'static')
        .map((el) => `${el.tagName.toLowerCase()}.${el.className}`),
      portrait: Array.from(sheet.querySelectorAll('.portrait')).some(visible),
      hrefs: Array.from(sheet.querySelectorAll('a[href]')).map((a) => a.getAttribute('href')),
    }
  })
  if (!rendered) throw new Error(`${label}: missing .resume-sheet`)

  const problems: string[] = []
  if (rendered.name !== expectedName) problems.push(`h1 is "${rendered.name}"`)
  const expected = EXPECTED_HEADINGS[layout]
  if (rendered.headings.join(' > ') !== expected.join(' > ')) {
    problems.push(`section order is ${rendered.headings.join(' > ')}`)
  }
  if (rendered.positioned.length > 0) {
    problems.push(`positioned elements break reading order: ${rendered.positioned.join(', ')}`)
  }
  if (rendered.portrait && (layout === 'ats' || !resume.portraitInPdf)) {
    problems.push('portrait is shown')
  }
  if (!rendered.text.includes(resume.headline)) problems.push('headline is missing')
  for (const url of [resume.website, ...profile.links.map((link) => link.url)]) {
    if (!rendered.hrefs.includes(url)) problems.push(`link ${url} is missing`)
    if (layout === 'ats' && !rendered.text.includes(displayUrl(url))) {
      problems.push(`URL text ${displayUrl(url)} is missing`)
    }
  }
  for (const role of resume.roles) {
    const shown = [role.title, role.employer, role.range].every((part) =>
      rendered.text.includes(part),
    )
    if (role.printDetail !== 'hidden' && !shown) {
      problems.push(`role "${role.title}, ${role.employer}" is missing`)
    }
    if (role.printDetail === 'full' && !rendered.text.includes(role.bullets[0] ?? '')) {
      problems.push(`role "${role.title}, ${role.employer}" is missing its bullets`)
    }
  }

  if (problems.length > 0) {
    throw new Error(`Résumé ${label} failed checks:\n  - ${problems.join('\n  - ')}`)
  }
}

export function verifyPdfArtifact(
  pdfPath: string,
  websiteUrl: string,
  links: { label: string; url: string }[],
  bytes: Buffer = readFileSync(pdfPath),
): number {
  const raw = bytes.toString('latin1')
  if (!raw.startsWith('%PDF-')) {
    throw new Error(`Invalid PDF header in ${pdfPath}`)
  }

  const pageMatches = raw.match(/\/Type\s*\/Page\b(?!s)/g) ?? []
  const pageCount = pageMatches.length
  if (pageCount < 1 || pageCount > 2) {
    throw new Error(`Expected ${pdfPath} to be 1–2 pages, got ${pageCount} pages`)
  }

  for (const expectedUrl of [websiteUrl, ...links.map((l) => l.url)]) {
    const normalized = new URL(expectedUrl).href
    if (!raw.includes(`/URI (${expectedUrl})`) && !raw.includes(`/URI (${normalized})`)) {
      throw new Error(`Résumé PDF is missing clickable link annotation for ${expectedUrl}`)
    }
  }

  if (mapsTextToLigatures(bytes)) {
    throw new Error(`${pdfPath} stores joined letters such as "ffi" as one character`)
  }

  return pageCount
}

/**
 * Looks in the PDF's character maps, which decide what copying, searching, and ATS parsers read, for
 * the single-character ligatures U+FB00 to U+FB06.
 */
function mapsTextToLigatures(bytes: Buffer): boolean {
  const raw = bytes.toString('latin1')
  for (const match of raw.matchAll(/stream\r?\n([\s\S]*?)\r?\nendstream/g)) {
    let content: string
    try {
      content = inflateSync(Buffer.from(match[1] ?? '', 'latin1')).toString('latin1')
    } catch {
      continue // Images and other streams that are not deflated text.
    }
    if (content.includes('begincmap') && /<FB0[0-6]>/i.test(content)) return true
  }
  return false
}

export function verifyDocxArtifact(docxPath: string): void {
  const bytes = readFileSync(docxPath)
  // A .docx file is an Office Open XML ZIP archive starting with PK\x03\x04.
  if (
    bytes.length < 1024 ||
    bytes[0] !== 0x50 ||
    bytes[1] !== 0x4b ||
    bytes[2] !== 0x03 ||
    bytes[3] !== 0x04
  ) {
    throw new Error(`Invalid .docx archive at ${docxPath}`)
  }
}

export function verifySocialImageArtifact(pngPath: string): void {
  const bytes = readFileSync(pngPath)
  // PNG signature (\x89PNG\r\n\x1a\n) followed by an IHDR chunk with big-endian width and height.
  if (
    bytes.length < 24 ||
    bytes[0] !== 0x89 ||
    bytes[1] !== 0x50 ||
    bytes[2] !== 0x4e ||
    bytes[3] !== 0x47
  ) {
    throw new Error(`Invalid PNG header at ${pngPath}`)
  }
  const width = bytes.readUInt32BE(16)
  const height = bytes.readUInt32BE(20)
  if (width !== OG_IMAGE_WIDTH || height !== OG_IMAGE_HEIGHT) {
    throw new Error(
      `Expected ${OG_IMAGE_PATH} to be ${OG_IMAGE_WIDTH}x${OG_IMAGE_HEIGHT}, got ${width}x${height}`,
    )
  }
  if (bytes.length > 300 * 1024) {
    throw new Error(
      `${OG_IMAGE_PATH} exceeds WhatsApp's 300 KB link-preview threshold (${bytes.length} bytes)`,
    )
  }
}
