# Portfolio API (Fastify). Build context is the repo root (projects/); see decisions/0010.
# Runs TypeScript directly with Node's type stripping, so there's no build step.

FROM node:lts-alpine
ENV NODE_ENV=production
WORKDIR /app/api

# Production dependencies only; cached until package files change.
COPY api/package.json api/package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

# Same layout as the repo, so ../../shared imports resolve.
COPY shared/ /app/shared/
COPY api/src ./src
# Applied at startup (decisions/0014); scripts/ holds the one-off JSONL import.
COPY api/migrations ./migrations
COPY api/scripts ./scripts

# Used only when no database is configured (the JSONL file store).
RUN mkdir -p data && chown node:node data
USER node

ENV HOST=0.0.0.0 PORT=3000
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1:3000/api/health || exit 1
CMD ["node", "src/server.ts"]
