import { spawn, type ChildProcess } from 'node:child_process'
import { after, before, describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { chromium, type Browser } from 'playwright'
import { OG_IMAGE_PATH, RESUME_DOCX_PATH, RESUME_PDF_PATH } from '../../src/lib/site.ts'

const PORT = 4399
const origin = `http://127.0.0.1:${PORT}`

let preview: ChildProcess
let browser: Browser

before(async () => {
  // Exercises the production output: `astro preview` serves dist/ and never includes the editor.
  preview = spawn('pnpm', ['exec', 'astro', 'preview', '--port', String(PORT)], {
    stdio: 'ignore',
  })
  await waitForServer()
  browser = await chromium.launch()
})

after(async () => {
  await browser?.close()
  preview?.kill()
})

describe('production site', () => {
  it('serves the résumé PDF directly from the homepage', async () => {
    const page = await browser.newPage()
    await page.goto(origin)
    const href = await page.locator(`a[href="${RESUME_PDF_PATH}"]`).first().getAttribute('href')
    assert.equal(href, RESUME_PDF_PATH)
    const response = await page.request.get(`${origin}${RESUME_PDF_PATH}`)
    assert.equal(response.status(), 200)
    assert.match(response.headers()['content-type'] ?? '', /pdf/)
    await page.close()
  })

  it('exposes the custom Open Graph preview image and skill-rich description', async () => {
    const page = await browser.newPage()
    await page.goto(origin)
    const ogImage = await page.locator('meta[property="og:image"]').getAttribute('content')
    assert.ok(ogImage?.endsWith(OG_IMAGE_PATH))
    const ogDescription = await page
      .locator('meta[property="og:description"]')
      .getAttribute('content')
    assert.match(ogDescription ?? '', /React, TypeScript, Node\.js/)
    assert.ok((ogDescription?.length ?? 0) <= 120)
    const response = await page.request.get(`${origin}${OG_IMAGE_PATH}`)
    assert.equal(response.status(), 200)
    assert.match(response.headers()['content-type'] ?? '', /image\/png/)
    await page.close()
  })

  it('keeps the role and work history readable without JavaScript', async () => {
    const context = await browser.newContext({ javaScriptEnabled: false })
    const page = await context.newPage()
    await page.goto(origin)
    assert.ok(await page.locator('h1').isVisible())
    assert.ok((await page.locator('main a[href^="/experience/"]').count()) > 0)
    await context.close()
  })

  it('offers a skip link as the first keyboard stop', async () => {
    const page = await browser.newPage()
    await page.goto(origin)
    await page.keyboard.press('Tab')
    const focused = await page.evaluate(() => document.activeElement?.getAttribute('href'))
    assert.equal(focused, '#main')
    await page.close()
  })

  it('navigates between pages smoothly without a full document reload', async () => {
    const page = await browser.newPage()
    await page.goto(origin)
    await page.evaluate(() => {
      ;(window as unknown as { __navMarker?: boolean }).__navMarker = true
    })
    await page.locator('header nav a[href="/about/"]').click()
    await page.waitForURL(`${origin}/about/`)
    assert.match((await page.locator('h1').textContent()) ?? '', /Hi, I['’‘]m/)
    const preserved = await page.evaluate(
      () => (window as unknown as { __navMarker?: boolean }).__navMarker === true,
    )
    assert.equal(preserved, true, 'expected ClientRouter to preserve window state across nav')
    await page.close()
  })

  it('does not overflow horizontally on a mobile viewport', async () => {
    const context = await browser.newContext({ viewport: { width: 375, height: 800 } })
    const page = await context.newPage()
    for (const path of [
      '/',
      '/experience/',
      '/projects/',
      '/writing/',
      '/writing/aws-amplify-gen-2-cloudformation-limits/',
      '/about/',
      '/resume/',
    ]) {
      await page.goto(`${origin}${path}`)
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      )
      assert.ok(overflow <= 0, `${path} overflows by ${overflow}px`)
    }
    await context.close()
  })

  it('links to the published Writing article from the homepage and renders code blocks cleanly', async () => {
    const page = await browser.newPage()
    await page.goto(origin)
    const articleLink = page
      .locator('main a[href="/writing/aws-amplify-gen-2-cloudformation-limits/"]')
      .first()
    await articleLink.click()
    await page.waitForURL(`${origin}/writing/aws-amplify-gen-2-cloudformation-limits/`)

    assert.match((await page.locator('h1').textContent()) ?? '', /AWS Amplify Gen 2/)
    assert.ok((await page.locator('pre.astro-code').count()) >= 3)
    assert.ok(
      (await page.locator('main a[href="/experience/empat-speech/"]').count()) >= 1,
      'expected article to link back to Empat Speech experience',
    )
    assert.equal(
      await page
        .locator(
          'main a[href="https://github.com/aws-amplify/amplify-cli/issues/14252#issuecomment-3530732524"]',
        )
        .count(),
      1,
    )
    await page.close()
  })

  it('returns real 404s and no editor routes', async () => {
    const page = await browser.newPage()
    for (const path of ['/keystatic', '/api/keystatic/tree', '/does-not-exist/']) {
      const response = await page.request.get(`${origin}${path}`)
      assert.equal(response.status(), 404, path)
    }
    await page.close()
  })

  it('toggles dark mode and persists the color-scheme override across navigation', async () => {
    const page = await browser.newPage()
    await page.goto(origin)
    const meta = page.locator('head meta[name="color-scheme"]')
    assert.equal(await meta.getAttribute('content'), 'light dark')

    await page.locator('[data-theme-toggle]').click()
    const toggled = await meta.getAttribute('content')
    assert.ok(toggled === 'dark' || toggled === 'light')

    await page.locator('header nav a[href="/about/"]').click()
    await page.waitForURL(`${origin}/about/`)
    assert.equal(await meta.getAttribute('content'), toggled)
    await page.close()
  })

  it('opens and closes a Core Skill modal with experience details on the homepage', async () => {
    const page = await browser.newPage()
    await page.goto(origin)
    const reactBadge = page.locator('button.chip-skill', { hasText: 'React' }).first()
    await reactBadge.click()

    const dialog = page.locator('dialog#home-skill-react')
    assert.equal(await dialog.getAttribute('open'), '')
    assert.match((await dialog.textContent()) ?? '', /Approximate time across roles/)
    assert.match((await dialog.textContent()) ?? '', /Empat Speech/)

    await page.keyboard.press('Escape')
    assert.equal(await dialog.getAttribute('open'), null)
    await page.close()
  })

  it('shows every résumé role in full on screen and condenses older ones only in print', async () => {
    const page = await browser.newPage()
    await page.goto(`${origin}/resume/`)
    const brief = page.locator('.role[data-print-detail="brief"]')
    assert.ok((await brief.count()) > 0, 'expected roles condensed for print')
    assert.ok(await brief.first().locator('li, .role-description').first().isVisible())
    assert.equal(await page.getByRole('heading', { name: 'Earlier experience' }).isVisible(), false)

    await page.emulateMedia({ media: 'print' })
    assert.equal(await brief.first().isVisible(), false)
    assert.ok(await page.getByRole('heading', { name: 'Earlier experience' }).isVisible())
    await page.close()
  })

  it('opens the header résumé format dropdown above main content to download DOCX', async () => {
    const page = await browser.newPage()
    await page.goto(origin)
    const headerDownload = page.locator('.site-header [data-resume-download]')
    await headerDownload.locator('summary').click()

    const docxLink = headerDownload.locator(`a[href="${RESUME_DOCX_PATH}"]`)
    assert.ok(await docxLink.isVisible())

    const isTopmost = await docxLink.evaluate((el) => {
      const rect = el.getBoundingClientRect()
      const hit = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2)
      return Boolean(hit && el.contains(hit))
    })
    assert.equal(isTopmost, true, 'expected header dropdown panel to paint above <main>')
    await page.close()
  })
})

async function waitForServer(): Promise<void> {
  for (let attempt = 0; attempt < 50; attempt++) {
    try {
      if ((await fetch(origin)).ok) return
    } catch {
      // Server is still starting.
    }
    await new Promise((resolve) => setTimeout(resolve, 200))
  }
  throw new Error('Preview server did not start')
}
