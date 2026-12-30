# Content authoring

Content lives in `src/content/` (YAML, plus Markdown for posts). Edit it with the local editor
(`pnpm dev`, then open `/keystatic`) or directly in files.

1. Make the change. Never invent dates, metrics, skills, credentials, or ownership; keep dates at
   the precision you actually know.
2. Run `pnpm content:check` for references, slugs, dates, links, and images.
3. Run `pnpm check` and, if résumé content changed, open `dist/resume/erid-baldioceda.pdf` and
   inspect its pages.
4. Review the diff, commit, and push manually.

Posts, projects, and case studies publish only when their `published` flag is true (posts: `draft`
false). The project-specific rules are in
[`.agents/skills/maintain-profile-content/SKILL.md`](../.agents/skills/maintain-profile-content/SKILL.md).

## Editorial roles

- Homepage: identity and hiring intent, a strip of recent employers and dates, three proof figures,
  three project dossiers, then selected roles. Work comes before experience on purpose; see
  [project-scope.md](project-scope.md).
- Experience: a short description of the product and contribution; deeper stories remain linked.
- Résumé: concise, specific contribution bullets; spend more space on recent relevant work.
- Case studies: explain the challenge, personal contribution, trade-offs, and verified outcomes.
- About: first-person background and interests supplied by Erid, rather than another résumé.

Project and case-study records share the Work index. Professional work is identified by its related experience; personal work has no employer association.

## Homepage fields

| Field                                | Where             | Effect                                                    |
| :----------------------------------- | :---------------- | :-------------------------------------------------------- |
| `hero`                               | `profile.yaml`    | Headline lines (one phrase in `*asterisks*`), summary, up to three proof figures |
| `availability`                       | `profile.yaml`    | Status beside the role line; leave empty to hide it       |
| `targetRoles`                        | `profile.yaml`    | Sentence in the contact band                              |
| `timeZone`                           | `profile.yaml`    | Local time on the portrait card                           |
| `featured`                           | `experience/*`    | Shows the role in the homepage experience section         |
| `featured`, `order`                  | `projects/*`      | Puts the project on the homepage, in this order           |
| `brief`                              | `projects/*`      | Challenge, contribution, and outcome; required if featured |
| `diagram`                            | `projects/*`      | Diagram beside the dossier and on the case study          |

The career strip has no field of its own: it lists the most recent published roles.

Write each part of a `brief` as a sentence that reads well without a label, because the site shows
them as continuous text. Set `highlightOutcome` on one featured project at most. Say a figure once on
the homepage, and keep "estimated" wherever it applies.

The erid.dev project uses screenshots of this site. Retake them after a visible design change.

Publishing caution: pushing to main triggers production deployment. A local content edit does not itself authorize that push.
