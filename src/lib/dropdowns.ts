const OPEN_DROPDOWNS = 'details[data-dropdown][open]'
let enabled = false

/** Closes `<details data-dropdown>` panels on Escape, an outside click, or a chosen link. */
export function enableDropdowns(): void {
  // Listeners live on the document, which survives client-side navigation, so once is enough.
  if (enabled) return
  enabled = true

  document.addEventListener('click', ({ target }) => {
    if (!(target instanceof Element)) return
    for (const details of document.querySelectorAll<HTMLDetailsElement>(OPEN_DROPDOWNS)) {
      if (!details.contains(target) || target.closest('a')) details.open = false
    }
  })

  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return
    for (const details of document.querySelectorAll<HTMLDetailsElement>(OPEN_DROPDOWNS)) {
      details.open = false
      details.querySelector('summary')?.focus()
    }
  })
}
