# 0008: Docker build details (supersedes part of 0004 and 0006)

- Date: 2026-12-23
- Status: Accepted

## Context
These came up while building Phase 2:
- 0004 planned to pass `GITHUB_TOKEN` into the image build as a BuildKit secret. The build makes only 6 GitHub API calls, well under the unauthenticated limit of 60 per hour, and a Compose secret sourced from a variable that isn't set makes the setup more fragile.
- The Dockerfile needs both `web/` and `nginx/`.
- 0006 planned a committed `.env.example`. Claude Code's deny rule `Read(**/.env.*)` also blocks writing that file.

## Decision
- The Docker build fetches GitHub data **without a token**. If GitHub can't be reached, the committed `repos.json` snapshot is used, so the build still succeeds. `GITHUB_TOKEN` remains supported for local `npm run build`.
- The Compose build context is the repo root (`projects/`), with `dockerfile: web/Dockerfile`. `.dockerignore` keeps out `node_modules`, `dist`, `.env*`, `.git` and the docs.
- The nginx image has a `wget` healthcheck, and `ngrok` waits for `web` to be healthy before starting.
- The ngrok inspector is published on `127.0.0.1:4040` only, so other machines on the network can't see it.
- No `.env.example` is committed. The user creates `projects/.env` with `NGROK_AUTHTOKEN=...`, as described in `docker-compose.yml`.

## Consequences
- If the site ever features many more repos, add the token back with a Compose build secret.
- Running `docker compose` without `.env` gives a warning, and the ngrok container fails to start. The site on port 8080 still works.
