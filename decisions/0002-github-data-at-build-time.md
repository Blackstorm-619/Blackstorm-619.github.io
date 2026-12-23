# 0002: GitHub repo data is fetched at build time

- Date: 2026-12-22
- Status: Accepted

## Context
Phase 1 has no backend. Calling the GitHub API from each visitor's browser is limited to 60 requests per hour per IP without a token, and a token can't be put in browser code safely.

## Decision
`web/scripts/fetch-repos.ts` runs before `vite build`. It fetches each configured repo from the GitHub REST API and writes `web/src/data/repos.json`, which is bundled into the site. It uses `GITHUB_TOKEN` if it's set. If a fetch fails, it keeps the existing snapshot, so a build never breaks. The snapshot is committed so `npm run dev` works offline.

Components read data only through `web/src/lib/api.ts`.

## Consequences
- Visitors never hit GitHub's rate limits, and pages load without extra requests.
- Stars and descriptions are only as fresh as the last build. Rebuild the image to refresh them.
- In Phase 3, `api.ts` switches to `fetch('/api/repos')` and the backend caches GitHub data, with no changes to components.
