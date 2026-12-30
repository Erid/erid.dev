# Design reference

Screenshots of the approved Editorial Monograph preview. They show the intended **appearance** only:
type, color, spacing, composition and mood. Written rules live in
[the design specification](../design-specification.md), which wins wherever the two disagree.

| File                                     | Viewport     | Theme            |
| :--------------------------------------- | :----------- | :--------------- |
| [desktop-light.webp](desktop-light.webp) | 1158px wide  | Sandstone Light  |
| [desktop-dark.webp](desktop-dark.webp)   | 1158px wide  | Warm Obsidian    |
| [mobile-light.webp](mobile-light.webp)   | 390px frame  | Sandstone Light  |
| [mobile-dark.webp](mobile-dark.webp)     | 390px frame  | Warm Obsidian    |

Captured on macOS, because the preview relies on fonts installed there.

## Known errors: do not copy

- **Skill numbers.** Most years and role counts are wrong, and "AI & LLM Systems" is not a skill in
  the content. The site calculates these from the roles.
- **Claims.** "~80% faster", "Verified impact", "0→1 & 300+ orgs" and "Zero local PII persistence" say
  more than the content supports.
- **Mobile header.** It needs 401px, so the menu button is clipped at 390px and narrower.
- **Workday overlap.** The calculation assumes 9–5 on both sides and rounds half hours up. The site
  does not show overlap hours.
- **Diagram text.** The smallest labels render at about 7px on desktop and 6px on mobile. The LLM
  diagram also merges two separate pipelines into one flow.
