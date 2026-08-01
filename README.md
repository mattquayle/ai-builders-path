# AI Builder's Path

A beginner-first learning site for AI development. The initial shell is deliberately
topic-neutral; it will later host practical learning paths oriented around using a
DGX Spark development environment.

## Development

Run these commands from the repository root:

| Command | Purpose |
| --- | --- |
| `npm install` | Install project dependencies. |
| `npm run dev` | Start the local site at `http://localhost:4321`. |
| `npm run build` | Produce the static production site in `dist/`. |
| `npm run preview` | Preview the production build locally. |
| `npm run check:content` | Check lesson, glossary, and downloadable-starter contracts. |
| `npm run build:first-local-model-starter` | Rebuild the learner ZIP from its readable source files. |

## Content

Learner-facing pages are Markdown or MDX files in `src/content/docs/`. Keep content
version-controlled and define unfamiliar learner-facing terms when they first appear.
The page structure and reusable lesson components are intentionally decided in the
Wayfinder map before detailed course content is added.

## Project structure

- `src/content/docs/` — version-controlled learner content.
- `src/content.config.ts` — content collection schema.
- `src/assets/` — build-time assets used by site content and components.
- `public/` — static files served unchanged.
- `starter-projects/` — readable sources for downloadable learner projects.
- `astro.config.mjs` — Astro and Starlight configuration.

The first-local-model download is generated deterministically from
`starter-projects/first-local-model/`. After changing those sources, rebuild the ZIP;
the production build fails if the archive has drifted. Dependency or model revisions
must be revalidated on DGX Spark hardware before updating the starter and its lock file.
