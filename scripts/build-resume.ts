import { createServer, type Server } from 'node:http'
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import type { AddressInfo } from 'node:net'
import { basename, extname, join, normalize } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium, type Page } from 'playwright'
import { parse } from 'yaml'
import type { z } from 'astro/zod'
import {
  educationSchema,
  experienceSchema,
  fullName,
  profileSchema,
  resumeProfileSchema,
  resumeSchema,
  skillsSchema,
  type Profile,
} from '../src/lib/content/schemas.ts'
import { renderResumeDocx } from '../src/lib/resume/docx.ts'
import { buildResume, type ResumeModel } from '../src/lib/resume/model.ts'
import {
  verifyDocxArtifact,
  verifyPdfArtifact,
  verifyRenderedResumeDom,
  verifySocialImageArtifact,
} from './resume-checks.ts'
import {
  OG_IMAGE_HEIGHT,
  OG_IMAGE_PATH,
  OG_IMAGE_WIDTH,
  RESUME_DOCX_PATH,
  RESUME_PDF_PATH,
  requireSiteDomain,
  siteUrl,
} from '../src/lib/site.ts'
import { renderSocialCardHtml } from '../src/lib/social-preview.ts'

const rootDir = join(import.meta.dirname, '..')
const distDir = join(rootDir, 'dist')
const contentDir = join(rootDir, 'src', 'content')
const assetsDir = join(rootDir, 'src', 'assets')
const localDir = join(rootDir, 'profile', 'resumes')
const fileStem = basename(RESUME_PDF_PATH, '.pdf')

const MIME_TYPES: Record<string, string> = {
  '.css': 'text/css; charset=utf-8',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.html': 'text/html; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.pdf': 'application/pdf',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
}

interface Target {
  resume: ResumeModel
  primary: boolean
  /** Page in dist/ that renders this profile. */
  route: string
}

await main()

/**
 * Generates and verifies the résumé PDF, Word (.docx), and Open Graph social preview (.png)
 * artifacts from the local build output and normalized content model. A regular build publishes
 * the primary profile's human PDF and Word file in dist/. With --local (`pnpm resumes`), every
 * profile is exported in both layouts plus Word to the ignored profile/resumes/ folder.
 */
async function main(): Promise<void> {
  const local = process.argv.includes('--local')
  if (!existsSync(join(distDir, 'resume', 'index.html'))) {
    throw new Error('Missing dist/resume/index.html. Run `astro build` before building the résumé.')
  }

  const profile = readContentFile('profile.yaml', profileSchema)
  const skills = readContentFile('skills.yaml', skillsSchema).skills
  const resume = readContentFile('resume.yaml', resumeSchema)
  const profiles = readContentDirectory('resume-profiles', '.yaml', resumeProfileSchema)
  const experience = readContentDirectory('experience', '.yaml', experienceSchema)
  const education = readContentDirectory('education', '.yaml', educationSchema)
  const website = siteUrl(requireSiteDomain(process.env))

  const targets: Target[] = Object.entries(profiles)
    .filter(([, data]) => local || data.primary)
    .sort(([, a], [, b]) => Number(b.primary) - Number(a.primary))
    .map(([id, data]) => ({
      resume: buildResume({
        resume,
        profile: { id, data },
        experience,
        education,
        skills,
        website,
      }),
      primary: data.primary,
      route: data.primary ? '/resume/' : `/resume/${id}/`,
    }))
  const primary = targets.find((target) => target.primary)
  if (!primary) throw new Error('No primary résumé profile in src/content/resume-profiles.')

  mkdirSync(join(distDir, 'resume'), { recursive: true })
  if (local) mkdirSync(localDir, { recursive: true })

  for (const target of targets) {
    const docx = await renderResumeDocx({
      profile,
      resume: target.resume,
      contactEmail: process.env.CONTACT_EMAIL,
    })
    if (target.primary) writeFileSync(join(distDir, RESUME_DOCX_PATH), docx)
    if (local) writeFileSync(join(localDir, `${fileStem}-${target.resume.profileId}.docx`), docx)
  }

  const ogOutPath = join(distDir, OG_IMAGE_PATH)
  const socialCardHtml = renderSocialCardHtml({
    profile,
    resume: primary.resume,
    portraitDataUri: readAssetDataUri(profile.portrait),
    fontFaces: embeddedFontFaces(),
  })
  await renderPdfsAndSocialCard(targets, local, profile, socialCardHtml, ogOutPath)

  const pdfOutPath = join(distDir, RESUME_PDF_PATH)
  const docxOutPath = join(distDir, RESUME_DOCX_PATH)
  const pdfPages = verifyPdfArtifact(pdfOutPath, primary.resume.website, profile.links)
  verifyDocxArtifact(docxOutPath)
  verifySocialImageArtifact(ogOutPath)

  const kb = (path: string) => (statSync(path).size / 1024).toFixed(1)
  console.log(
    `Résumé & social artifacts ready: ${RESUME_PDF_PATH} (${pdfPages} pages, ${kb(pdfOutPath)} KB), ` +
      `${RESUME_DOCX_PATH} (${kb(docxOutPath)} KB), ${OG_IMAGE_PATH} (${kb(ogOutPath)} KB).`,
  )
  if (local) console.log(`Local résumés saved in ${localDir}`)
}

function readContentFile<T extends z.ZodType>(relativePath: string, schema: T): z.infer<T> {
  const raw = readFileSync(join(contentDir, relativePath), 'utf8')
  return schema.parse(parse(raw))
}

function readContentDirectory<T extends z.ZodType>(
  subdir: string,
  extension: string,
  schema: T,
): Record<string, z.infer<T>> {
  const dir = join(contentDir, subdir)
  const entries: Record<string, z.infer<T>> = {}
  for (const file of readdirSync(dir).filter((f) => f.endsWith(extension))) {
    entries[basename(file, extension)] = readContentFile(join(subdir, file), schema)
  }
  return entries
}

function readAssetDataUri(relativePath: string | undefined): string | undefined {
  if (!relativePath) return undefined
  const fullPath = join(assetsDir, relativePath)
  const ext = extname(fullPath).toLowerCase()
  const mime = ext === '.jpg' || ext === '.jpeg' ? 'image/jpeg' : (MIME_TYPES[ext] ?? 'image/png')
  return `data:${mime};base64,${readFileSync(fullPath).toString('base64')}`
}

/** The site's own fonts, inlined so the social card looks the same on every machine that builds it. */
function embeddedFontFaces(): string {
  return [
    ['Newsreader', '300', '@fontsource/newsreader/files/newsreader-latin-300-normal.woff2'],
    ['Inter', '100 900', '@fontsource-variable/inter/files/inter-latin-wght-normal.woff2'],
    [
      'IBM Plex Mono',
      '500',
      '@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-500-normal.woff2',
    ],
  ]
    .map(([family, weight, specifier]) => {
      const file = readFileSync(fileURLToPath(import.meta.resolve(specifier as string)))
      return `@font-face{font-family:'${family}';font-weight:${weight};src:url(data:font/woff2;base64,${file.toString('base64')}) format('woff2')}`
    })
    .join('')
}

async function renderPdfsAndSocialCard(
  targets: Target[],
  local: boolean,
  profile: Profile,
  socialCardHtml: string,
  ogOutPath: string,
): Promise<void> {
  const { server, origin } = await startStaticServer(distDir)
  const browser = await chromium.launch()
  try {
    const page = await browser.newPage()
    for (const target of targets) {
      if (!existsSync(join(distDir, target.route, 'index.html'))) {
        throw new Error(
          `Missing dist${target.route}index.html. Non-primary profiles are built by \`pnpm resumes\`.`,
        )
      }
      await loadPage(page, `${origin}${target.route}`)
      for (const layout of local ? (['human', 'ats'] as const) : (['human'] as const)) {
        await page.evaluate((value) => {
          document.querySelector('.resume-sheet')?.setAttribute('data-layout', value)
        }, layout)
        await verifyRenderedResumeDom(page, fullName(profile), target.resume, profile, layout)

        const pdf = await page.pdf({
          format: 'Letter',
          printBackground: true,
          preferCSSPageSize: true,
        })
        const suffix = layout === 'ats' ? '-ats' : ''
        const filename = `${fileStem}-${target.resume.profileId}${suffix}.pdf`
        const pages = verifyPdfArtifact(filename, target.resume.website, profile.links, pdf)
        if (target.primary && layout === 'human') writeFileSync(join(distDir, RESUME_PDF_PATH), pdf)
        if (local) writeFileSync(join(localDir, filename), pdf)
        console.log(`${filename} (${pages} pages)`)
      }
    }

    const socialContext = await browser.newContext({
      viewport: { width: OG_IMAGE_WIDTH, height: OG_IMAGE_HEIGHT },
      deviceScaleFactor: 1,
    })
    const socialPage = await socialContext.newPage()
    await socialPage.setContent(socialCardHtml, { waitUntil: 'load' })
    await socialPage.evaluate(async () => {
      await document.fonts.ready
    })
    await socialPage.screenshot({
      path: ogOutPath,
      type: 'png',
      clip: { x: 0, y: 0, width: OG_IMAGE_WIDTH, height: OG_IMAGE_HEIGHT },
    })
    await socialContext.close()
  } finally {
    await browser.close()
    await closeServer(server)
  }
}

function startStaticServer(root: string): Promise<{ server: Server; origin: string }> {
  return new Promise((resolve, reject) => {
    const server = createServer((req, res) => {
      const urlPath = new URL(req.url ?? '/', 'http://127.0.0.1').pathname
      const safeRel = normalize(decodeURIComponent(urlPath)).replace(/^(\.\.(\/|\\|$))+/, '')
      let filePath = join(root, safeRel)
      if (existsSync(filePath) && statSync(filePath).isDirectory()) {
        filePath = join(filePath, 'index.html')
      }
      if (!existsSync(filePath) || !statSync(filePath).isFile()) {
        res.writeHead(404).end('Not found')
        return
      }
      const type = MIME_TYPES[extname(filePath)] ?? 'application/octet-stream'
      res.writeHead(200, { 'Content-Type': type })
      res.end(readFileSync(filePath))
    })
    server.once('error', reject)
    server.listen(0, '127.0.0.1', () => {
      const address = server.address() as AddressInfo
      resolve({ server, origin: `http://127.0.0.1:${address.port}` })
    })
  })
}

async function loadPage(page: Page, url: string): Promise<void> {
  const response = await page.goto(url, { waitUntil: 'networkidle' })
  if (!response || !response.ok()) {
    throw new Error(`Failed to load ${url} from local build server (${response?.status()})`)
  }
  await page.evaluate(async () => {
    await document.fonts.ready
    await Promise.all(
      Array.from(document.images).map((img) =>
        img.complete
          ? Promise.resolve()
          : new Promise<void>((resolve, reject) => {
              img.addEventListener('load', () => resolve(), { once: true })
              img.addEventListener('error', () => reject(new Error(`Image failed: ${img.src}`)), {
                once: true,
              })
            }),
      ),
    )
  })
  await page.emulateMedia({ media: 'print' })
  await page.setViewportSize({ width: 700, height: 950 })
}

function closeServer(server: Server): Promise<void> {
  return new Promise((resolve, reject) => {
    server.close((err) => (err ? reject(err) : resolve()))
  })
}
