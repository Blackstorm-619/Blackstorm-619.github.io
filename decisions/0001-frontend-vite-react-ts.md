# 0001: Frontend is Vite + React + TypeScript

- Date: 2026-12-22
- Status: Accepted. Superseded in part by 0016 (light/dark themes replaced by dark only).

## Context
The site needs to build to static files that nginx can serve. Later it will call a backend API.

## Decision
Use Vite with the `react-ts` template, in `web/`. Style with plain CSS modules (no UI library), with light and dark themes via `prefers-color-scheme`.

## Consequences
- Fast dev server and builds. The output in `dist/` is static, which fits nginx.
- TypeScript types can later be shared with the Fastify backend (see 0005).
- No UI library means fewer dependencies, but every component is styled by hand.
