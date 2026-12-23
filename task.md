# Portfolio: task tracker

GitHub portfolio for https://github.com/Blackstorm-619. Static Vite + React site served by nginx in Docker and made public with ngrok. A backend and database come in later phases.

Decisions are recorded in [decisions/](decisions/README.md). Update this file as tasks finish.

Legend: `[x]` done · `[ ]` to do · `[~]` in progress · `[!]` blocked (reason given)

## Phase 0: Setup
- [x] `git init`, `.gitignore`
- [x] `task.md` and `decisions/` (0001–0006)
- [x] **User:** install Docker Desktop (2026-12-23: Docker 29.10, Compose v5.8, in `%LOCALAPPDATA%\Programs\DockerDesktop`)
- [x] **User:** start Docker Desktop so the engine is running (running since Phase 2, 2026-12-23)
- [x] **User:** create an ngrok account. The ngrok CLI isn't needed on Windows because the `ngrok/ngrok` container includes it.

## Phase 1: Static site ([0001](decisions/0001-frontend-vite-react-ts.md), [0002](decisions/0002-github-data-at-build-time.md), [0003](decisions/0003-hand-picked-repo-list.md), [0007](decisions/0007-run-build-script-with-native-node-ts.md))
- [x] Scaffold `web/` with Vite `react-ts` (removed the demo assets)
- [x] `web/portfolio.config.ts`: name, bio, skills, contact links, featured repos (6 repos)
- [x] `web/scripts/fetch-repos.ts`, which writes `web/src/data/repos.json` (prefers IPv4, keeps snapshot on failure)
- [x] `web/src/lib/api.ts`: the only data-access module
- [x] Components: Header, Hero, Projects + ProjectCard, About, Contact
- [x] Responsive CSS modules, light/dark via `prefers-color-scheme`
- [x] `npm run build` runs fetch-repos, then `tsc -b`, then `vite build`. Build, lint and type-check pass.
- [ ] **User:** check the site in a browser (`npm run dev`) and say what to change
- [x] Fill in name, title, bio, skills and contact links from the GitHub profile README (2026-12-23). The user chose all 4 contact links and to mention IIT Hyderabad.
- [x] Optional `resumeUrl` in config: the hero shows a Resume button when it's set
- [x] Resume link set (see Phase 2)
- [x] Update `claude demo/CLAUDE.md` with commands and layout

## Phase 2: Containerize + expose ([0004](decisions/0004-docker-nginx-ngrok-compose.md), [0006](decisions/0006-secrets-in-env-file.md), [0008](decisions/0008-docker-build-details.md))
- [x] `web/Dockerfile` (multi-stage node → nginx, healthcheck). Build context is the repo root, plus `.dockerignore`.
- [x] `nginx/nginx.conf` (SPA fallback, gzip, cache headers, nosniff, commented-out `/api/` block)
- [x] `docker-compose.yml` with `web` (8080:80, now `127.0.0.1:8088:80` per 0011) and `ngrok` (inspector on 127.0.0.1:4040, waits for web to be healthy)
- [!] `.env.example`: blocked by the `.env.*` deny rule, see 0008. The `.env` format is documented in `docker-compose.yml`.
- [x] Verified web: healthy, `/` returns 200 no-cache, deep link returns index.html, assets are gzipped and cached for a year, missing asset returns 404, and GitHub is reachable from the build
- [x] **User:** create `projects/.env` containing `NGROK_AUTHTOKEN=<token>`
- [x] Verified ngrok (2026-12-23): the public URL serves the site (200), the resume PDF and deep links. Find the URL with `curl -s http://localhost:4040/api/tunnels`.
- [x] Resume: `web/public/resume.pdf` (provided by the user), with `resumeUrl: '/resume.pdf'`
- [ ] Check whether the ngrok URL stays the same after `docker compose restart ngrok`. If it changes, pin the domain from the ngrok dashboard with `--url` in `docker-compose.yml`.
- [x] Committed Phases 0–2 as `c528273` on `master` (2026-12-23). Added `.gitattributes` to keep LF line endings.

## Tooling ([0009](decisions/0009-code-review-hook.md))
- [x] `code-reviewer` subagent and FileChanged review hook, tested live (2026-12-23)
- [x] Fixed the review's first finding: validate `homepage` URLs in `fetch-repos.ts`
- [x] Review item: `getProfile()` stays synchronous on purpose, because the config is bundled ([0012](decisions/0012-repos-cache-and-frontend-fallback.md))
- [x] Review item (nit): `ProjectCard.tsx` link names now include the project name (screen-reader-only text, so the visible label stays in the accessible name)
- [x] Review item: `Projects.tsx` effect cancels its request with an AbortController

## Phase 3: Backend ([0005](decisions/0005-phased-architecture-fastify-postgres.md), [0010](decisions/0010-shared-folder-and-api-runtime.md), [0011](decisions/0011-contact-endpoint-and-anti-abuse.md), [0012](decisions/0012-repos-cache-and-frontend-fallback.md))
- [x] `shared/`: types, site config (moved from `web/`), GitHub fetch, contact limits
- [x] `api/` Fastify + TS service (runs with type stripping), Dockerfile (non-root, healthcheck), Compose entry with the `api-data` volume (replaced by PostgreSQL in Phase 4)
- [x] nginx `/api/` proxy (resolves the api per request, so the site still loads if the api is down)
- [x] `GET /api/repos`: 1 h in-memory cache, shared in-flight fetch, stale fallback, 60 s back-off
- [x] `POST /api/contact`: strict schema, honeypot, 5/h per-IP rate limit, JSONL store (mode 0600), logs ids only
- [x] Contact form in the frontend. `web/src/lib/api.ts` calls the API and falls back to the snapshot.
- [x] api tests: 16/16 pass (`npm test` in `api/`). Typecheck, web build and lint pass.
- [x] Port moved to `127.0.0.1:8088`: NI Application Web Server holds 8080, and localhost-only stops LAN clients from forging X-Forwarded-For ([0011](decisions/0011-contact-endpoint-and-anti-abuse.md))
- [x] Verified end to end (2026-12-23) through `localhost:8088`: health 200; repos 200 (`github`, 6 repos, `max-age=300`); valid contact 202 and stored in the volume; invalid contact 400; unknown `/api/*` 404; SPA deep link 200. Through ngrok: `/`, `/api/health`, `/api/repos`, `/resume.pdf` and a deep link all 200.
- [ ] **User:** try the contact form in a browser (http://localhost:8088 or the ngrok URL)
- [ ] Optional: get notified of new messages (email or similar, needs a new decision)

## Phase 4: Database ([0005](decisions/0005-phased-architecture-fastify-postgres.md), [0014](decisions/0014-postgres-driver-migrations-secrets.md))
- [x] `db` Compose service: `postgres:18-alpine`, `db-data` volume, healthcheck, no published port. The api waits for it to be healthy.
- [x] Driver and migration tool chosen: postgres.js v4, plus plain SQL files in `api/migrations/` applied at startup by `src/db/migrate.ts` (one transaction, advisory lock)
- [x] Tables (`0001_init.sql`): `contact_messages`, `repos_cache` (single row, keyed by the featured-repo list)
- [x] Password as a Compose secret (`secrets/postgres_password.txt`, gitignored, random) instead of `DATABASE_URL` in `.env`. The api still accepts `DATABASE_URL` and `PG*` variables, and without them it falls back to the JSONL file.
- [x] Repos cache survives restarts: loaded in the background at startup, saved after each fetch
- [x] Imported the 2 Phase 3 messages with `scripts/import-messages.ts` (can be run again safely). Removed the `api-data` mount.
- [x] Tests: 20 unit tests, plus 5 database tests (`TEST_DATABASE_URL`, `*_test` databases only). They caught JSON being encoded twice in `jsonb`, which is now fixed.
- [x] Verified (2026-12-23): migration applied; contact rows stored; repos served from the DB after an api restart with no GitHub call; with the DB stopped, contact returns 500 while repos and health still work; it recovers without a restart; with no DB reachable at startup it exits 1 at once (Docker restarts it); ngrok `/`, `/api/health` and `/api/repos` all 200
- [ ] **User:** once happy, delete the old volume: `docker volume rm projects_api-data`
- [ ] Optional: scheduled backups (`pg_dump` into `backups/`, gitignored)

## Phase 5: Public site on GitHub Pages ([0013](decisions/0013-github-pages-static-deploy.md), [0015](decisions/0015-pages-build-mode-and-workflow.md))
- [x] Static build: `npm run build:pages` (Vite mode `pages`): snapshot repos, no form, no `/api` code in the bundle
- [x] Base path from `VITE_BASE`; `resumeUrl` and assets follow it (checked with `/portfolio/`)
- [x] `.github/workflows/pages.yml`: lint, build and deploy on push, daily at 03:17 UTC, or by hand
- [x] Git history scanned (2026-12-23): no tokens, keys, `.env` or message files ever committed; the only author email is the public gmail
- [x] MIT license (`LICENSE`, added when the GitHub repo was created). Removed the ngrok URL from this file; it's still in older commits, which is harmless.
- [x] **User:** created `Blackstorm-619/Blackstorm-619.github.io` (site at https://blackstorm-619.github.io/). Local `master` renamed to `main` and merged with GitHub's initial commit.
- [x] Pages source: "GitHub Actions"
- [x] Pushed to `origin/main` (2026-12-23). First workflow run succeeded, and https://blackstorm-619.github.io/ serves the site, `/resume.pdf` and the favicon (all 200), with no `/api` calls in the bundle.
- [ ] **User:** look over the live site in a browser
