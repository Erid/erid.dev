# Design specification: Editorial Monograph

The visual design of erid.dev: type, color, layout, components, and motion. Purpose and page order
are in [project-scope.md](project-scope.md), and technical decisions are in
[architecture.md](architecture.md). [design-reference/](design-reference/README.md) holds the
screenshots that set the direction; this document wins where they disagree.

## Direction

The site should read like a well-made monograph, not a portfolio template. A light serif, warm paper
surfaces, and thin rules carry the identity. Motion happens once on arrival, then the page is still.

These elements are the personality. If a fix would weaken one, find an equivalent first.

- **Type:** a large, light serif headline with one green italic phrase and its underline, mono
  eyebrows, and copper project numbers.
- **Atmosphere:** a warm and pine wash behind the opening, a faint dot grid, and paper grain.
- **Portrait:** the photo with the cat, and the handwritten "me (the human)" with its arrow.
- **Diagrams:** a framed drafting sheet with a mono title, one highlighted node, and dashed wires.
- **Structure:** hairlines and full-width rows instead of rounded cards and pills.
- **Voice:** project dossiers read like short magazine entries, never like a filled-in form.

## Type

| Role      | Family        | Weights            | Used for                                         |
| :-------- | :------------ | :----------------- | :----------------------------------------------- |
| Display   | Newsreader    | 300, 300 italic, 400 | Headings, figures, dossier openings            |
| Body, UI  | Inter         | Variable           | Text, buttons, navigation                        |
| Technical | IBM Plex Mono | 400, 500           | Eyebrows, dates, durations, technologies, code   |

- `h1` and section headings use weight 300. Smaller headings use 400, because 300 is too thin there.
- Nothing is smaller than 12px (`--step--2`), including diagram labels.
- Dates and durations use tabular figures.
- Reading width is 42rem. Body text uses `--ink`, and summaries use `--ink-muted`.
- "me (the human)" is an inline drawing, so it needs no fourth font.

## Color

Tokens live in `src/styles/tokens.css`, and `tests/tokens.test.ts` checks their contrast.

| Token                       | Sandstone (light) | Warm Obsidian (dark) | Role                                     |
| :-------------------------- | :---------------- | :------------------- | :--------------------------------------- |
| `--bg`                      | `#EAE4D7`         | `#121110`            | Page                                     |
| `--surface`                 | `#F5F1E7`         | `#1A1816`            | Header, cards, buttons, dialogs, code    |
| `--hover`                   | `#EFEAE0`         | `#171513`            | Project row under the pointer            |
| `--bg-sunken`               | `#DFD8C8`         | `#0C0B0A`            | Diagrams, contact band, footer           |
| `--ink` / `--ink-muted`     | `#211F1C` / `#565148` | `#F2EFE9` / `#A39E95` | Text                                |
| `--line`                    | `#CBC2B0`         | `#2B2825`            | Decorative hairlines                     |
| `--line-strong`             | `#7F7667`         | `#6E685F`            | Control borders, at least 3:1            |
| `--accent`                  | `#124D3B`         | `#5AC2A0`            | Links, main buttons, highlights          |
| `--accent-soft`             | `#D9E8E1`         | `#172A24`            | Callouts, highlighted node               |
| `--cta-fg`                  | `#F7F4EC`         | `#0D1714`            | Text on main buttons                     |
| `--warm`                    | `#98420C`         | `#E59A4B`            | Eyebrows, numbers, focus ring            |

- Text needs 4.5:1, and control borders and focus rings need 3:1.
- Toptal's blue appears only inside `ToptalLink`.
- The wash and dot grid belong to the homepage opening. Never put them behind long text.
- Grain is one small tile shared by both themes. Raised surfaces cover it.
- Changing theme is instant and never replays the entrance.

## Shape and spacing

- Corners: 4px for nodes and code, 5px for skill buttons, 6px for controls and frames, 8px for cards
  and dialogs. Only the availability status is fully rounded.
- Shadows are for the portrait, product screenshots, menus, and dialogs. Everything else is flat.
- Content is up to 1060px wide. One breakpoint, `56rem`, switches the header, opening, project rows,
  and margin headings together. The résumé sheet has its own.

## Page patterns

- **Header:** one row. Below `56rem` it holds the mark, name, résumé button, and menu; the theme
  toggle moves into the menu.
- **Opening:** role line and status, headline, summary, actions, then portrait, skills, career strip,
  and proof figures. On phones the actions come before the portrait and end above 640px at 390px wide.
- **Project dossier:** number and category, title, then the challenge as a serif opening, my
  contribution, and the outcome. No labels. At most one dossier shows its outcome as a callout. The
  whole row opens the case study, and demo, video, and code links stay separate. Phones hide the
  technology line.
- **Project row:** a text entry for projects without a visual, so none looks unfinished.
- **Experience entry:** dates in a mono margin column, then title, employer, and contributions.
- **Margin headings** (`RailSection`): case studies, roles, and About set each section heading in the
  left margin beside the text.
- **Contact band:** closes the homepage and About, sharing one surface with the footer.
- **Résumé page:** the site's type and colors on screen. The PDF keeps its own look.

## Diagrams

Diagrams are content (`diagram` in a project file), drawn in HTML so their text stays readable and
follows the theme. Lanes stack vertically in narrow spaces and run left to right in wide ones. Each
lane highlights one stage.

## Motion

The entrance plays once per session, on a visit that starts at the homepage.

| Element                       | Motion                       | Runs             |
| :---------------------------- | :--------------------------- | :--------------- |
| Top rule                      | Draws from the left          | 0–500ms          |
| Mark                          | Strokes draw                 | 0–620ms          |
| Headline lines                | Rise from behind a mask      | 40–660ms         |
| Portrait                      | Unveils and settles          | 80–800ms         |
| Summary, actions, and below   | Rise 12px                    | 140–800ms        |
| Underline                     | Sweeps under the italic      | 440–800ms        |
| "me (the human)"              | Fades in                     | 520–820ms        |
| Status dot                    | One slow breath, then still  | 820ms–3.2s       |

- Body text moves but never starts transparent, so nothing delays reading.
- Wires flow only while a project row is hovered or focused.
- Standalone links extend their short underline on hover and focus.
- With reduced motion, every animation and transition is off.

## Accessibility

- Target: WCAG 2.2 AA. Browser tests run axe on every page type in both themes.
- Targets are at least 24px, and 44px for the main controls on phones.
- Accessible names contain the visible label. Links that open a new tab say so.
- With forced colors, decoration goes away, and underlines and borders carry the meaning.
- Without JavaScript, navigation, downloads, galleries, and scheduling work, and controls that need
  scripts are hidden.
