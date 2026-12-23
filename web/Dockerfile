# Build context is the repo root (projects/), so this file can reach web/, shared/ and nginx/.
# The /app/web + /app/shared layout matches the repo, so relative imports of ../shared work.
# See decisions/0004, 0008 and 0010.

# --- Stage 1: build the static site ---------------------------------------
FROM node:lts-alpine AS build
WORKDIR /app/web

# Install dependencies first so this layer is cached until package files change.
COPY web/package.json web/package-lock.json ./
RUN npm ci

COPY shared/ /app/shared/
COPY web/ ./
# Runs fetch-repos (GitHub API, unauthenticated), then tsc, then vite build.
# If GitHub can't be reached, the committed src/data/repos.json snapshot is used.
RUN npm run build

# --- Stage 2: serve with nginx --------------------------------------------
FROM nginx:alpine
COPY nginx/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/web/dist /usr/share/nginx/html
EXPOSE 80
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1/ || exit 1
