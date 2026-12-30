import { readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'

// Every font file a page may load, together. Raise it only with a reason: fonts are most of the
// homepage's weight.
const FONT_BUDGET_BYTES = 160 * 1024

/** Checks that pages load styles and fonts only from this site, within the font budget. */
export function checkAssets(distDir: string, files: string[]): string[] {
  const problems: string[] = []

  for (const file of files.filter((name) => /\.(html|css)$/.test(name))) {
    const source = readFileSync(join(distDir, file), 'utf8')
    for (const url of externalAssetUrls(source)) problems.push(`${file} loads ${url}`)
  }

  const fonts = files.filter((name) => /\.(woff2?|ttf|otf)$/.test(name))
  const total = fonts.reduce((sum, file) => sum + statSync(join(distDir, file)).size, 0)
  if (fonts.length === 0) problems.push('No font files were built')
  if (total > FONT_BUDGET_BYTES) {
    problems.push(`Fonts total ${Math.round(total / 1024)} KB, over the 160 KB budget`)
  }
  return problems
}

function externalAssetUrls(source: string): string[] {
  const links = [...source.matchAll(/<link\b[^>]*>/g)]
    .map(([tag]) => tag)
    .filter((tag) => /rel="?(stylesheet|preload|preconnect|dns-prefetch)/.test(tag))
    .flatMap((tag) => /href="?((?:https?:)?\/\/[^"\s>]+)/.exec(tag)?.[1] ?? [])
  const styles = [...source.matchAll(/(?:url\(|@import\s+)["']?((?:https?:)?\/\/[^"')\s]+)/g)].map(
    (match) => match[1] as string,
  )
  return [...links, ...styles]
}
