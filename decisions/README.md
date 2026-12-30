# Decisions

One file per decision, numbered in order (`NNNN-short-title.md`). Records are never deleted: when a decision changes, write a new record and set the old one's status to `Superseded by NNNN`.

| #    | Decision                                                                 | Status   |
|------|--------------------------------------------------------------------------|----------|
| 0001 | [Frontend: Vite + React + TypeScript](0001-frontend-vite-react-ts.md)    | Accepted (light/dark superseded by 0016) |
| 0002 | [GitHub data fetched at build time](0002-github-data-at-build-time.md)   | Accepted |
| 0003 | [Hand-picked repo list in config](0003-hand-picked-repo-list.md)         | Accepted |
| 0004 | [Docker + nginx + ngrok via Compose](0004-docker-nginx-ngrok-compose.md) | Accepted |
| 0005 | [Phased architecture: Fastify + PostgreSQL later](0005-phased-architecture-fastify-postgres.md) | Accepted |
| 0006 | [Secrets live in an untracked .env](0006-secrets-in-env-file.md)         | Accepted |
| 0007 | [Fetch script runs on Node's built-in TS support](0007-run-build-script-with-native-node-ts.md) | Accepted |
| 0008 | [Docker build details (no build token, root context, no .env.example)](0008-docker-build-details.md) | Accepted |
| 0009 | [Automatic code review on file change (hook + subagent)](0009-code-review-hook.md) | Accepted |
| 0010 | [`shared/` folder and api runtime (type stripping, no build)](0010-shared-folder-and-api-runtime.md) | Accepted |
| 0011 | [Contact endpoint, anti-spam, localhost-only port 8088](0011-contact-endpoint-and-anti-abuse.md) | Accepted (changes 0004's port) |
| 0012 | [Repos cache in the api, frontend falls back to snapshot](0012-repos-cache-and-frontend-fallback.md) | Accepted (extends 0002) |
| 0013 | [Public site on GitHub Pages, deployed from this repo](0013-github-pages-static-deploy.md) | Accepted (Phase 5) |
| 0014 | [PostgreSQL: postgres.js, SQL migrations, password as a Compose secret](0014-postgres-driver-migrations-secrets.md) | Accepted |
| 0015 | [GitHub Pages build: Vite mode, base path, workflow](0015-pages-build-mode-and-workflow.md) | Accepted |
| 0016 | [Dark-only theme and design tokens](0016-dark-only-theme-and-design-tokens.md) | Superseded by 0027 |
| 0017 | [Fonts: Space Grotesk, Inter, JetBrains Mono, self-hosted](0017-self-hosted-fonts.md) | Superseded by 0027 |
| 0018 | [Motion: CSS, Web Animations API, `useInView` (no GSAP)](0018-motion-architecture.md) | Accepted (motion values superseded in part by 0027) |
| 0019 | [Interactive intro screen on canvas, once per visit](0019-interactive-intro-screen.md) | Accepted (updated 2026-12-30: opt-in via ?intro=1) |
| 0020 | [Content model: experience, case studies, interests](0020-content-model-for-redesign.md) | Accepted (extends 0003; in part superseded by 0022, 0024, 0026, 0027) |
| 0021 | [Contact: "Let's talk" with a Copy Email button](0021-contact-section-copy-email.md) | Accepted |
| 0022 | [Spotify iFrame API for music, local files for interest media](0022-spotify-embed-and-local-interest-media.md) | Accepted |
| 0023 | [Link previews, touch icon and a self-contained 404 page](0023-link-previews-and-404.md) | Accepted |
| 0024 | [Project content from the READMEs, and Chatbots removed](0024-project-content-from-readmes.md) | Accepted (supersedes 0020 in part) |
| 0025 | [Drawer gallery and demo videos](0025-drawer-gallery-and-demo-videos.md) | Accepted (extends 0020, 0024) |
| 0026 | [Hide empty case-study sections](0026-hide-empty-case-study-sections.md) | Accepted (supersedes 0020 in part) |
| 0027 | [Drafting design system (light and dark, Archivo, red pencil)](0027-drafting-design-system.md) | Accepted (supersedes 0016, 0017; 0018 and 0020 in part) |
| 0028 | [Live pathcore demo in WebAssembly](0028-live-pathcore-demo.md) | Superseded by 0030 |
| 0029 | [Project links and project sheets (PDF)](0029-project-links-and-sheets.md) | Accepted |
| 0030 | [Remove the live pathcore demo](0030-remove-live-demo.md) | Accepted (supersedes 0028) |

## Template

```markdown
# NNNN: Title

- Date: YYYY-MM-DD
- Status: Accepted | Superseded by NNNN

## Context
What problem or question led to this decision.

## Decision
What we chose.

## Consequences
What this makes easier or harder, and what to revisit later.
```
