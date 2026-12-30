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

## Phase 6: Redesign ([0016](decisions/0016-dark-only-theme-and-design-tokens.md), [0017](decisions/0017-self-hosted-fonts.md), [0018](decisions/0018-motion-architecture.md), [0019](decisions/0019-interactive-intro-screen.md), [0020](decisions/0020-content-model-for-redesign.md), [0021](decisions/0021-contact-section-copy-email.md))
Dark, motion-interactive frontend; the brief is `claude demo/redesign_prompt.md`. One milestone at a time: Claude lists the files first and waits for the user's go-ahead, then gives a preview command. No commit or push without asking.

- [x] Audit, questions and answers, decision records 0016–0021 (2026-12-24)
- [x] Code-reviewer agent: config path fixed, motion rules added
- [x] **1. Design tokens and fonts** (2026-12-24): dark-only `:root` tokens (old names kept as aliases), `--on-accent` and `--danger`, self-hosted variable fonts imported in `main.tsx`, button and focus styles, `color-scheme`/`theme-color` meta tags. Lint, type-check and `build:pages` pass; font and favicon URLs follow `VITE_BASE` (checked with `/test/`). Latin font files: Inter 48 KB, JetBrains Mono 40 KB, Space Grotesk 22 KB. Review fix: no `border-radius` in the global `:focus-visible` rule.
- [x] **2. Content model** (2026-12-24): `experience` (2 roles), `highlights` (2 achievements, 5 positions), `interests` (5 groups), `caseStudy` and `title` on 4 featured repos, skills regrouped (C, SQL, Pandas, NumPy, Crow, SFML added) in `shared/types.ts` and `shared/portfolio.config.ts`; getters in `lib/api.ts`. Only the About skills list changes visibly. Web lint, type-check and `build:pages` pass; api typecheck and 20/20 tests pass.
- [x] **3. Motion building blocks** (2026-12-24): `lib/motion.ts` (`installPointerEffects()`: magnetic `.button`s and `.glow-card` glow), `useInView`, `usePrefersReducedMotion`, `Reveal` around each section, fill-sweep and hover-ring buttons, `js` class in `main.tsx`. Lint, type-check and `build:pages` pass. The card glow is first used in milestones 6 and 7.
- [x] **4. Interactive intro** (2026-12-24): canvas nodes (hover pushes, tap for a ripple; dragging later removed), closes only with the Enter button or Enter/Escape, `sessionStorage` flag, `?intro=1` to replay, skipped with reduced motion, page `inert` and scroll-locked while open, paused while the tab is hidden. Lint, type-check and `build:pages` pass.
- [x] Tweaks (2026-12-24): softer intro physics (pointer force 0.6 → 0.33, ripple 7 → 3.8, damping 0.985 → 0.975, max speed 14 → 8); reveals replay on re-entry, smaller and direction-aware ([0018](decisions/0018-motion-architecture.md) note)
- [x] **5. Hero and floating pill navbar** (2026-12-24): fixed glass pill (`Header.tsx`), `useActiveSection` (band at 40–45% of the viewport), sliding `clip-path` highlight that previews on mouse hover, initials on narrow screens; nav items passed from `App.tsx`. Hero: full-height layout, mono eyebrow, display name, staggered lines, first 8 skills as chips, static grid backdrop. Lint, type-check and `build:pages` pass.
- [x] Checkpoint commit of milestones 1–5 (`19ac1db`, local only)
- [x] Intro tuning (2026-12-24): stronger ripple with a 5-step rapid-tap combo; dragging removed in favour of pure repulsion; faster, gliding nodes (`MAX_SPEED` 15, `DAMPING` 0.989) ([0019](decisions/0019-interactive-intro-screen.md) notes)
- [x] **6. Experience** (2026-12-24, final rework): one full-screen `100dvh` stage at every size, 5 open slides (Research, Tayog, PoRs, Achievements, JEE 2024), scroll-pinned fades with a short gap, horizontal bottom timeline (full titles wide, `shortTitle` narrow, click or Left/Right), fluid `clamp()` sizing with no height cutoff; reduced motion: same stage, instant swaps. Highlights folded into the slides. Wider, softer `.glow-card` glow (640px). ([0018](decisions/0018-motion-architecture.md), [0020](decisions/0020-content-model-for-redesign.md) notes). Web and api checks, 20/20 api tests, `build:pages` pass.
- [x] **7. Projects:** row index (hover/focus shifts the row and lights the tags; floating `ProjectPreview` follows the mouse, hidden on touch, keyboard and reduced motion); `CaseStudyDrawer` on a native `<dialog>` (focus trap, Esc, scroll lock, portal outside Reveal) for all six projects, with "Coming soon" for empty sections, a diagram slot and a screenshot/GIF slot that's hidden until set; each row also has its own GitHub ↗ link; `ProjectCard` removed.
- [x] **8. Interests:** full-screen pinned deck like Experience (shared `lib/deck.ts` + `Deck.module.css`), between About and Contact (+ navbar link), three slides from the config (`layout` per group, 0022): Music (compact 420px column: dark Spotify iFrame player, cover with the record half out to the right and a title + status label, same-width tray between two rails; placeholders until links/covers are added), Watch (Movies, Anime, Games poster frames; rAF drift with hover slow-down, drag/flick momentum, wheel and arrows once focused; paused while the slide is inactive), Sports (kit-coloured jerseys with numbers, pedestals, lift + wobble). Reduced motion: unpinned deck with instant swaps, no drift, spin or wobble
- [x] **9. Contact:** "Let's talk", Copy Email with "Copied!", 3 links (2026-12-25): cyan "Contact" label, "Let's talk" at `--text-title`, intro, the address as a fluid mono `mailto:` link with a Copy Email button between two hairlines (stacks under the address at ≤640px), then LinkedIn, GitHub and LeetCode ↗ buttons
  - [x] 2026-12-24: contact form removed from the frontend in every build (`ContactForm`, `sendContact()` deleted; api route and tests kept), see 0021
- [x] **10. Polish:** mobile and touch fallbacks, keyboard, contrast, bundle and font size; remove the old token aliases (2026-12-25): aliases removed; deck timeline labels at full secondary ink (~8:1, was ~3:1); slides keep 0.5rem inside for focus outlines; Music tray scrolls sideways with 44px thumbnails at ≤640px; Retry is a 44px target. Audit clean otherwise (transform/opacity/clip-path only, reduced motion, hover gating, no 375px overflow). JS is ~87 kB gzip (React); fonts load only the Latin subsets (~111 kB); no preload (user choice)
- [x] **11. Build check:** `build:pages` with base `/` and `/test/`, Docker build; update CLAUDE.md (still says light/dark) (2026-12-25): both bases render with all 30 local URLs prefixed and 200 (JS, CSS, favicon, touch icon, resume, 10 covers, 15 posters); Docker web + api images build; api 20/20 tests. Docs: CLAUDE.md, web/README.md and a new top-level README.md
  - [x] Launch hygiene ([0023](decisions/0023-link-previews-and-404.md)): Open Graph + Twitter tags, generated `og.png` (1200×630) and `apple-touch-icon.png` (180×180) via `web/scripts/make-social-images.ts`, self-contained `public/404.html`
- [x] **User:** replaced `web/public/resume.pdf` with a version without the phone number (`51b924a`)
- [x] **User:** add case-study text for the "Coming soon" sections, previews and `.mmd` diagrams when ready: done from the upgraded repos' READMEs, see Phase 7

## Phase 7: Project content refresh ([0024](decisions/0024-project-content-from-readmes.md), [0025](decisions/0025-drawer-gallery-and-demo-videos.md), [0026](decisions/0026-hide-empty-case-study-sections.md))
After the user upgraded the five featured repos on GitHub (pushed 2026-12-26 to 27).

- [x] **Content from the READMEs** (2026-12-30, `53f5f8f`): case studies rewritten from each repo's README, in the profile README's order (Motiverse Video Query, GPT-2 from Scratch, FeedRank, Pathfinding Visualizer, AP Market); Motiverse got a full case study; claims the READMEs no longer back were dropped (FeedRank "production-grade" and "10×", Bootstrap 4); `Chatbots-` removed from the config and the snapshot. One 16:10 WebP preview per project in `web/public/projects/`.
- [x] **Architecture diagrams** (2026-12-30, `6f6fee7`): each README's flowchart in `web/diagrams/*.mmd`, rendered with a site-coloured theme (`mermaid.config.json`) to `public/diagrams/*.svg`; FeedRank, Pathfinding and AP Market drawn top-to-bottom to fit the drawer; shown at natural size.
- [x] **Gallery and demo videos** (2026-12-30, `ff9f420`): `MediaGallery` in the drawer (large item + thumbnail strip); 9 more screenshots; demos as MP4 (Motiverse, Pathfinding, FeedRank, 170–300 KB each), muted and looping, no autoplay under reduced motion; the animated WebPs removed.
- [x] **Hide empty sections** (2026-12-30, `ab913ab`): no more "Coming soon"; sections without text are hidden and numbered without gaps.
- [x] Each step checked: lint, build and `build:pages` pass; drawers checked in the browser; deploy succeeded and live media return 200.
- [ ] **User:** add the case-study text the READMEs don't cover: Pathfinding's `hardPart` and `tradeOff`, AP Market's `outcome` (hidden until set)
- [ ] Optional: dark-theme replacements for FeedRank's light screenshots and video if the repo gets them

## Phase 8: Drafting redesign ([0027](decisions/0027-drafting-design-system.md), [0028](decisions/0028-live-pathcore-demo.md), [0029](decisions/0029-project-links-and-sheets.md), [0030](decisions/0030-remove-live-demo.md))
Built on the branch `drafting-redesign`, merged into `main` and live since 2026-12-30 (spec: `docs/superpowers/specs/2026-12-30-drafting-redesign-design.md`). The dark-only design is replaced by a light and dark drafting design.

- [x] **Design system** (0027): paper, ink and pencil tokens, Archivo Variable only, System/Light/Dark control that follows the system by default, no flash on reload; `npm run check:contrast` checks every text pair (4.5:1 in both modes).
- [x] **Header, hero and projects index** with `#slug` links to each drawer; the drawer is a spec sheet with light and dark diagrams.
- [x] **Restyled sections**: Experience, About, Interests and the footer.
- [x] **Live demo** (0028): "Try the pathfinding core" runs Pathfinding Visualizer's C++ core as WebAssembly (`web/public/wasm/`, rebuilt with `bash scripts/build-wasm.sh`, needs Docker). The recording plays instead if the module can't load.
- [x] **Live demo removed** (0030, 2026-12-30): the owner decided it isn't required. The section, `public/wasm/`, the bindings and the build scripts are gone; Pathfinding Visualizer stays a normal project row (drawer, video, diagram, PDF). Web tests 32 to 26.
- [x] **PDF project sheets** (0029): `node scripts/make-project-sheets.ts` writes `web/public/sheets/`.
- [x] **Favicon and social images** in the drafting palette.
- [x] **Final checks** (2026-12-30): web tests (32), lint, `check:contrast`, `build`, `build:pages` (also with `VITE_BASE=/test/`), api tests (20) and typecheck pass. Browser sweep at 1440x900 and 390x844 in both themes: projects on the first screen, no theme flash, `#feedrank` opens its drawer, the demo loads and runs, reduced motion respected, no text under 13px above the fold, keyboard focus visible. Fixes from the sweep: the projects list renders from the bundled snapshot in the static build (layout shift 0.24 to 0), the drawer's diagram is keyboard-focusable, no stray ring on the drawer panel, the header turns opaque as soon as the page scrolls.
- [x] Lighthouse (mobile, `vite preview` of the pages build): Accessibility 100; Performance 0.85 to 0.89 on this PC (about 0.93 was seen on a fast run). The rest is Total Blocking Time (about 450 ms, in layout of the page and the two pinned decks). The owner accepted Performance 0.89 (median of 5 runs; the target was 0.90) on 2026-12-30; Accessibility is 100.
- [x] **Owner review rounds** (2026-12-30, commits `984d1e3` and `8de8373`): Experience deck alignment and mobile labels, row titles and a "Details" link, scroll-spy marks Contact at the page bottom, dark `--pencil` is `#f26060`, drawer "Hook" renamed "Overview" (PDFs rebuilt), FeedRank diagram arrow fixed. The System/Light/Dark control became a single sun/moon button (note in 0027); the active header link is underlined in `--pencil`; the Experience and Interests headings sit just above their slides; Interests opens on Movies, Anime & Games, then Music, then Sports, with Music and Sports centred between heading and timeline.
- [x] Merged `drafting-redesign` into `main` (fast-forward to `8de8373`) and pushed on 2026-12-30; the Pages deploy succeeded. Live site checked: the sun/moon toggle switches and remembers the theme, `#feedrank` opens its drawer, `sheets/feedrank.pdf` loads. The branch was deleted.
