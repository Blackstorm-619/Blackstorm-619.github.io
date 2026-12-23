# Portfolio: task tracker

GitHub portfolio for https://github.com/Blackstorm-619. Static Vite + React site served by nginx in Docker and made public with ngrok. A backend and database come in later phases.

Decisions are recorded in [decisions/](decisions/README.md). Update this file as tasks finish.

Legend: `[x]` done · `[ ]` to do · `[~]` in progress · `[!]` blocked (reason given)

## Phase 0: Setup
- [x] `git init`, `.gitignore`
- [x] `task.md` and `decisions/` (0001–0006)
- [x] **User:** install Docker Desktop (2026-12-23: Docker 29.10, Compose v5.8, in `%LOCALAPPDATA%\Programs\DockerDesktop`)
- [ ] **User:** start Docker Desktop so the engine is running (it wasn't on 2026-12-23)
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
- [x] `docker-compose.yml` with `web` (8080:80) and `ngrok` (inspector on 127.0.0.1:4040, waits for web to be healthy)
- [!] `.env.example`: blocked by the `.env.*` deny rule, see 0008. The `.env` format is documented in `docker-compose.yml`.
- [x] Verified web: healthy, `/` returns 200 no-cache, deep link returns index.html, assets are gzipped and cached for a year, missing asset returns 404, and GitHub is reachable from the build
- [x] **User:** create `projects/.env` containing `NGROK_AUTHTOKEN=<token>`
- [x] Verified ngrok (2026-12-23): the public URL serves the site (200), the resume PDF and deep links. URL: `https://tinsel-doorstop-pranker.ngrok-free.dev`.
- [x] Resume: `web/public/resume.pdf` (provided by the user), with `resumeUrl: '/resume.pdf'`
- [ ] Check whether the ngrok URL stays the same after `docker compose restart ngrok`. If it changes, pin the domain from the ngrok dashboard with `--url` in `docker-compose.yml`.
- [x] Committed Phases 0–2 as `c528273` on `master` (2026-12-23). Added `.gitattributes` to keep LF line endings.

## Tooling ([0009](decisions/0009-code-review-hook.md))
- [x] `code-reviewer` subagent and FileChanged review hook, tested live (2026-12-23)
- [x] Fixed the review's first finding: validate `homepage` URLs in `fetch-repos.ts`
- [ ] Open from an earlier review: `getProfile()` in `web/src/lib/api.ts` is synchronous, unlike the "all async" rule. Fix it in Phase 3, when the profile might come from the API.
- [ ] Open from an earlier review (nit): `ProjectCard.tsx` has identical "Code →" and "Live →" link names on every card. Add aria-labels that include the project name.
- [ ] Open from an earlier review: `Projects.tsx` effect has no cancellation. Fix it in Phase 3, when `getRepos` makes real requests.

## Phase 3: Backend ([0005](decisions/0005-phased-architecture-fastify-postgres.md)), outline
- [ ] `api/` Fastify + TS service with Dockerfile and Compose entry
- [ ] Turn on the nginx `/api/` proxy
- [ ] `GET /api/repos` with a server-side cache of GitHub data
- [ ] `POST /api/contact` and a contact form in the frontend
- [ ] `shared/` types used by web and api
- [ ] Switch `web/src/lib/api.ts` to call the API

## Phase 4: Database ([0005](decisions/0005-phased-architecture-fastify-postgres.md)), outline
- [ ] `postgres` Compose service with a named volume
- [ ] Choose a migration tool (new decision record)
- [ ] Tables: contact messages, cached repo data
- [ ] `DATABASE_URL` in `.env`
