import { spawn, type ChildProcess } from 'node:child_process'
import { join } from 'node:path'

const ASTRO_CLI = join(import.meta.dirname, '../../node_modules/astro/bin/astro.mjs')

/**
 * Serves dist/ on its own port. This is the production output, so it never includes the editor.
 * Test files run in parallel, so each one needs a different port.
 */
export async function startPreview(port: number): Promise<ChildProcess> {
  // Must stay a direct child so the caller can stop it: a `pnpm exec` wrapper would not pass the
  // signal on, and without `--ignore-lock` Astro detaches the server when it detects a coding agent.
  const preview = spawn(
    process.execPath,
    [ASTRO_CLI, 'preview', '--port', String(port), '--ignore-lock'],
    { stdio: 'ignore' },
  )
  for (let attempt = 0; attempt < 50; attempt++) {
    try {
      if ((await fetch(`http://127.0.0.1:${port}`)).ok) return preview
    } catch {
      // Server is still starting.
    }
    await new Promise((resolve) => setTimeout(resolve, 200))
  }
  preview.kill()
  throw new Error('Preview server did not start')
}
