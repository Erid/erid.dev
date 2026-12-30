import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'

const css = readFileSync(join(import.meta.dirname, '../src/styles/tokens.css'), 'utf8')

// WCAG 2.2 AA: 4.5:1 for text, 3:1 for control boundaries and focus rings.
const TEXT = 4.5
const BOUNDARY = 3
const PAGE_SURFACES = ['bg', 'surface', 'hover', 'bg-sunken']

const pairs: [foreground: string, backgrounds: string[], minimum: number][] = [
  ['ink', [...PAGE_SURFACES, 'accent-soft'], TEXT],
  ['ink-muted', PAGE_SURFACES, TEXT],
  ['accent', PAGE_SURFACES, TEXT],
  ['accent-strong', [...PAGE_SURFACES, 'accent-soft'], TEXT],
  ['warm', PAGE_SURFACES, TEXT],
  ['cta-fg', ['cta-bg', 'cta-bg-strong'], TEXT],
  ['line-strong', PAGE_SURFACES, BOUNDARY],
]

for (const theme of ['light', 'dark']) {
  test(`${theme} tokens meet WCAG AA contrast on every surface they appear on`, () => {
    for (const [foreground, backgrounds, minimum] of pairs) {
      for (const background of backgrounds) {
        const ratio = contrast(token(foreground, theme), token(background, theme))
        assert.ok(
          ratio >= minimum,
          `--${foreground} on --${background} is ${ratio.toFixed(2)}:1, needs ${minimum}:1`,
        )
      }
    }
  })
}

function token(name: string, theme: string): string {
  const value = new RegExp(`--${name}-${theme}:\\s*(#[0-9a-f]{6});`, 'i').exec(css)?.[1]
  assert.ok(value, `--${name}-${theme} is missing from tokens.css`)
  return value
}

function contrast(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number]
  return (light + 0.05) / (dark + 0.05)
}

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((start) => {
    const channel = Number.parseInt(hex.slice(start, start + 2), 16) / 255
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
  }) as [number, number, number]
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
