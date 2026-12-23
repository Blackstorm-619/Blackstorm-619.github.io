# 0010: `shared/` folder and the api service's runtime

- Date: 2026-12-23
- Status: Accepted

## Context
Phase 3 adds `api/`, a Fastify service. Both the web app and the api need the same types (repo, contact request and response). They also both need the portfolio config and the GitHub fetch logic: the build-time snapshot script uses them, and so does the api's live `/api/repos`. Decision 0005 planned a `shared/` folder for this.

## Decision
- **`shared/`** sits at the repo root, next to `web/` and `api/`. It holds `types.ts`, `portfolio.config.ts` (moved from `web/`), `contact.ts` (field limits used by both the form and the server schema) and `github.ts` (`fetchFeaturedRepos`, `safeWebUrl`). It has no build step and no dependencies of its own. Its `package.json` only sets `"type": "module"`.
- Both sides import it with relative paths and `.ts` extensions (for example `../../shared/types.ts`), not as a workspace package. That keeps it simple, and Vite, `tsc` and Node all resolve it the same way. Vite needs `server.fs.allow: ['..']` for dev.
- **The api runs its TypeScript directly** with Node's type stripping (`node src/server.ts`), the same as the fetch script (0007). There's no `dist/` and no compile step. `npm run typecheck` (`tsc`) is used for checking only. Only erasable TS syntax is allowed.
- Both Dockerfiles build from the repo root (as 0008 already does for web) and copy `shared/` to `/app/shared/`, next to `/app/web` or `/app/api`. That way the same relative imports work inside the images.
- The api image is `node:lts-alpine` with production dependencies only. It runs as the `node` user and has a healthcheck on `/api/health`. It publishes no port: only nginx reaches it, on the Compose network.

## Consequences
- One source of truth for shapes and limits. Changing a type breaks both sides' type checks at once.
- No build step makes the api image small and quick to rebuild, but it depends on a Node version with type stripping (Node 22.18+ / 24+). `node:lts-alpine` meets that.
- If `shared/` ever needs its own dependencies, turn it into an npm workspace package (new decision).
