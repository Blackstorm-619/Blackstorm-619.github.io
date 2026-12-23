# 0005: Phased architecture, with Fastify and PostgreSQL later

- Date: 2026-12-22
- Status: Accepted

## Context
Phase 1 is static only, but a backend and database will follow. The structure should let them be added without reworking the frontend.

## Decision
- Phases: 0 setup, 1 static site, 2 containerize + ngrok, 3 backend, 4 database (tracked in `task.md`).
- Backend (Phase 3): Node + Fastify + TypeScript in `api/`, its own container, reached through nginx at `/api/`. Shared types go in `shared/`.
- Database (Phase 4): PostgreSQL as a Compose service with a named volume. The migration tool will be chosen in its own decision record then.
- The frontend reads data only through `web/src/lib/api.ts`, which is the single place that changes when the API arrives.

## Consequences
- Each phase can be shipped and tested on its own.
- Phases 3 and 4 are outlines only. Their details get decided, and recorded here, when they start.
