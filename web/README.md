# web: portfolio frontend

Vite + React + TypeScript. Builds to static files in `dist/`: served by nginx in Docker, and deployed to GitHub Pages by `.github/workflows/pages.yml`.

## Commands

```bash
npm install
npm run dev          # dev server at http://localhost:5173
npm run fetch-repos  # refresh src/data/repos.json from GitHub
npm run build        # fetch-repos, then type-check, then build to dist/
npm run build:pages  # the same for GitHub Pages: no API; VITE_BASE sets the base path (default /)
npm run lint         # oxlint
npm test              # node:test files in test/ (theme, links, maze sizes, pathcore)
npm run check:contrast # every text colour pair in both themes must reach 4.5:1
bash scripts/build-wasm.sh          # rebuild public/wasm/ (needs Docker; the output is committed)
node scripts/make-project-sheets.ts # regenerate the PDF project sheets in public/sheets/
npm run preview      # serve dist/ locally
node scripts/make-social-images.ts   # regenerate public/og.png and apple-touch-icon.png (needs Chrome or Edge)
```

Set `GITHUB_TOKEN` in the environment for a higher GitHub API rate limit. It's optional.

## Where things are

- `../shared/portfolio.config.ts`: name, bio, skills, contact links and the featured repo list. Edit this to change site content.
- `scripts/fetch-repos.ts`: writes `src/data/repos.json`. On failure it keeps the existing file.
- `src/lib/api.ts`: the only data-access module. Components must not import data directly.
- `src/components/`: one component per section, each with a `.module.css`.
- `src/index.css`: the light and dark drafting design tokens (colour, type, spacing, motion) and shared classes. The theme (System, Light or Dark) is set before first paint by a script in `index.html`.
- `public/`: `wasm/` (pathcore for the live demo), `sheets/` (PDF project sheets), `diagrams/` (light and dark SVGs), favicon, resume, interest media (`interests/`), the generated `og.png` and `apple-touch-icon.png`, and a self-contained `404.html`.
