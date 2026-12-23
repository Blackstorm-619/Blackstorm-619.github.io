# 0015: The GitHub Pages build: Vite mode, base path, workflow

- Date: 2026-12-23
- Status: Accepted. Fills in how 0013 is built.

## Context
0013 chose a static build of `web/`, deployed to GitHub Pages from this repo. The details were still open:
- how the static mode is switched on
- how URLs work when Pages serves the site under `/<repo>/`
- what the workflow does

## Decision
- **Static mode is the Vite mode `pages`** (`npm run build:pages` = `vite build --mode pages`), not an environment variable. Setting a variable inline (`VAR=x npm run ...`) doesn't work in Windows shells, and Claude can't create `.env.*` files (0008).
  - `apiEnabled` in `web/src/lib/api.ts` is `import.meta.env.MODE !== 'pages'`.
  - `getRepos()` returns the bundled snapshot, and the Contact section hides the form, keeping the contact links.
  - Vite removes the unused API code, so the Pages bundle contains no `/api/` calls (checked).
- **Base path:** `vite.config.ts` reads `VITE_BASE` (default `/`). The workflow sets it to `/` for a repo named `<owner>.github.io`, comparing case-insensitively, and to `/<repo>/` for any other name. Config paths such as `resumeUrl: '/resume.pdf'` are site-root paths, and `getProfile()` prefixes them with `BASE_URL`. Vite rewrites the asset and favicon paths in `index.html` itself.
- **Workflow** (`.github/workflows/pages.yml`):
  - Runs on push to `master`/`main` when `web/`, `shared/` or the workflow changes, every day at 03:17 UTC (fresh GitHub data), and by hand.
  - Steps: `npm ci`, lint, `build:pages`, then upload and deploy with the official Pages actions (checkout v7, setup-node v7, configure-pages v6, upload-pages-artifact v5, deploy-pages v5).
  - Permissions are limited to `contents: read`, `pages: write` and `id-token: write`.
  - The workflow's own `GITHUB_TOKEN` is passed to `fetch-repos` for a higher rate limit. If GitHub fails, the committed snapshot is used.
- **No 404.html:** the site is a single page with no client-side routes. Add a copy of `index.html` as `404.html` if routes are ever added.
- **Docker is unchanged:** `npm run build` still makes the full version, with the form and the API.

## Consequences
- The daily refresh isn't committed. The deployed site is fresher than `src/data/repos.json` in git, which only changes when someone builds locally.
- GitHub pauses scheduled workflows after 60 days without repo activity, and then the daily refresh stops until it's re-enabled.
- A one-time manual step on GitHub: Settings → Pages → Source: "GitHub Actions".
