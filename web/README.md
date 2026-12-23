# web: portfolio frontend

Vite + React + TypeScript. Builds to static files in `dist/` (served by nginx in Phase 2).

## Commands

```bash
npm install
npm run dev          # dev server at http://localhost:5173
npm run fetch-repos  # refresh src/data/repos.json from GitHub
npm run build        # fetch-repos, then type-check, then build to dist/
npm run lint         # oxlint
npm run preview      # serve dist/ locally
```

Set `GITHUB_TOKEN` in the environment for a higher GitHub API rate limit. It's optional.

## Where things are

- `../shared/portfolio.config.ts`: name, bio, skills, contact links and the featured repo list. Edit this to change site content.
- `scripts/fetch-repos.ts`: writes `src/data/repos.json`. On failure it keeps the existing file.
- `src/lib/api.ts`: the only data-access module. Components must not import data directly.
- `src/components/`: one component per section, each with a `.module.css`.
- `src/index.css`: theme variables (light/dark) and shared classes.
