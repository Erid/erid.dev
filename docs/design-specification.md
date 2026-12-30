# Design Specification — Editorial Monograph Redesign

This document specifies the visual identity, design tokens, information architecture, component
states, motion choreography, and accessibility requirements for redesigning `erid.dev` in the
**Editorial Monograph** direction.

It is written for senior designers and software engineers reviewing or implementing the redesign.
It deliberately stops short of an implementation plan or task breakdown.

## Visual Source of Truth & Preview Boundary

- **Visual source of truth:** the approved screenshots in [design-reference/](design-reference/README.md),
  in **Sandstone Light** and **Warm Obsidian Dark** at desktop and `390px` mobile widths. They were
  captured from `editorial-final-preview.html`, an interactive design-exploration file that is not
  part of this repository.
- Where a numeric token in this specification refines the preview for strict accessibility
  compliance (notably `--warm-light: #98420C` vs. `#AE5012` in the preview), this specification
  takes precedence.

### Production Features vs. Preview-Only Controls

The HTML preview includes an outer studio harness so the design could be evaluated interactively.
Implementers must separate production features from preview-only scaffolding:

| Element in `editorial-final-preview.html` | Classification | Notes |
| :--- | :--- | :--- |
| Top studio control bar (`Portrait Nod`, `Replay Entrance`, `Viewer TZ`, `Desktop / Mobile 390px`, `Light / Dark`) | **Preview-only** | Do not ship. In production, theme switching lives in the site header toggle and timezone closeness reads the visitor's real browser clock. |
| Simulated browser window chrome (`https://erid.dev/` + three window dots) and studio caption footer | **Preview-only** | Do not ship. |
| Toast stub notifications (`showToast(...)`) | **Preview-only** | Replace with real navigation, downloads, `https://meet.erid.dev`, obfuscated email reveal/copy, and obfuscated WhatsApp chat. |
| Embedded base64 thumbnails (`PORTRAIT_SRC`, `LOOPSHELF_SRC`) | **Preview-only** | In production, continue using Astro's `<Image>` optimization pipeline with `src/assets/images/*`. |
| Offline macOS system font stacks (`Iowan Old Style`, `SF Pro Text`, `SF Mono`, `Bradley Hand`) | **Preview-only** | In production, self-host the specified `@fontsource` web fonts (see [Typography](#typography)). |
| `EB` architectural monogram, single-row `56px` mobile header + drawer, choreographed hero entrance, Sandstone / Warm Obsidian palettes, tactile paper grain + hero studio wash, `262px` portrait card with `me (the human)` margin note, live Costa Rica time + timezone closeness, compact Toptal blue chevron badge, editable availability status, hover-alive architectural schematics, horizontal numbered dossiers, restored WhatsApp contact | **Production** | Core visual and functional specification. |

---

## 1. Creative Direction & Design Rationale

### Positioning

`erid.dev` represents a software engineer with **15+ years of production experience** targeting
**Senior, Staff, Tech Lead, Software Architect, and Founding Engineer** roles. The audience spans
three overlapping personas:

1. **Recruiters** conducting a 10-second scan for role fit, tenure, core stack, timezone alignment,
   and a direct résumé download.
2. **Hiring managers & Staff+ peers** looking for architectural depth, real trade-offs, system
   boundaries, and leadership track record.
3. **Technical founders & CTOs** evaluating 0-to-1 ownership, product pragmatism, modern AI/LLM
   production experience, and cultural warmth.

### Aesthetic Thesis: Editorial Monograph

The current site has strong engineering fundamentals (static Astro, zero client framework runtime,
clean `light-dark()` tokens, single-source-of-truth résumé data) inside a visually generic system-UI
template. Exploring louder "bold" concepts (oversized broadsheet typography, persistent scroll-drawn
circuit lines, dark-cover/light-body splits) proved counterproductive: persistent visual theatrics
competed with the work and lowered information clarity.

**Editorial Monograph** resolves this tension through **quiet luxury and disciplined editorial
craft**:

- **Distinctive typographic authority:** Pairing an optical editorial serif (`Newsreader`) with a
  clean humanist sans (`Inter`) and tabular technical monospace (`IBM Plex Mono`) separates the site
  immediately from generic system-sans developer portfolios while preserving executive readability.
- **Low-glare, tactile surfaces in both themes:** **Sandstone (`#EAE4D7`)** in light mode and **Warm
  Obsidian (`#121110`)** in dark mode replace bright white glare and generic Tailwind slate-blue.
  Subtle archival paper grain, a gentle warm-amber/pine studio wash in the hero, and whisper-soft
  hover shifts give both themes equal material depth.
- **Subtle, front-loaded memorability:** A choreographed ~820ms opening entrance (hairline draw,
  masked serif headline rise, italic underline sweep, portrait unveil, `EB` monogram draw) creates
  an unmistakable first impression—then settles into 100% still, calm reading.
- **Work-first humility with real human warmth:** Scaling the portrait card down to a modest `262px`
  column lets the headline, proof strip, and case studies dominate while keeping the memorable
  orange-cat portrait and adding a quiet, self-deprecating handwritten nod (`me (the human)` with a
  curved arrow).

### Explicit Anti-Patterns (Do Not Introduce)

- No persistent scroll-tracking rails, animated progress sidebars, or scroll-jacking.
- No 24-hour visual timezone bars (clean text time + closeness + daily overlap hours is preferred).
- No glossy gradient badges or the legacy cyan/cobalt Toptal hexagon.
- No emojis in UI, icons, code, or documentation (all UI icons come from `@lucide/astro/icons/...`).
- No generic purple/neon AI gradients, glowing drop shadows, or unnecessary card-on-card wrappers.
- No plain-text contact email or WhatsApp number committed in repository files or rendered HTML.

---

## 2. Visual Hierarchy & Information Architecture

### The 10-Second Above-the-Fold Contract

On a `1440×900` desktop viewport, the initial fold must deliver complete decision-making context
without scrolling:

1. **Identity & navigation** (`EB` monogram + `Erid Baldioceda`, 5 quiet nav links, theme toggle,
   compact `Résumé` download).
2. **Role positioning & live status** (`STAFF ENGINEER · SOFTWARE ARCHITECT · FOUNDING ENGINEER` on
   the left; editable availability status pill on the right).
3. **Editorial value proposition** (3-line serif headline + tightened 2-sentence summary).
4. **Two-tier action hierarchy** (Primary: `Schedule a 1:1`, `Download Résumé`; Secondary quiet
   inline links: `GitHub`, `LinkedIn`, `Email`).
5. **Interactive Core Stack** (8 clickable capability triggers with inline deduplicated tenure).
6. **Human presence & logistical trust** (`262px` portrait card with `me (the human)` nod, live
   Costa Rica time + closeness + workday overlap, and compact Toptal Top 3% blue badge).
7. **Quantified Proof Strip** (`15+ years` · `~80% faster` · `0→1 & 300+ orgs`) visible at the
   bottom edge of the first fold.

On a `390×844` mobile viewport, shrinking the header from `149px` (three stacked rows) to a
**single `56px` row** ensures the compact horizontal portrait card, role eyebrow, serif headline,
summary, and primary CTAs fit above the fold.

### Homepage Section Anatomy

| # | Section | Purpose & Structural Pattern | Key Content Rules |
| :--- | :--- | :--- | :--- |
| 0 | **Site Header** | Persistent navigation, `EB` monogram, theme toggle, résumé download. | Single row on desktop (`~58px`) and mobile (`~56px`). Mobile collapses links into a drawer. |
| 1 | **Hero & Proof Strip** | Identity, positioning, actions, interactive stack, portrait + TZ/Toptal card, 3-column proof bar. | Update role copy to include **Staff** and **Founding Engineer**. Tighten intro to ~2 sentences. Status pill reads from `profile.yaml`. |
| 2 | **Selected Work** | Numbered horizontal editorial dossiers (`01`, `02`, `03`), alternating narrative left and bespoke visual right. | Replace `erid.dev` in the homepage featured trio (keep it on `/projects/`) with **LLM Story Generation & Clinical Progress Reports**, **HIPAA-Minded PII Isolation & Access Control**, and **Loopshelf** (or **GoPato GraphQL Incident** — see [Unresolved Decisions](#10-remaining-design-concerns--unresolved-decisions)). |
| 3 | **Experience** | Chronological two-column ledger (`11.5rem` date/meta rail + role summary & inline case-study/article links). | Keep concise single-paragraph scan per role; link deeper stories inline. |
| 4 | **Writing + Beyond the Résumé** | Paired asymmetric 2-column band (`1.35fr / 0.95fr`). | Eliminates the single-article orphan dead space while introducing grounded personal context bridging to `/about/`. |
| 5 | **Closing Contact & Footer** | Final conversion band (`Schedule a 1:1`, `Email`, `Chat on WhatsApp`, `Résumé`) + quiet legal/links bar with subtle Toptal link. | Preserve env-gated obfuscation for Email and WhatsApp. |

### Secondary Route Alignment

All public routes (`/experience/`, `/projects/`, `/projects/[slug]/`, `/writing/`,
`/writing/[slug]/`, `/about/`, `/404`) adopt the same Sandstone/Obsidian tokens, typography,
hairline rhythm, single-row header, and `EB` monogram:

- **`/projects/`:** Resolve mixed-media inconsistency (screenshots vs. diagrams vs. text-only
  projects) by using either horizontal editorial rows or a two-tier layout (featured visual dossiers
  above a clean text-led architectural ledger) so text-only projects never look unfinished next to
  screenshot cards.
- **`/experience/`:** Uses the same `11.5rem` tabular monospace date rail and hairline dividers as
  the homepage, expanding full contribution bullets and quiet technology tags.
- **`/writing/` & case studies:** Constrain prose to `--prose-width` (`42rem`) with `Newsreader`
  section headings, `Inter` body text, and `IBM Plex Mono` Shiki code blocks on `--sunken`.
- **`/about/`:** Harmonize portrait frame, working-style pillars, languages, and hobbies into
  Sandstone/Obsidian surfaces without generic icon-box clutter.
- **`/resume/`:** Apply the new tokens to the screen-view wrapper and site chrome only; **keep
  `src/styles/resume-print.css` and ATS/human PDF paint order isolated** so print pagination and
  ATS text extraction remain unaffected.

---

## 3. Design Tokens

### Typography

Production fonts must be **self-hosted via `@fontsource`** (zero external font CDN requests,
deterministic builds, `font-display: swap`, Latin subsetting).

| Role | Production Family | Preview Reference Stack | Weights / Styles | Usage |
| :--- | :--- | :--- | :--- | :--- |
| **Display (`--font-display`)** | `Newsreader` (`@fontsource-variable/newsreader` or `@fontsource/newsreader`) | `Iowan Old Style`, `New York`, `Charter`, Georgia, serif | `400`, `400 italic`, `500`, `600` | Brand wordmark, `H1`–`H3`, proof strip numerals, modal titles |
| **Body & UI (`--font-sans`)** | `Inter` (`@fontsource-variable/inter`) | `-apple-system`, `SF Pro Text`, `Segoe UI`, system-ui, sans-serif | `400`, `500`, `600` | Body prose, buttons, nav links, compact metadata |
| **Technical (`--font-mono`)** | `IBM Plex Mono` (`@fontsource/ibm-plex-mono`) | `SF Mono`, Menlo, Consolas, monospace | `400`, `500`, `600` | Eyebrows, dossier indices (`01`), dates, skill durations, live time, status pill, code, SVG schematics |
| **Margin Note (`--font-note`)** | Inline SVG lettered path *(recommended)* or subset `Caveat` (`500`) | `Bradley Hand`, `Segoe Print`, cursive | `500` | Solely for the `me (the human)` portrait annotation |

#### Type Scale & Rules

- `--step--2`: `0.72rem` (`11.5px`–`12px`) — Mono eyebrows, uppercase tracking `0.08em`–`0.1em`,
  time closeness sub-caption. (Keep body/readable labels `>= 12px` for comfortable legibility.)
- `--step--1`: `clamp(0.8125rem, 0.79rem + 0.1vw, 0.875rem)` — Metadata, secondary links, tech
  lists, compact buttons.
- `--step-0`: `clamp(0.97rem, 0.94rem + 0.14vw, 1.03rem)` — Body copy (`line-height: 1.62`–`1.65`,
  `text-wrap: pretty`).
- `--step-1`: `clamp(1.25rem, 1.15rem + 0.45vw, 1.55rem)` — Role titles (`1.32rem`), dossier titles
  (`1.55rem`), writing card headings (`1.35rem`).
- `--step-2`: `clamp(1.65rem, 1.45rem + 0.8vw, 2rem)` — Section headings (`Newsreader`, weight
  `400`, `letter-spacing: -0.015em`), proof numerals (`1.95rem`).
- `--step-3`: `clamp(2.05rem, 1.7rem + 2.1vw, 3.4rem)` — Hero `H1` (`Newsreader`, weight `400`,
  `line-height: 1.07`, `letter-spacing: -0.022em`, `text-wrap: balance`).
- Always apply `font-variant-numeric: tabular-nums` to dates, tenure badges (`~8 yrs`), live clock
  readouts, overlap hours, and proof figures.

### Color Tokens (Light: Sandstone · Dark: Warm Obsidian)

All core tokens use CSS `light-dark()` backed by `<meta name="color-scheme">` and fallback
`@media (prefers-color-scheme: dark)` declarations, preserving the existing architecture in
`src/styles/global.css`.

| Token | Sandstone Light | Warm Obsidian Dark | Role | Verified Contrast (Light / Dark) |
| :--- | :--- | :--- | :--- | :--- |
| `--bg` | `#EAE4D7` | `#121110` | Primary page canvas | Base |
| `--surface` | `#F5F1E7` | `#1A1816` | Elevated surfaces: header, portrait card, writing card, buttons, dialogs | Base elevated |
| `--hover` | `#EFEAE0` | `#171513` | Whisper-soft hover fill for Selected Work dossiers (~2.5% tonal shift) | Subtle elevation |
| `--sunken` | `#DFD8C8` | `#0C0B0A` | Recessed bands: footer, Beyond the Résumé card, schematic canvas, modal stat boxes, code blocks | Base recessed |
| `--ink` | `#211F1C` | `#F2EFE9` | Primary headings & text | `12.98:1` on bg, `14.57:1` on surface / `16.44:1` on bg, `15.43:1` on surface |
| `--ink-muted` | `#565148` | `#A39E95` | Secondary prose, captions, metadata | `6.22:1` on bg, `6.98:1` on surface / `7.08:1` on bg, `6.64:1` on surface |
| `--line` | `#CBC2B0` | `#2B2825` | 1px architectural hairlines & calm container borders | Decorative / structural |
| `--line-strong` | `#8C8373` | `#4A453F` | Interactive control hover borders & high-contrast boundary reinforcement | `>= 3.0:1` non-text contrast |
| `--accent` | `#124D3B` | `#5AC2A0` | Primary CTA fill, inline links, active accents, italic hero emphasis, status dot | `7.71:1` on bg, `8.66:1` on surface / `8.68:1` on bg, `8.14:1` on surface |
| `--accent-strong` | `#0C392B` | `#7CD6B8` | Link & CTA hover states | `9.8:1+` |
| `--accent-soft` | `#D9E8E1` | `#172A24` | Verified-impact callouts & SVG accent node fill | `--accent` on `--accent-soft`: `7.71:1` / `6.93:1` |
| `--cta-fg` | `#F7F4EC` | `#0D1714` | Primary button foreground on `--accent` | `8.88:1` / `8.40:1` |
| `--warm` | `#98420C` *(calibrated)* | `#E59A4B` | Section eyebrows, dossier numbers (`01`–`03`), `me (the human)` arrow/emphasis | `5.31:1` on bg, `5.97:1` on surface, `4.74:1` on sunken / `8.13:1` on bg, `7.63:1` on surface |
| `--focus` | `#98420C` | `#E59A4B` | `:focus-visible` `3px` outline ring | High visibility against both neutral & pine surfaces |
| `--toptal-fg` | `#1E4AC2` | `#75A0FF` | Compact Toptal badge icon & label | `6.18:1` on `--toptal-bg`, `5.26:1` on sunken / `6.06:1` on `--toptal-bg`, `7.71:1` on sunken |
| `--toptal-bg` | `#E2EAFA` | `#162344` | Compact Toptal badge fill | — |
| `--toptal-border` | `#B0C4F0` | `#2B4588` | Compact Toptal badge 1px border | — |

> **Calibration note:** `editorial-final-preview.html` uses `#AE5012` for `--p-warm` in light mode
> (`4.19:1` on `#EAE4D7`). Production must use **`#98420C`** (`5.31:1` on `--bg`, `4.74:1` on
> `--sunken`) to guarantee WCAG AA compliance for small `12px` monospace eyebrows across every
> Sandstone surface while preserving the same warm copper hue.

### Tactile Surface Atmosphere (Light & Dark Parity)

To ensure Sandstone Light feels just as cozy, layered, and intentional as Warm Obsidian Dark:

1. **Archival paper grain overlay:** A fixed/absolute `pointer-events: none` pseudo-element using an
   inline SVG `<feTurbulence type="fractalNoise" baseFrequency="0.82" numOctaves="3"/>` at
   `opacity: 0.052` (light) and `0.032` (dark).
2. **Hero studio wash:** Layered only on the hero section, never over long-form reading sections:
   - Warm radial light at `80% 24%` (`rgb(174 80 18 / 11%)` light / `rgb(229 154 75 / 10%)` dark)
     harmonizing subtly with the warm tones in the portrait.
   - Cool pine radial wash at `14% 12%` (`rgb(18 77 59 / 9.5%)` light / `rgb(90 194 160 / 9%)` dark).
   - Subtle vertical surface-to-canvas fade (`linear-gradient(180deg, var(--surface) 0%, var(--bg) 100%)`).
3. **Masked architectural dot matrix:** `1.1px` radial dots (`22px` pitch, `var(--line)`,
   `opacity: 0.32`) clipped by an elliptical radial mask (`ellipse 68% 65% at 75% 25%`) behind the
   upper-right hero region only.

### Spacing, Radii & Elevation

- **Spacing scale:** `--space-1: 0.25rem`, `--space-2: 0.5rem`, `--space-3: 0.75rem`,
  `--space-4: 1rem`, `--space-5: 1.5rem`, `--space-6: 2.5rem`, `--space-7: 3.5rem`.
- **Container widths:** `--content-width: 66.25rem` (`1060px`), horizontal gutter `clamp(1.2rem, 3.5vw, 2.25rem)`; `--prose-width: 42rem`.
- **Radii (architectural restraint):**
  - `4px` — Dossier hover highlight, inline schematic nodes, code tags.
  - `5px` — Core Stack triggers, `EB` monogram outer frame.
  - `6px` — Primary/secondary buttons, Toptal badge, diagram frames, theme toggle, modal stat cards.
  - `8px` — Portrait card, Writing & Beyond the Résumé cards, native `<dialog>`.
  - `999px` — Reserved **only** for the small availability status pill (no pill buttons or pill skill
    clouds).
- **Elevation:** Flat 1px hairline separation (`var(--line)`) is the default. Soft ambient shadow
  (`--shadow`) is reserved strictly for the portrait frame, Loopshelf preview frame, dropdown panels,
  and modal dialogs.

---

## 4. Layout Grids, Breakpoints & Responsive Behavior

### Breakpoints

| Name | Width | Behavior |
| :--- | :--- | :--- |
| **Mobile** | `< 48rem` (`< 768px`, reference `390px`) | Single-column stacking across all grids; single-row `56px` header with toggleable drawer; horizontal compact portrait card placed cleanly above hero headline; `me (the human)` margin note hidden; vertical Proof Strip with horizontal hairlines. |
| **Tablet / Compact** | `48rem`–`62rem` (`768px`–`992px`) | Desktop header nav links visible; hero split tightens gap to `2.25rem`; dossiers remain two-column or collapse cleanly if viewport `< 52rem`. |
| **Desktop** | `>= 62rem` (`>= 992px`, reference `1440px`) | Full `1060px` container, `minmax(0, 1fr) 262px` hero split with `3.5rem` gap, `me (the human)` margin note visible above portrait, 3-column Proof Strip with vertical hairlines, full horizontal dossiers. |

### Section Grid Definitions (Desktop)

- **Hero Split (`.grid-ed-hero`):** `grid-template-columns: minmax(0, 1fr) 262px; gap: 3.5rem; align-items: start;`
  - Portrait column sits at `margin-top: 0.85rem` on desktop to give visual breathing room for the
    `me (the human)` margin note above its top-left corner and align optically with the headline
    cap-height.
- **Proof Strip (`.grid-3`):** `grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 1.5rem;`
  separated by `1px solid var(--line)` right borders on columns 1–2 (converting to bottom borders on
  mobile).
- **Selected Work Dossier (`.grid-ed-dossier`):**
  `grid-template-columns: minmax(0, 1.15fr) minmax(0, 0.85fr); gap: 2.25rem; align-items: center;`
- **Experience Row (`.grid-ed-role`):**
  `grid-template-columns: 11.5rem minmax(0, 1fr); gap: 1.5rem;`
- **Writing + Beyond the Résumé (`.grid-ed-bottom`):**
  `grid-template-columns: minmax(0, 1.35fr) minmax(0, 0.95fr); gap: 3rem;`

### Desktop vs. Mobile Key Transformations

- **Header:**
  - *Desktop (`~58px`):* `[EB] Erid Baldioceda` (left) · `Experience Work Writing About Résumé`
    (center) · `[Theme Toggle] [Résumé (PDF) v]` (right).
  - *Mobile (`~56px`, down from `149px`):* `[EB] Erid Baldioceda` (left) · `[Theme] [Résumé]
    [Menu]` (right). Tapping `Menu` opens a clean full-width slide/dropdown panel below the header
    listing all primary routes (built with native `<details>` or Popover API so it remains usable
    with minimal or zero JS).
- **Portrait Card:**
  - *Desktop:* Vertical `262px`-wide card (`1 : 0.94` photo crop) on the right with metadata footer
    and `me (the human)` note floating above top-left.
  - *Mobile:* Moves to top of hero as a horizontal identity card (`92px × 92px` square photo on the
    left, Escazú time/overlap + compact blue Toptal link stacked cleanly on the right), keeping total
    height compact so the hero headline and primary CTAs remain above the fold.

---

## 5. Component Designs & Visual States

### 5.1 Site Header & Architectural `EB` Monogram

- **Monogram mark (`27×27px`):** Custom inline SVG (`viewBox="0 0 36 36"`): `1.5px` rounded square
  frame (`rx="5"`) in `var(--accent)`, sharp geometric `E` in `var(--ink)`, and `B` in
  `var(--accent)`. Paired with `Erid Baldioceda` in `Newsreader` (`1.2rem`, weight `600`).
- **Navigation links:** `var(--ink-muted)` default; `var(--ink)` on `:hover` and
  `aria-current="page"` (with existing subtle `2px` `var(--accent)` bottom indicator and
  `view-transition-name: nav-indicator`).
- **Résumé download button:** Preserves the split primary PDF download + `<details>` format
  disclosure (`.pdf` and `.docx`) from `ResumeDownload.astro`, restyled from a pill to a `6px`
  architectural button filled with `var(--accent)` / `var(--cta-fg)`.

### 5.2 Availability Status Pill (Content-Driven)

- **Location:** Right edge of the hero top hairline rule, opposite the uppercase role eyebrow.
- **Content source:** Backed by a new optional field in `src/content/profile.yaml` (mirrored in
  `src/lib/content/schemas.ts` and `keystatic.config.ts`), e.g. `availabilityStatus: "Open to new
  roles"`. When omitted or empty, the pill does not render.
- **Visual design:** `999px` pill, `1px solid var(--line)`, `var(--surface)` fill, `IBM Plex Mono`
  `0.71rem`, `var(--ink)` text, preceded by a `6.5px` `var(--accent)` status dot (with subtle
  `2.6s` opacity breath, disabled under reduced motion).

### 5.3 Editorial Portrait Card & `me (the human)` Margin Note

- **Frame:** `1px solid var(--line)`, `8px` radius, `var(--surface)` background, `var(--shadow)`.
- **Photo:** `aspect-ratio: 1 / 0.94`, `object-fit: cover`, `object-position: center 20%`, eager
  loaded with `fetchpriority="high"`.
- **`me (the human)` margin note (desktop only, `>= 48rem`):**
  - Positioned cleanly above the top-left of the portrait frame (`top: -36px; left: 8px; transform:
    rotate(-4deg)`), `pointer-events: none`, `aria-hidden="true"`.
  - Text: **`me`** (in `var(--warm)`) followed by `(the human)` (in `var(--ink-muted)`), paired
    with a fine hand-drawn curved SVG arrow (`stroke: var(--warm)`, `stroke-width: 1.35`) pointing
    down-right toward Erid's portrait.
  - Fades in gently after the portrait settles (`720ms` delay) so it reads as an understated
    postscript rather than competing with the headline.

### 5.4 Live Costa Rica Time & Timezone Closeness

- **Location:** Upper block of the portrait card `<figcaption>` (single authoritative location; do
  not duplicate in the top hero bar).
- **Display format:**
  - Row 1: `MapPinIcon (12px)` + `Escazú, CR` (left, `var(--ink)`, `600`) · live local time e.g.
    `1:43 PM` (right, `IBM Plex Mono`, `tabular-nums`, `var(--accent)`, `600`).
  - Row 2: Dynamic closeness + shared workday overlap, e.g. `1 hr behind you · 7h overlap` or
    `Same time as you · 8h overlap` (`IBM Plex Mono`, `0.68rem`, `var(--ink-muted)`).
- **Computation rules:**
  - Uses `Intl.DateTimeFormat('en-US', { timeZone: 'America/Costa_Rica', hour: 'numeric', minute:
    '2-digit', hour12: true })` (Costa Rica is `UTC-6` year-round with no DST).
  - Compares against visitor's browser timezone (`-(new Date().getTimezoneOffset() / 60)`), rounded
    to clean half/whole hours (`Same time as you`, `X hr(s) behind you`, `X hr(s) ahead of you`).
  - Calculates overlap between 09:00–17:00 Costa Rica and 09:00–17:00 visitor local time.
  - Refreshes every 30–60 seconds via `setInterval` (cleared/re-initialized cleanly across Astro view
    transitions).
- **No-JS fallback:** Server-rendered HTML displays `Escazú, CR` + `UTC-6` and `Central Time
  (no DST)` so the card is complete and accurate with JavaScript disabled.

### 5.5 Compact Toptal Top 3% Badge

- **Locations:** Lower row of the portrait card `<figcaption>` (primary) and a quiet inline link in
  the site footer (secondary). Replaces the large hexagonal `ToptalBadge.astro` component.
- **Visual design:** Full-width compact link row (`padding: 0.4rem 0.6rem`, `6px` radius) styled in
  authentic Toptal brand blue (`--toptal-fg`, `--toptal-bg`, `--toptal-border`), reusing the exact
  Toptal SVG chevron mark path from `src/components/ToptalBadge.astro` (`13px` height), label
  `Vetted Top 3% · Toptal`, and trailing `ArrowUpRightIcon (12px)`.
- **States:** `:hover` darkens border toward `--toptal-fg` and subtly shifts arrow `1px` up-right;
  `:focus-visible` shows `3px solid var(--focus)`.

### 5.6 Two-Tier CTA Bar & Closing Contact Actions

- **Hero primary tier:** `Schedule a 1:1` (solid `var(--accent)` fill, `var(--cta-fg)` text,
  `CalendarClockIcon`) and `Download Résumé` (`var(--surface)` fill, `1px solid var(--line)`,
  `FileDownIcon`). Both use `6px` radius and `>= 44px` (`2.75rem`) touch-target height.
- **Hero secondary tier:** Quiet inline editorial links with progressive underline reveal
  (`GitHub`, `LinkedIn`, `Email`)—preventing button clutter while keeping every contact path one
  click away.
- **Closing Contact band:** Includes `Schedule a 1:1` (primary), `Email` (obfuscated
  `ContactEmail`), **`Chat on WhatsApp`** (restored, env-gated `WhatsAppContact` with
  `MessageCircleIcon`), and `Résumé` (download split control).

### 5.7 Interactive Core Stack & Experience Matrix Dialog

- **Trigger buttons:** `5px` radius, `1px solid var(--line)`, `var(--surface)` fill, displaying
  skill name (`var(--ink)`, `500`) alongside its deduplicated tenure (`IBM Plex Mono`,
  `var(--accent)`, e.g. `TypeScript ~8 yrs`).
  - *Rationale:* Showing `~8 yrs` inline communicates interactive depth far better than a tiny
    `(i)` info icon.
  - *Hover:* Border transitions to `var(--accent)`, `translateY(-1px)`.
  - *Active:* Returns to `translateY(0)`.
- **Native `<dialog>` modal:** Inherits the active Sandstone/Obsidian tokens directly (never
  orphaned outside theme scope). Displays mono eyebrow (`CORE SKILL · EXPERIENCE MATRIX`),
  `Newsreader` title, 2-column recessed stat cards (`Deduplicated Tenure`, `Positions Used`), skill
  summary, and hairline-bordered role rows linking to `/experience/#role-<id>` and related case
  studies. Preserves Invoker Commands (`commandfor`/`command`), `closedby="any"`, and progressive
  enhancement fallbacks.

### 5.8 Selected Work Dossiers & Hover-Alive Schematics

- **Row anatomy:** Full-width horizontal band separated by `1px solid var(--line)` top/bottom rules
  (`padding: 2rem 0.65rem`, `4px` radius).
  - *Default:* Transparent over `var(--bg)`.
  - *Hover:* Transitions smoothly (`180ms`) to `var(--hover)` (`#EFEAE0` in Sandstone, `#171513` in
    Warm Obsidian)—deliberately subtle (~2.5% tonal lift).
- **Left column:** Mono index (`01` in `var(--warm)`) + uppercase category (`AI SYSTEMS · EMPAT
  SPEECH`), `Newsreader` title (`1.55rem`), concise 2-sentence architectural summary, optional
  verified-impact callout (`border-left: 2px solid var(--accent)`, `var(--accent-soft)` fill),
  mono tech stack line, and editorial link (`Read case study ->`) or product links (`Live demo`,
  `Video`, `Code`).
- **Right column:**
  - *For architectural case studies (LLM Pipeline, PII Isolation, GraphQL Incident):* Bespoke inline
    SVG schematics using CSS custom properties (`var(--sunken)`, `var(--surface)`, `var(--line)`,
    `var(--ink)`, `var(--accent)`, `var(--accent-soft)`, `var(--warm)`). Wires are **completely
    still while reading** (`opacity: 0.62`, dashed `4 5`), and **animate smoothly only when hovering
    the parent dossier** (`packetFlow` `1.15s linear infinite`, `opacity: 1`, `stroke-width: 2`).
  - *For visual products (Loopshelf):* Crisp `6px`-framed screenshot with `1px solid var(--line)`
    and `var(--shadow)`.

---

## 6. Light & Dark Themes

- **Mechanism:** Retain the existing `<meta name="color-scheme" content="light dark">`, inline
  pre-paint `localStorage` script, `astro:before-swap` sync, and `ThemeToggle.astro` logic.
- **No flash, no animation replay:** Toggling between Sandstone Light and Warm Obsidian Dark must
  update only the color-scheme state so CSS tokens cross-fade cleanly (`220ms`) **without**
  re-mounting DOM nodes or replaying opening entrance animations.
- **Code syntax highlighting:** Keep Astro Shiki dual themes (`github-light` / `github-dark`) on
  `var(--sunken)` (`#DFD8C8` light / `#0C0B0A` dark), verifying token legibility against Sandstone
  `--sunken`.
- **Print isolation:** `@media print` continues to force `color-scheme: light !important` and pure
  white `#FFFFFF` page background for crisp printing and Playwright PDF generation.

---

## 7. Animations, Interactions & Intended Behavior

### Opening Entrance Choreography (Once on Arrival, ~820ms Core)

The entrance is the site's primary "flashy" visual signature. Once settled, the page becomes quiet
and still.

| Step | Target | Animation | Duration | Delay | Easing |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | `EB` monogram strokes | `stroke-dashoffset: 180 -> 0` | `860ms` | `50ms` | `cubic-bezier(0.22, 1, 0.36, 1)` |
| 2 | Hero top hairline rule | `scaleX(0 -> 1)` from left | `600ms` | `0ms` | `cubic-bezier(0.22, 1, 0.36, 1)` |
| 3 | Headline lines 1, 2, 3 | Baseline mask reveal `translateY(105% -> 0)` + opacity | `620ms` | `70ms`, `155ms`, `240ms` | `cubic-bezier(0.16, 1, 0.3, 1)` |
| 4 | Portrait card & photo | `clip-path: inset(0 0 100% 0) -> inset(0)` + photo `scale(1.05 -> 1)` | `760ms` / `920ms` | `130ms` | `cubic-bezier(0.16, 1, 0.3, 1)` |
| 5 | Eyebrow, lead, CTAs, stack, Proof Strip | Soft rise `translateY(13px -> 0)` + opacity | `500ms` | `160ms`–`540ms` staggered | `cubic-bezier(0.22, 1, 0.36, 1)` |
| 6 | Italic *from architecture* underline | `scaleX(0 -> 1)` sweep | `540ms` | `520ms` | `cubic-bezier(0.22, 1, 0.36, 1)` |
| 7 | `me (the human)` margin note | Gentle opacity + `4px` settle at `-4deg` | `520ms` | `720ms` | `cubic-bezier(0.22, 1, 0.36, 1)` |

- **Mask descender rule:** Headline line wrappers (`.mask-clip`) must include `padding-bottom:
  0.18em; margin-bottom: -0.18em;` so serif descenders (`y`, `g`, `p`) are never clipped during or
  after the rise.
- **No repeat annoyance:** Play the full entrance on initial homepage load only—avoid re-playing
  the full 820ms sequence when returning to `/` via browser back-navigation or Astro View
  Transitions (use a lightweight `sessionStorage` flag or skip on `astro:after-swap`).

### Ongoing Micro-Interactions (Calm & Purposeful)

- **Editorial link underlines (`.ed-link`):** Subtle resting underline (`scaleX(0.32)`, `opacity:
  0.55`) expanding cleanly to `scaleX(1)` (`opacity: 1`) on hover/focus (`200ms`).
- **Dossier hover:** Soft `var(--hover)` background lift (`180ms`) + hover-only dashed flow along
  schematic wires (`packetFlow`, `1.15s linear infinite`).
- **Core Stack triggers:** `1px` lift and `var(--accent)` border highlight on hover.
- **View Transitions & Dialogs:** Preserve `@view-transition { navigation: auto; }` (`main-content`
  fade + `nav-indicator` slide) and enhance `<dialog>` open/close with `@starting-style` where
  supported.

---

## 8. Accessibility & Reduced-Motion Requirements

- **Contrast (WCAG 2.1 AA / 1.4.11):**
  - All body and small mono text must meet `>= 4.5:1` (verified across every Sandstone and Warm
    Obsidian token pair in [Color Tokens](#color-tokens-light-sandstone--dark-warm-obsidian)).
  - Interactive control boundaries and active states must meet `>= 3:1` non-text contrast (use
    `--line-strong` or `--accent` on interactive hover/focus states).
  - Never rely on color alone to convey status or interactivity (availability pill includes text +
    dot; skill triggers include tenure value + button semantics; links include underline/arrow).
- **Focus & Keyboard:**
  - Preserve `:focus-visible { outline: 3px solid var(--focus); outline-offset: 3px; }` across all
    links, buttons, `<summary>`, and dialog controls.
  - Preserve the skip link (`Skip to content`), logical heading hierarchy (`H1` -> `H2` -> `H3`),
    `aria-current="page"`, and Escape / backdrop light-dismiss on dialogs and menus.
  - Mark decorative elements (`EB` SVG internals, `me (the human)` note, status dot, hero dot grid,
    Lucide icons inside labeled buttons) with `aria-hidden="true"`.
- **Reduced Motion (`@media (prefers-reduced-motion: reduce)`):**
  - Disable **all** entrance animations, mask rises, clip-path unveils, monogram stroke draws,
    underline sweeps, status dot pulse, hover schematic packet flow, and view transitions.
  - All content must render immediately at `opacity: 1` and `transform: none`.
- **Forced Colors Mode (`@media (forced-colors: active)`):**
  - Disable decorative paper grain and hero dot/wash overlays (`display: none`).
  - Ensure buttons, skill triggers, status pill, and Toptal badge retain crisp `1px solid
    ButtonBorder` / `CanvasText` borders and standard `Highlight` focus outlines (never relying on
    background fills or box-shadows alone).
- **Progressive Enhancement (Zero-JS Baseline):**
  - All navigation (including mobile drawer via native `<details>`), direct PDF/DOCX downloads, work
    history, project galleries, and static `Escazú, CR · UTC-6` location info must remain fully
    usable with JavaScript disabled.

---

## 9. Essential vs. Flexible Elements

| Essential (Preserve Faithfully) | Flexible (Safe to Adapt During Implementation) |
| :--- | :--- |
| **Sandstone Light (`#EAE4D7`) & Warm Obsidian Dark (`#121110`)** palette pairing with low-glare `--surface` and `--hover` whisper contrast. | Minor tuning of paper-grain opacity (`0.03`–`0.06`) or hero radial wash intensity after real-monitor testing. |
| **Optical serif + clean sans + tabular mono** typographic triad (`Newsreader` + `Inter` + `IBM Plex Mono`). | Exact `@fontsource` weight subsetting or variable-font packaging choices. |
| **Compact `262px` desktop portrait scale** (and horizontal mobile identity card) so work dominates the fold. | Exact photo crop offset (`object-position`) if the portrait asset is updated later. |
| **`me (the human)` margin note** with curved terracotta arrow on desktop, hidden on narrow mobile. | Rendering the 3 words via inline SVG path vs. subset handwritten font. |
| **Architectural `EB` monogram** in the header and single-row `56px` mobile header with drawer. | Whether the `EB` monogram also replaces favicons and OG social image chrome. |
| **Choreographed opening entrance (~820ms) followed by 100% calm reading** (no persistent scroll rails). | Fine-tuning stagger delays within `±80ms` for optimal feel with real webfont paint timing. |
| **Hover-alive architectural schematics** (still while reading; flow animates only on dossier hover). | Exact node wording or box proportions in future case-study diagrams. |
| **Clean text live Costa Rica time + timezone closeness + overlap hours** (no 24h bar; `UTC-6` no-JS fallback). | Exact phrasing of half-hour offsets (e.g. India `UTC+5:30`) and refresh interval (`30s` vs. `60s`). |
| **Compact Toptal Top 3% blue badge** reusing Toptal's real SVG chevron mark. | Placement of the secondary footer Toptal mention. |
| **Editable availability status** sourced from `src/content/profile.yaml` and **restored WhatsApp contact** in the closing Contact band. | Exact YAML field name (`availabilityStatus` vs. `status`) and Keystatic form description. |

---

## 10. Remaining Design Concerns & Unresolved Decisions

The following items should be confirmed before or during implementation:

1. **Rendering `me (the human)` without a fourth webfont:** Shipping a handwritten webfont solely
   for three decorative words adds unnecessary payload. **Recommendation:** Render `me (the human)`
   and its curved arrow as a single tiny (`< 2 KB`) crisp inline SVG with `aria-hidden="true"`,
   or subset `Caveat` to the 10 required characters (`m e ( t h u a n )`).
2. **Homepage Featured Work slot #3:** `erid.dev (this website)` should move off the homepage
   featured trio (remaining on `/projects/`). Confirm whether the third homepage dossier should be
   **Loopshelf** (live open-source product with UI screenshot and video demo, as shown in the
   preview) or **Resolving a Peak-Hour GraphQL Subscription Incident** (CTO crisis leadership with
   telemetry diagram), or whether to expand the homepage to four dossiers.
3. **Inline SVG schematics vs. external `.svg` image files:** `src/assets/images/*-overview.svg`
   rendered via `<img>` cannot inherit CSS custom properties (`var(--accent)`, `var(--surface)`) or
   respond to parent dossier `:hover` for the animated wire flow. Implementing architectural
   diagrams as lightweight inline Astro SVG components solves both theme parity and hover-alive
   animation cleanly (keeping `<img>` for raster screenshots like Loopshelf).
4. **Availability status states:** Decide whether `availabilityStatus` in `profile.yaml` is a single
   optional string (hidden when empty) or an object `{ text, active }` so a calm non-pulsing state
   (e.g. `"Currently leading engineering at ..."`) can be shown when not actively job-hunting.
5. **Hero copy edit vs. `profile.yaml`:** The preview tightens the hero intro to two sentences and
   updates the role eyebrow to explicitly include **Staff** and **Founding Engineer**. Confirm
   whether `profile.yaml` should hold a dedicated short hero summary while keeping the longer
   AI-assisted workflow details on `/about/` and in the résumé model.
6. **`EB` monogram brand extension:** Confirm whether the new geometric `EB` monogram should also
   update `public/favicon.png`, `public/apple-touch-icon.png`, and the generated Open Graph card
   (`src/lib/social-preview.ts` / `og-image.png`).
7. **Core Stack inline tenure on narrow screens:** Currently `CoreSkills` computes deduplicated
   durations dynamically (`buildSkillSummaries()`). Verify visual wrapping across all 8 skills on
   `375px`–`390px` viewports once real computed labels (e.g. `Software Architecture ~10 yrs`) render
   with `IBM Plex Mono`.
8. **Résumé page screen wrapper vs. print parity:** Confirm that applying Sandstone/Obsidian tokens
   to `/resume/`'s screen chrome leaves `dist/resume/erid-baldioceda.pdf`, ATS PDFs, and `.docx`
   exports visually and structurally identical.
