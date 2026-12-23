# 0012: Repos cache in the api and the frontend's fallback

- Date: 2026-12-23
- Status: Accepted. Extends 0002 (the build-time snapshot stays as a fallback).

## Context
Decision 0002 baked GitHub data into the build, so the repo info only changed on a rebuild. Phase 3 lets the api serve it live, but the unauthenticated GitHub API allows 60 requests an hour and can be slow or down. The site must keep working when the api or GitHub fails.

## Decision
- **`GET /api/repos`** fetches the featured repos with `shared/github.ts` and caches them in memory for `REPOS_CACHE_TTL_SECONDS` (default 3600). Concurrent requests share one fetch that's already in progress.
- If a refresh fails, the api serves the last good data with `source: "stale"` and `Cache-Control: no-store`, and waits 60 s before retrying GitHub. Fresh data is sent with `public, max-age=300`. If nothing has been cached yet, it returns 503.
- `GITHUB_TOKEN` is optional. It's passed at runtime only (Compose env), never at build time (0008).
- **Frontend:** `getRepos()` in `web/src/lib/api.ts` calls `/api/repos`. On any error except an abort, it falls back to the bundled `src/data/repos.json` snapshot, which is still refreshed on every build (0002). The Projects component cancels the request when it unmounts.
- **`getProfile()` stays synchronous on purpose.** The profile lives in `shared/portfolio.config.ts` and is bundled into the page. Making it async would add loading states for data that's already there. If the profile ever moves to the API or database, it becomes async then. This closes the earlier review item about the "all async" rule.

## Consequences
- Repo stars and descriptions update within an hour, with no rebuild.
- The site still shows projects when the api is down: nginx returns 502 and the frontend uses the snapshot.
- The cache is per process and is lost on restart. The first request after a restart pays for the GitHub fetch. Phase 4 can store it in the database.
