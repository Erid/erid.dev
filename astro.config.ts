import react from '@astrojs/react'
import sitemap from '@astrojs/sitemap'
import keystatic from '@keystatic/astro'
import type { AstroIntegration } from 'astro'
import { defineConfig, fontProviders } from 'astro/config'
import { existsSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { requireSiteDomain, siteUrl } from './src/lib/site.ts'

// Astro does not load .env into the config file; existing variables (CI) take precedence.
if (existsSync('.env')) process.loadEnvFile('.env')

// The Keystatic editor and its file-writing API exist only for `astro dev`.
// Every build and preview omits the integration, so no editor routes ship.
const isDevServer = process.argv.includes('dev')

export default defineConfig({
  site: siteUrl(requireSiteDomain(process.env)),
  integrations: [
    sitemap(),
    ...(isDevServer ? [react(), keystatic()] : []),
    ...(process.env['SITE_NOINDEX'] === 'true' ? [noindexHeaders()] : []),
  ],
  // Pages need about 10 KB of CSS each. Inlining it saves the render-blocking requests that shared
  // component chunks would otherwise add.
  build: { inlineStylesheets: 'always' },
  // Latin files from the pinned @fontsource packages, so neither builds nor visitors make third-party
  // requests. Astro adds size-matched fallbacks that keep text from shifting when a font arrives.
  fonts: [
    {
      provider: fontProviders.local(),
      name: 'Newsreader',
      cssVariable: '--font-display',
      fallbacks: ['Iowan Old Style', 'Georgia', 'serif'],
      options: {
        variants: [
          // Light at display sizes, regular for small headings and body-size serif.
          fontFile(300, 'normal', '@fontsource/newsreader/files/newsreader-latin-300-normal.woff2'),
          fontFile(300, 'italic', '@fontsource/newsreader/files/newsreader-latin-300-italic.woff2'),
          fontFile(400, 'normal', '@fontsource/newsreader/files/newsreader-latin-400-normal.woff2'),
        ],
      },
    },
    {
      provider: fontProviders.local(),
      name: 'Inter',
      cssVariable: '--font-sans',
      fallbacks: ['system-ui', 'sans-serif'],
      options: {
        variants: [
          fontFile(
            '100 900',
            'normal',
            '@fontsource-variable/inter/files/inter-latin-wght-normal.woff2',
          ),
        ],
      },
    },
    {
      provider: fontProviders.local(),
      name: 'IBM Plex Mono',
      cssVariable: '--font-mono',
      fallbacks: ['ui-monospace', 'Menlo', 'monospace'],
      options: {
        variants: [
          fontFile(
            400,
            'normal',
            '@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-400-normal.woff2',
          ),
          fontFile(
            500,
            'normal',
            '@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-500-normal.woff2',
          ),
        ],
      },
    },
  ],
  markdown: {
    shikiConfig: {
      themes: {
        light: 'github-light-high-contrast',
        dark: 'github-dark',
      },
      defaultColor: false,
    },
  },
  server: { host: '127.0.0.1' },
})

/**
 * Keeps a non-production deploy out of search results. Cloudflare applies `_headers` to every file,
 * so this covers the résumé downloads too. robots.txt must keep allowing crawlers, because one that
 * is blocked never sees the header and can still list the address.
 */
function noindexHeaders(): AstroIntegration {
  return {
    name: 'noindex-headers',
    hooks: {
      'astro:build:done': ({ dir }) => {
        writeFileSync(new URL('_headers', dir), '/*\n  X-Robots-Tag: noindex\n')
      },
    },
  }
}

function fontFile(weight: number | string, style: 'normal' | 'italic', specifier: string) {
  return { weight, style, src: [fileURLToPath(import.meta.resolve(specifier))] as [string] }
}
