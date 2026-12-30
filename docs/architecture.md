# Architecture

```mermaid
flowchart TD
  A[Keystatic or code editor] --> B[src/content files]
  B --> C[Astro build: HTML, CSS, images]
  C --> D[Playwright renders /resume/ to PDF]
  D --> E[verify:build and browser checks]
  E --> F[SST uploads dist/ to Cloudflare]
```

## Decisions

- **Static output.** Pages are rendered at build time; visitors never hit a server or API.
- **One package.** Site, editor config, scripts, and infrastructure share one `package.json`.
- **Content in Git.** Schemas in `src/lib/content/schemas.ts` and `showcase-schemas.ts` are the
  source of truth for Astro; `keystatic.config.ts` mirrors them and `tests/keystatic-schema.test.ts`
  keeps field names aligned.
- **Résumé from the same model.** `src/lib/resume/model.ts` composes the résumé; `scripts/build-resume.ts`
  renders the PDF from the built HTML and generates the Word file from the same model.
- **Editor exclusion.** `astro.config.ts` adds Keystatic only for `astro dev`; `pnpm verify:build`
  and `pnpm test:e2e` confirm the built artifact contains no editor routes.
- **Drafts.** Unpublished posts, projects, and roles never produce routes, navigation, or sitemap
  entries. The Writing index exists only once an article is published.
- **Contact email.** Read from `CONTACT_EMAIL` at build time, stored obfuscated, and decoded in the
  browser; it is never committed or written to HTML as plain text. Without JavaScript the email and
  WhatsApp controls are hidden, and a note points to the résumé PDF, which already contains the
  address. The opening's Email link shows the address with a copy button, because a bare `mailto:` link
  does nothing visible for visitors without a mail app.
- **Fonts.** Latin files come from the pinned `@fontsource` packages through Astro's local font
  provider, so neither builds nor visitors contact a font service. Astro's npm provider could not read
  these packages. `verify:build` rejects external styles and fonts and enforces a size budget.
- **Inlined styles.** Each page carries its own CSS (about 10 KB compressed). Shared component chunks
  split it into several render-blocking requests, and inlining them painted the homepage about 40%
  sooner on a throttled phone profile.
- **Résumé print lock.** The PDF prints from `/resume/`, so `resume-print.css` pins its own colors,
  fonts, and heading styles. Screen-only styling lives in `resume-screen.css`. Nothing inside the
  sheet may be positioned, because that changes the order in which ATS parsers read the text.
- **Mobile menu.** One element is both the desktop row and the mobile menu. It uses the Popover API,
  so it works without JavaScript; a small script only closes it when the window crosses the
  breakpoint.
- **Entrance animation.** An inline head script marks the first homepage load of a session, and CSS
  does the rest. Without the script the page is simply static.
- **Diagrams as content.** Project files describe diagram stages, and `FlowDiagram` draws them in
  HTML. Images could not follow the theme or keep their text readable on phones.
- **TypeScript.** `pnpm typecheck` runs the native TypeScript 7 compiler plus `astro check`. The
  TypeScript 6 API package remains only because ESLint and Astro tooling require it
  (see [development.md](development.md)).

## Layout

- `src/pages`, `src/layouts`, `src/components`, `src/styles` — public site (`components/home` holds
  homepage-only sections)
- `src/lib` — content queries, validation, résumé composition
- `scripts` — build orchestration (résumé generation, content and artifact checks)
- `tests` — unit tests and `tests/e2e` production-browser checks
- `sst.config.ts` — Cloudflare static hosting
