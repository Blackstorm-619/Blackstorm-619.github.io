# 0004: Serve with nginx in Docker, expose with ngrok, all via Compose

- Date: 2026-12-22
- Status: Accepted. The GITHUB_TOKEN build secret is superseded by [0008](0008-docker-build-details.md). The host port is superseded by [0011](0011-contact-endpoint-and-anti-abuse.md) (now `127.0.0.1:8088`).

## Context
The site must run in a Docker container, be served by nginx, and be reachable publicly through ngrok.

## Decision
- `web/Dockerfile` is multi-stage: a `node:lts-alpine` stage runs `npm ci && npm run build`, and an `nginx:alpine` stage serves `dist/`. `GITHUB_TOKEN` is passed as a BuildKit secret so it never ends up in an image layer.
- `nginx/nginx.conf`: SPA fallback (`try_files $uri /index.html`), gzip, long cache for hashed `/assets/`, no-cache for `index.html`, and a commented-out `/api/` proxy block for Phase 3.
- `docker-compose.yml` has two services: `web` (host port 8080 → 80) and `ngrok` (`ngrok/ngrok` image, `http web:80`, inspector on 4040).

## Consequences
- One `docker compose up --build` starts the site and the public tunnel.
- The free ngrok plan gives a new random URL each restart unless a static domain is set up in the ngrok dashboard.
- Docker Desktop and an ngrok account are prerequisites.
