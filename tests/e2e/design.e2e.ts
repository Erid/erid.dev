import type { ChildProcess } from 'node:child_process'
import { after, before, describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { chromium, type Browser, type Page } from 'playwright'
import { startPreview } from './preview.ts'

const PORT = 4398
const origin = `http://127.0.0.1:${PORT}`
const AXE_PATH = createRequire(import.meta.url).resolve('axe-core/axe.min.js')
const ROUTES = [
  '/',
  '/experience/',
  '/experience/empat-speech/',
  '/projects/',
  '/projects/empat-speech-llm/',
  '/projects/gopato-graphql-incident/',
  '/projects/loopshelf/',
  '/writing/',
  '/writing/aws-amplify-gen-2-cloudformation-limits/',
  '/about/',
  '/resume/',
  '/404.html',
]
const PHONE = { width: 390, height: 844 }
const DESKTOP = { width: 1440, height: 900 }

let preview: ChildProcess
let browser: Browser

before(async () => {
  preview = await startPreview(PORT)
  browser = await chromium.launch()
})

after(async () => {
  await browser?.close()
  preview?.kill()
})

describe('responsive layout', () => {
  it('never scrolls sideways', async () => {
    await Promise.all(
      [320, 360, 375, 390, 768, 1440].map(async (width) => {
        const page = await browser.newPage({ viewport: { width, height: 800 } })
        for (const route of ROUTES) {
          await page.goto(origin + route)
          const overflow = await page.evaluate(
            () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
          )
          assert.ok(overflow <= 0, `${route} overflows by ${overflow}px at ${width}px`)
        }
        await page.close()
      }),
    )
  })

  it('opens the small-screen menu, dismisses it, and navigates from it', async () => {
    const page = await browser.newPage({ viewport: PHONE })
    await page.goto(origin)
    const { menu, button } = navigation(page)
    assert.equal(await menu.isVisible(), false)

    await button.click()
    assert.ok(await menu.isVisible())
    await page.keyboard.press('Escape')
    assert.equal(await menu.isVisible(), false)

    await button.click()
    await page.mouse.click(200, 800)
    assert.equal(await menu.isVisible(), false)

    await button.click()
    await menu.getByRole('link', { name: 'Experience' }).click()
    await page.waitForURL(`${origin}/experience/`)
    assert.equal(await navigation(page).menu.isVisible(), false)
    await page.close()
  })

  it('returns to a normal row when an open menu crosses the breakpoint', async () => {
    const page = await browser.newPage({ viewport: PHONE })
    await page.goto(origin)
    // 895px and 896px are the last small and the first large width at 56rem.
    for (const [small, large] of [
      [390, 1440],
      [895, 896],
    ] as const) {
      await page.setViewportSize({ width: small, height: 800 })
      const { menu, button } = navigation(page)
      await button.click()
      await page.locator('[data-theme-toggle]').click()
      const theme = await colorScheme(page)

      await page.setViewportSize({ width: large, height: 800 })
      await page.waitForFunction(() => !document.querySelector('#site-menu:popover-open'))
      assert.equal(await menu.evaluate((el) => getComputedStyle(el).position), 'static')
      const link = await menu.getByRole('link', { name: 'About' }).boundingBox()
      assert.ok(link && link.y < 60, 'links sit inside the header row')
      assert.equal(await button.isVisible(), false)
      assert.equal(await colorScheme(page), theme)

      await page.setViewportSize({ width: small, height: 800 })
      assert.equal(await menu.isVisible(), false, 'the menu stays closed on the way back')
    }
    await page.close()
  })
})

describe('homepage', () => {
  it('shows a career summary by the opening, with work before experience', async () => {
    for (const [viewport, count] of [
      [PHONE, 3],
      [DESKTOP, 5],
    ] as const) {
      const page = await browser.newPage({ viewport })
      await page.goto(origin)
      const career = page.getByRole('region', { name: 'Recent roles' })
      const roles = career.locator('li:visible')
      assert.equal(await roles.count(), count)
      for (const role of await roles.allInnerTexts()) assert.match(role, /\d{4} – /)
      assert.equal(await career.locator('a[href="/experience/"]').count(), 1)

      const [work, experience] = await Promise.all(
        ['#work-heading', '#experience-heading'].map((id) => page.locator(id).boundingBox()),
      )
      assert.ok(work && experience && work.y < experience.y)
      await page.close()
    }
  })

  it('tells the story of every featured project and both AI pipelines', async () => {
    const page = await browser.newPage({ viewport: DESKTOP })
    await page.goto(origin)
    const dossiers = page.locator('.dossier')
    assert.equal(await dossiers.count(), 3)
    for (const dossier of await dossiers.all()) {
      assert.ok(await dossier.locator('.opening').isVisible())
      assert.ok(await dossier.locator('.body').isVisible())
      assert.ok(await dossier.getByRole('link', { name: /Read case study/ }).isVisible())
    }
    const lanes = await dossiers.first().locator('.lane-label').allInnerTexts()
    assert.deepEqual(
      lanes.map((label) => label.toLowerCase()),
      ['stories', 'reports'],
    )
    await page.close()
  })

  it('reveals the address from the opening and copies it, without needing a mail app', async (t) => {
    for (const viewport of [PHONE, DESKTOP]) {
      const context = await browser.newContext({
        viewport,
        permissions: ['clipboard-read', 'clipboard-write'],
      })
      const page = await context.newPage()
      await page.goto(origin)
      const email = page.locator('.hero contact-email')
      // Builds without CONTACT_EMAIL, such as CI, render no email control.
      if ((await email.count()) === 0) {
        await context.close()
        return t.skip('no email configured')
      }
      const address = email.locator('[data-link]')
      assert.equal(await address.isVisible(), false)

      await email.locator('summary').click()
      const box = await address.boundingBox()
      assert.ok(box && box.x >= 0 && box.x + box.width <= viewport.width)
      const text = await address.innerText()
      assert.match(text, /@/)
      assert.equal(await address.getAttribute('href'), `mailto:${text}`)

      await email.getByRole('button', { name: 'Copy email address' }).click()
      await email.getByText('Copied').waitFor({ timeout: 5000 })
      assert.equal(await page.evaluate(() => navigator.clipboard.readText()), text)

      await page.keyboard.press('Escape')
      assert.equal(await address.isVisible(), false)
      await context.close()
    }
  })

  it('keeps the closing contact controls the same height', async () => {
    const page = await browser.newPage({ viewport: DESKTOP })
    await page.goto(origin)
    // Covers the email control only where CONTACT_EMAIL is configured.
    const heights = await page
      .locator('#contact')
      .locator('.button:visible, contact-email:visible')
      .evaluateAll((controls) => controls.map((control) => control.getBoundingClientRect().height))
    assert.ok(heights.length > 0)
    assert.ok(Math.max(...heights) - Math.min(...heights) <= 1, heights.join(', '))
    await page.close()
  })

  it('leaves no dead contact control when scripts are off', async () => {
    const page = await browser.newPage({ javaScriptEnabled: false, viewport: PHONE })
    await page.goto(origin)
    assert.equal(await page.locator('contact-email:visible, whatsapp-contact:visible').count(), 0)
    const contact = page.locator('#contact')
    assert.ok(await contact.getByRole('link', { name: /Schedule a 1:1/ }).isVisible())
    assert.ok(await contact.getByRole('link', { name: /Résumé \(PDF\)/ }).isVisible())
    // The fallback renders only in builds that have an email configured.
    if ((await contact.locator('contact-email').count()) > 0) {
      const fallback = contact.locator('.fallback')
      assert.ok(await fallback.getByRole('link', { name: 'résumé (PDF)' }).isVisible())
      assert.ok(await fallback.getByRole('link', { name: 'LinkedIn' }).isVisible())
    }
    const menu = navigation(page)
    await menu.button.click()
    await menu.menu.getByRole('link', { name: 'Experience' }).click()
    await page.waitForURL(`${origin}/experience/`)
    await page.close()
  })

  it('keeps both main actions within a phone’s first screen', async () => {
    const page = await browser.newPage({ viewport: PHONE })
    await page.goto(origin)
    for (const name of [/Schedule a 1:1/, /Résumé \(PDF\)/]) {
      const box = await page.locator('.hero').getByRole('link', { name }).first().boundingBox()
      assert.ok(box && box.y + box.height <= 640, `${name} ends at ${box && box.y + box.height}px`)
    }
    await page.close()
  })

  it('plays the entrance once per session and never with reduced motion', async () => {
    const context = await browser.newContext()
    const page = await context.newPage()
    const playing = () => page.evaluate(() => 'entrance' in document.documentElement.dataset)
    await page.goto(origin, { waitUntil: 'commit' })
    await page.waitForSelector('h1')
    assert.equal(await playing(), true)
    await page.reload()
    assert.equal(await playing(), false)
    await context.close()

    const calm = await browser.newContext({ reducedMotion: 'reduce' })
    const calmPage = await calm.newPage()
    await calmPage.goto(origin)
    assert.equal(await calmPage.evaluate(() => document.getAnimations().length), 0)
    await calm.close()
  })
})

describe('accessibility', () => {
  for (const scheme of ['light', 'dark'] as const) {
    it(`has no axe violations on any page in the ${scheme} theme`, async () => {
      const context = await browser.newContext({ colorScheme: scheme, reducedMotion: 'reduce' })
      const results = await Promise.all(
        ROUTES.map(async (route) => {
          const page = await context.newPage()
          await page.goto(origin + route)
          return (await axeViolations(page)).map((violation) => `${route} ${violation}`)
        }),
      )
      assert.deepEqual(results.flat(), [])
      await context.close()
    })
  }
})

function navigation(page: Page) {
  return { menu: page.locator('#site-menu'), button: page.getByRole('button', { name: 'Menu' }) }
}

function colorScheme(page: Page) {
  return page.locator('meta[name="color-scheme"]').getAttribute('content')
}

async function axeViolations(page: Page): Promise<string[]> {
  await page.addScriptTag({ path: AXE_PATH })
  return page.evaluate(async () => {
    const { axe } = window as unknown as {
      axe: {
        run(options: object): Promise<{ violations: { id: string; nodes: { html: string }[] }[] }>
      }
    }
    const { violations } = await axe.run({
      runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'],
    })
    return violations.flatMap(({ id, nodes }) => nodes.map(({ html }) => `${id}: ${html}`))
  })
}
