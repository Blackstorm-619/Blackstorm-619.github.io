# Drafting Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Restyle the portfolio as a light/dark "drafting table" site with the projects and their results on the first screen, a live WebAssembly Pathfinding demo, `#slug` project links and a PDF sheet per project.

**Architecture:** Restyle in place. Keep `api.ts`, the drawer, `MediaGallery` and the two decks. Rebuild the header, hero and project index. Theme tokens switch on `<html data-theme>`, set before paint by an inline script. Generated artifacts (WASM, diagrams, PDFs, social images) are built by hand and committed, so CI stays Node-only.

**Tech Stack:** React 19, Vite 8, TypeScript, CSS modules, `@fontsource-variable/archivo` (width axis), Emscripten in Docker (`emscripten/emsdk`), Mermaid CLI, local Chrome headless, Node 26 `node:test`.

**Spec:** `docs/superpowers/specs/2026-12-30-drafting-redesign-design.md` (approved 2026-12-30). Read it alongside this plan; section numbers below (§) refer to it.

## Global Constraints

- **Working rules** (CLAUDE.md):
  - Before each task, show the owner the task's file list and wait for a go-ahead.
  - Commit only after the owner OKs it; never push without asking.
  - Never invent content.
- **Branch:** all work on `drafting-redesign` (the Pages workflow deploys only `main`/`master`). Merge to `main` only in Task 9, with the owner's OK.
- **Copy:** only the approved §5.3 copy, the §7 headings and labels, and existing config/README text. `MediaRef.caption` exists, but no captions are written (none were approved).
- **Palette:** exactly the hex values in §5.1, under the token names `--paper --surface --ink --ink-muted --rule --grid --pencil --on-pencil`.
- **Contrast:** every text pair ≥ 4.5:1 in both modes; control boundaries use `--ink-muted`.
- **Type:**
  - one family: Archivo Variable (`@fontsource-variable/archivo/wdth.css`)
  - sizes below the hero are only `--text-heading`, `--text-body` (17px) and `--text-sm` (14px)
  - nothing under 13px above the fold; sentence case; no `text-transform: uppercase` or letter-spaced labels
- **Banned:** eyebrow labels, chips/tags/badges, decorative 01/02 numbering, glow, glass blur, gradient washes, fake LIVE/SCROLL cues, a 50/50 split hero, nested bordered cards.
- **Motion:**
  - explicit properties only, never `transition: all`
  - durations `--dur-fast` 140ms, `--dur-base` 180ms, `--dur-slow` 240ms
  - `--ease-out: cubic-bezier(0.2, 0.7, 0.2, 1)`
  - full `prefers-reduced-motion` support (§5.6)
- **Paths and data:**
  - every config asset path goes through `sitePath()`/`withSitePath()`, checked with `VITE_BASE=/test/ npm run build:pages`
  - components get data only from `web/src/lib/api.ts`
- **Node TS:** `.ts` import extensions, erasable syntax only (no enums or namespaces).
- **Tests:** `node --test` files in `web/test/*.test.ts`, run with `npm test` in `web/`. They may import only modules free of `import.meta.env` and the DOM.
- **Each task ends** with `npm test`, `npm run lint` and `npm run build` passing in `web/`.

## Review Focus

1. **Storage blocked** (private mode or a strict browser): the theme script and toggle must not throw. The theme follows the system, and the toggle still works for the session. Tested in Task 1.
2. **A project link opened before the repo list has loaded** (the dev server fetches `/api/repos`): the drawer must open once the repos arrive, not be dropped. Checked in Task 3.
3. **Rotating a phone or resizing across 480px during a demo playback:** cancel the animation, switch grid size, draw a new maze, and leave no stale frames running. Checked in Task 6.
4. **Switching theme with the drawer open or the demo visible:** the diagram swaps to the matching SVG, and the canvas redraws in the new colours at once. Checked in Tasks 4 and 6.
5. **The WASM fetch failing or being slow, or Run being pressed twice:** the fallback recording appears with no unhandled rejection, and a second Run restarts playback without overlapping animations. Checked in Task 6.

---

### Task 1: Tokens, fonts, theme engine, contrast check

**Files:**
- Create: `web/src/lib/theme.ts`, `web/src/hooks/useTheme.ts`, `web/scripts/check-contrast.ts`, `web/test/theme.test.ts`, `web/test/contrast.test.ts`, `decisions/0027-drafting-design-system.md`
- Modify:
  - `web/src/index.css`: tokens; legacy aliases
  - `web/src/main.tsx`: fonts
  - `web/index.html`: inline theme script, `theme-color`
  - `web/public/404.html`
  - `web/package.json`: deps; `"test": "node --test test/"`; `"check:contrast": "node scripts/check-contrast.ts"`
  - `.github/workflows/pages.yml`: add `npm test` after lint
  - `decisions/README.md`

**Interfaces:**
- Produces:
  - `web/src/lib/theme.ts`:
    - `type ThemePref = 'system' | 'light' | 'dark'`
    - `type ThemeMode = 'light' | 'dark'`
    - `const THEME_KEY = 'theme'`
    - `readThemePref(storage: Pick<Storage, 'getItem'> | null): ThemePref`
    - `saveThemePref(storage: Pick<Storage, 'setItem' | 'removeItem'> | null, pref: ThemePref): void`
    - `resolveTheme(pref: ThemePref, systemDark: boolean): ThemeMode`
    - `applyTheme(mode: ThemeMode, root?: HTMLElement): void`
  - `web/src/hooks/useTheme.ts`: `useTheme(): { mode: ThemeMode; pref: ThemePref; setPref(pref: ThemePref): void }`
  - Tokens in `index.css`:
    - colour (§5.1)
    - `--text-display --text-heading --text-body --text-sm`
    - `--font-sans`
    - `--dur-fast --dur-base --dur-slow --ease-out`
    - `--radius-plate: 2px`, `--radius-control: 4px`
  - Legacy aliases (removed in Task 5): `--bg-main --bg-surface --text-primary --text-secondary --accent --border-subtle --text-title --text-label --font-display --font-body --font-mono` → new tokens.

- [ ] **Step 1: Write the failing tests**

`test/theme.test.ts`:
- `readThemePref`: returns `'system'` for `null` storage, for a missing key, for `'blue'`, and when `getItem` throws; returns `'dark'` for a stored `'dark'`.
- `resolveTheme('system', true) === 'dark'`; `resolveTheme('light', true) === 'light'`; `resolveTheme('system', false) === 'light'`.
- `saveThemePref`: with `'system'`, calls `removeItem('theme')`; with `'dark'`, calls `setItem('theme','dark')`; a throwing storage doesn't throw.

`test/contrast.test.ts`:
- `contrastRatio('#000000','#FFFFFF')` ≈ 21 (±0.01).
- `contrastRatio('#13233A','#EEF2F5')` ≈ 14.03 (±0.05).
- `parseThemeTokens(css)` on a two-block fixture returns `light['--ink']` and `dark['--ink']`.

- [ ] **Step 2: Run** `npm test` in `web/`. Expected: FAIL (modules not found).

- [ ] **Step 3: Implement `theme.ts` and `check-contrast.ts`**
  - `applyTheme` sets `root.dataset.theme`, `root.style.colorScheme`, and `<meta name="theme-color">` content from the computed `--paper`.
  - `check-contrast.ts`:
    - exports `contrastRatio(a: string, b: string): number` and `parseThemeTokens(css: string): { light: Record<string,string>; dark: Record<string,string> }`, reading the `:root` and `:root[data-theme='dark']` blocks
    - when run directly (`import.meta.main`), checks the pairs `ink`/`ink-muted`/`pencil` on `paper`/`surface` and `on-pencil` on `pencil`, prints a table, and exits 1 if any pair is < 4.5
- [ ] **Step 4: Run** `npm test`. Expected: PASS.
- [ ] **Step 5: Tokens and fonts**
  - In `index.css`, write both palettes, the type, motion and shape tokens, and the legacy aliases.
  - Fonts: `npm i @fontsource-variable/archivo`; `npm rm @fontsource-variable/inter @fontsource-variable/jetbrains-mono @fontsource-variable/space-grotesk`. In `main.tsx`, import `'@fontsource-variable/archivo/wdth.css'`.
  - `--font-sans: 'Archivo Variable', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif`.
- [ ] **Step 6: Inline script** as the first child of `<head>` in `index.html` and `404.html`. It repeats `readThemePref`/`resolveTheme` in plain JS inside `try/catch`, sets `data-theme` and `colorScheme`, and sets `theme-color` to `#EEF2F5`/`#0E1C2C`. `404.html` also gets both palettes inline.
- [ ] **Step 7: Verify**
  - `npm run check:contrast` → all pairs ≥ 4.5, exit 0.
  - `npm run lint`, `npm run build`: pass.
  - In the dev server, set `localStorage.theme='dark'` and reload: dark with no flash (Playwright screenshot right after `domcontentloaded`). With storage blocked (Playwright `context.addInitScript` making `localStorage` throw): no console error.
- [ ] **Step 8:** Write decision 0027, from §5–§6, superseding 0016, 0017 and parts of 0018 and 0020. Add it to the index.
- [ ] **Step 9:** Ask the owner, then commit: `Drafting tokens, Archivo, theme engine and contrast check`.

### Task 2: Header, hero, page order, opt-in intro, motion clean-up

**Files:**
- Create: `web/src/components/ThemeControl.tsx` + `.module.css`, `web/test/intro.test.ts`
- Modify:
  - `web/src/components/Header.tsx` + `.module.css`
  - `web/src/components/Hero.tsx` + `.module.css`
  - `web/src/App.tsx`
  - `web/src/lib/intro.ts`
  - `web/src/lib/motion.ts`: remove `installPointerEffects`; durations 140/180/240
  - `web/src/components/Intro.tsx` + css: token colours
  - `shared/types.ts`: `heroLines?: string[]` on `PortfolioConfig`
  - `shared/portfolio.config.ts`: `heroLines`
  - `web/src/index.css`: drop `.glow-card` and the `[data-reveal]` rules
  - `decisions/0019-*.md`: dated note
- Delete: `web/src/components/Reveal.tsx`; `web/src/hooks/useInView.ts` only if nothing else imports it (check with grep).

**Interfaces:**
- Consumes: `useTheme()` (Task 1).
- Produces:
  - `shouldShowIntro(search?: string, reduced?: boolean): boolean`: true only when `?intro=1` and not reduced
  - `<ThemeControl />`: a radio group named "Theme" with options "System", "Light", "Dark"
  - section ids in order: `top, projects, try, experience, about, interests, contact`

- [ ] **Step 1: Write the failing test** `test/intro.test.ts`:
  - `shouldShowIntro('', false) === false`
  - `shouldShowIntro('?intro=1', false) === true`
  - `shouldShowIntro('?intro=1', true) === false`
  - `shouldShowIntro('?intro=0', false) === false`
- [ ] **Step 2: Run** `npm test`. Expected: FAIL (the old signature reads `sessionStorage`).
- [ ] **Step 3: Implement `shouldShowIntro`** with defaults `location.search` and `prefersReducedMotion()`. Remove `markIntroSeen` and its callers.
- [ ] **Step 4: Run** `npm test`. Expected: PASS.
- [ ] **Step 5: Header (§7.1)**
  - A fixed single line, transparent over the hero, with `--paper` and a bottom hairline after scroll. Use the existing `useActiveSection`, plus a scroll position past `#top`.
  - Nav: Projects, Experience, About, Interests, Contact.
  - `ThemeControl` as native radios styled as a segmented control.
  - ≤ 720px: name, icon-only theme control (visually hidden labels), and a "Menu" button (`aria-expanded`, `aria-controls`) opening a full-width list; Esc closes it.
- [ ] **Step 6: Hero (§7.2)**
  - The `--grid` 24px line pattern behind the whole hero, including under the header.
  - The name at `--text-display`, condensed (`font-stretch: 75%`), weight 750.
  - `profile.heroLines ?? [title, tagline]`, with `heroLines` set to the two approved lines.
  - One `.button-primary` "Download résumé" to `sitePath(resumeUrl)`.
  - Height fits the content plus `--space-16`.
- [ ] **Step 7: `App.tsx`**
  - New order: Hero, Projects, (a `try` placeholder added in Task 6), Experience, About, Interests, Contact.
  - Remove the `Reveal` wrappers and `installPointerEffects`.
  - Footer: "© {year} {name}" and a "Play the intro" link to `?intro=1`.
- [ ] **Step 8: Intro canvas colours** from tokens: nodes `--ink-muted`, links `--rule`, ripple `--pencil`.
- [ ] **Step 9: Verify with Playwright at 1440×900 and 390×844, light and dark**
  - The project section's top edge is within the first viewport at 1440×900.
  - No element with text under 13px above the fold (evaluate `getComputedStyle(fontSize)` over visible text nodes).
  - No intro without `?intro=1`.
  - The menu opens and closes by keyboard.
  - The theme control persists across a reload.
- [ ] **Step 10:** Add the 0019 note (the intro is opt-in). Ask the owner, then commit: `Header, hero, page order and opt-in intro`.

### Task 3: Project index, figure plate, slugs and project links

**Files:**
- Create: `web/src/lib/projectLinks.ts`, `web/test/projectLinks.test.ts`, `web/src/components/FigurePlate.tsx` + `.module.css`
- Modify:
  - `shared/types.ts`: `FeaturedRepo.slug: string` (required); `FeaturedRepo.result?: string`; `MediaRef.caption?: string`
  - `shared/portfolio.config.ts`: slugs and the five approved results
  - `web/src/lib/api.ts`: `ProjectInfo` gains `slug: string` and `result?: string`; `export function sitePath`
  - `web/src/components/Projects.tsx` + `.module.css`
- Delete: `web/src/components/ProjectPreview.tsx` + css (replaced by `FigurePlate`).

**Interfaces:**
- Produces:
  - `parseProjectHash(hash: string, slugs: readonly string[]): string | null`
  - `projectLink(origin: string, base: string, slug: string): string`
  - `<FigurePlate media={MediaRef} />`
  - `ProjectInfo.slug`, `ProjectInfo.result`
  - `sitePath(url: string): string`, exported from `api.ts`
- Slugs: `motiverse-video-query`, `gpt2-from-scratch`, `feedrank`, `pathfinding-visualizer`, `ap-market`.

- [ ] **Step 1: Write the failing tests** `test/projectLinks.test.ts`:
  - `parseProjectHash('#feedrank', slugs) === 'feedrank'`
  - `parseProjectHash('#FeedRank', slugs) === null` (exact match)
  - `parseProjectHash('#projects', slugs) === null`
  - `parseProjectHash('', slugs) === null`
  - `parseProjectHash('#feedrank?x', slugs) === null`
  - `projectLink('https://blackstorm-619.github.io', '/', 'feedrank') === 'https://blackstorm-619.github.io/#feedrank'`
  - `projectLink('http://localhost:4173', '/test/', 'ap-market') === 'http://localhost:4173/test/#ap-market'`
- [ ] **Step 2: Run** `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement both functions in `projectLinks.ts`.
- [ ] **Step 4: Run** `npm test`. Expected: PASS.
- [ ] **Step 5: Types, config and `api.ts`.** `npm run build` must type-check, since `slug` is required on all five entries. The results are the §5.3 lines, verbatim.
- [ ] **Step 6: Project rows (§7.3)**
  - Name at `--text-heading` condensed.
  - Pencil `result`, with the CSS leader line (`::before`: 20px × 1px `--pencil` line plus a 3px dot, `aria-hidden` by being a pseudo-element).
  - Description, unclamped.
  - Stack as a comma list in `--text-sm` `--ink-muted`.
  - A "GitHub" text link.
  - Rows split by 1px `--rule`. No index numbers, no chips.
- [ ] **Step 7: The hover/focus `FigurePlate`**
  - Same pointer-only rules as today.
  - Opacity change of 240ms between projects; none under reduced motion.
  - At ≥ 1100px, the builder may pin it in the right gutter, with the list ≥ 7/12 of the width.
- [ ] **Step 8: Project links in `Projects.tsx`**
  - On mount and `hashchange`, `parseProjectHash`. Keep a pending slug until the repos are loaded, then scroll `#projects` into view (`behavior: 'instant'`) and open that drawer (Review Focus 2).
  - Opening the drawer: `history.replaceState(null, '', '#' + slug)`. Closing: `#projects`.
- [ ] **Step 9: Verify**
  - `npm run dev`, open `/#feedrank`: the FeedRank drawer is open. With the api stopped it opens after the snapshot fallback; with the api running it opens after the fetch.
  - Back doesn't walk through drawers.
  - `/#projects` scrolls only.
  - Rows show the five results at 390×844 without truncation.
- [ ] **Step 10:** Ask the owner, then commit: `Project index with results, figure plates and #slug links`.

### Task 4: Drawer as a spec sheet, gallery plates, theme-matched diagrams, Copy link

**Files:**
- Create: `web/diagrams/mermaid.light.json`, `web/diagrams/mermaid.dark.json`, `web/public/diagrams/<slug>-light.svg` and `-dark.svg` (×5)
- Modify:
  - `web/src/components/CaseStudyDrawer.tsx` + css
  - `web/src/components/MediaGallery.tsx` + css
  - `shared/portfolio.config.ts`: `diagram.src` becomes `/diagrams/<slug>` with no extension, and the render command in the comment
- Delete: `web/diagrams/mermaid.config.json`, `web/public/diagrams/<slug>.svg` (×5)

**Interfaces:**
- Consumes: `useTheme()`, `FigurePlate`, `ProjectInfo.slug/result`, `projectLink`, `sitePath`.
- Produces: drawer actions "Code on GitHub", "Live site", "Copy link" ("Copied" for 2s). "Project sheet (PDF)" is added in Task 7.

- [ ] **Step 1: Mermaid themes.** Write both JSON files with the §9.1 colours (light nodes `#FFFFFF`, border `#13233A`, lines `#4A5A6E`, clusters `#E3E9EF`; dark nodes `#14263A`, border and lines `#A3B5CA`, clusters `#0E1C2C`, text `#E8EEF5`). Font stack `system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif`; `useMaxWidth: false`.
- [ ] **Step 2: Render 10 SVGs** in `web/`, using `PUPPETEER_SKIP_DOWNLOAD=1` and a puppeteer config pointing at the local Chrome (0024 note):
  `npx -y @mermaid-js/mermaid-cli -i diagrams/<slug>.mmd -o public/diagrams/<slug>-<mode>.svg -b transparent -c diagrams/mermaid.<mode>.json -p <puppeteer.json>`
  Expected: 10 files, each with a `width` attribute ≤ 640.
- [ ] **Step 3: Drawer (§7.4)**
  - Top: title, pencil result, description, plain stack list, and the actions as text links.
  - Section `h3`s with no numbers: "Hook", "The hard part", "Architecture", "Trade-off", "Outcome".
  - Diagram: `sitePath(diagram.src + '-' + mode + '.svg')` in a `FigurePlate`.
  - Slide 240ms; instant under reduced motion.
- [ ] **Step 4: `MediaGallery`.** The stage in a plate; thumbnails are small plates; the active one has a 1px `--ink` border; the play badge stays.
- [ ] **Step 5: Verify with Playwright**
  - Open FeedRank in light, switch to dark with the drawer open: the diagram `src` ends with `-dark.svg` without closing the drawer (Review Focus 4).
  - "Copy link" puts `…/#feedrank` on the clipboard (grant clipboard permission in Playwright).
  - Diagram text is ≥ 13px at 1440 and 390 (measure the SVG text bounding box scale).
  - `VITE_BASE=/test/ npm run build:pages && npx vite preview --base /test/`: the diagrams load (200).
- [ ] **Step 6:** Ask the owner, then commit: `Drawer as spec sheet with theme-matched diagrams`.

### Task 5: Experience, About, Interests, Contact; remove legacy tokens

**Files:**
- Modify:
  - `web/src/components/Experience.tsx` + css, `Deck.module.css`, `web/src/lib/deck.ts` (only if it styles numbers)
  - `About.tsx` + css
  - `Interests.tsx` + css, `MusicShelf.module.css`, `PosterLoops.module.css`, `FigurineShelf.module.css`
  - `Contact.tsx` + css
  - `web/src/index.css`: delete the legacy aliases, `.section-title`, `.tag-list`; restyle `.button`

**Interfaces:**
- Consumes: the Task 1 tokens only.
- Produces: no component reads a legacy alias. `grep -rE "var\(--(bg-main|bg-surface|text-primary|text-secondary|accent|border-subtle|text-title|text-label|font-display|font-body|font-mono)\)" web/src` returns nothing.

- [ ] **Step 1: Experience (§7.6)**
  - `h2` "Experience" replaces the eyebrow.
  - The slide meta becomes "Jun–Dec 2025" (`--ink-muted`, no index).
  - Timeline: dots and line `--ink-muted`, the active dot `--pencil`.
  - Type mapped to heading/body/sm.
  - Scroll behaviour and content untouched.
- [ ] **Step 2: About (§7.7).** `h2` "About"; skills as a `<dl>` of group (`--ink`) and comma list (`--ink-muted`).
- [ ] **Step 3: Interests (§7.8)**
  - `h2` "Interests".
  - Material tokens (`--bg-deep --bg-raised --vinyl-groove --pedestal-top --pin --shadow-ink --shadow-soft --highlight-faint`) get light and dark values chosen by the builder. Shelves must still read as objects in light mode.
  - Jerseys keep their kit colours.
  - Text only `--text-body`/`--text-sm`.
- [ ] **Step 4: Contact (§7.9)**
  - `h2` "Contact".
  - The email as a large `--ink` link, plus "Copy email" ("Copied" for 2s).
  - LinkedIn, GitHub and LeetCode as text links with no appended arrows.
- [ ] **Step 5: Buttons and legacy tokens.** `.button` becomes sentence case, Archivo `--text-body`, `--radius-plate`, 1px `--ink-muted` border, transitions on `background-color, border-color, color` at `--dur-fast`. Delete the aliases, `.section-title` and `.tag-list`.
- [ ] **Step 6: Verify**
  - The grep in Produces is empty.
  - `npm run check:contrast` passes.
  - Playwright at 1440×900 and 390×844, light and dark: every section screenshot shows no all-caps labels (search for `text-transform: uppercase` in computed styles of visible text: none), no chips, no numbers before headings.
  - Both decks still pin and step.
- [ ] **Step 7:** Ask the owner, then commit: `Restyle Experience, About, Interests and Contact; drop legacy tokens`.

### Task 6: Live pathcore demo (WebAssembly)

**Files:**
- Create:
  - `web/wasm/pathcore_bindings.cpp`, `web/scripts/build-wasm.sh`
  - `web/public/wasm/pathcore.mjs`, `pathcore.wasm`, `SOURCE.txt`, `first-maze.json`
  - `web/scripts/make-first-maze.ts`
  - `web/src/lib/pathcore.ts`, `web/src/lib/mazeCanvas.ts`
  - `web/src/components/PathfindingDemo.tsx` + `.module.css`
  - `web/test/pathcore.test.ts`
  - `decisions/0028-live-pathcore-demo.md`
- Modify: `web/src/App.tsx` (the `try` section after Projects; nav unchanged), `decisions/README.md`

**Interfaces:**
- C exports (`extern "C"`, `EMSCRIPTEN_KEEPALIVE`):
  - `pf_generate(int w, int h, uint32_t seed, double loops) -> int` (1 = ok; 0 if w/h is outside 3–99)
  - `pf_set_wall(int x, int y, int wall) -> int` (1 if changed; 0 for out of bounds, start or end)
  - `pf_width() / pf_height() -> int`
  - `pf_walls_ptr() -> uint8_t*` (row-major, 1 = wall)
  - `pf_start_x() / pf_start_y() / pf_end_x() / pf_end_y() -> int`
  - `pf_solve(int algorithm) -> int` (0 Dijkstra, 1 A*, 2 BFS, 3 DFS; returns found)
  - `pf_visited_ptr() / pf_path_ptr() -> int32_t*` (x,y pairs)
  - `pf_visited_len() / pf_path_len() -> int` (number of points)
  - `pf_elapsed_ms() -> double`
- `web/src/lib/pathcore.ts`:
  - `type Algorithm = 'dijkstra' | 'astar' | 'bfs' | 'dfs'`
  - `interface Point { x: number; y: number }`
  - `interface Maze { width: number; height: number; walls: Uint8Array; start: Point; end: Point }`
  - `interface SolveResult { found: boolean; visited: Int32Array; path: Int32Array; elapsedMs: number }`
  - `interface Pathcore { generate(width: number, height: number, seed: number, loops: number): Maze; setWall(x: number, y: number, wall: boolean): Maze | null; solve(algorithm: Algorithm): SolveResult }`
  - `loadPathcore(moduleUrl: string): Promise<Pathcore>`, cached per URL. It returns copies of the buffers, never live views of WASM memory.
- `web/src/lib/mazeCanvas.ts`:
  - `interface MazeColors { wall: string; visited: string; path: string; start: string; end: string }`
  - `drawMaze(ctx: CanvasRenderingContext2D, maze: Maze, cell: number, colors: MazeColors, progress?: { visited: Int32Array; count: number; path: Int32Array | null }): void`
- `first-maze.json`: `{ landscape: { width: 31, height: 19, seed: number, walls: number[], start, end }, portrait: { width: 21, height: 27, … } }`

- [ ] **Step 1: Write `build-wasm.sh`**
  - Pinned `PATHCORE_SHA=b899f1ba8fc5aec6666200b9ffb02ed0a92303d7` and a pinned emsdk tag.
  - Clones into a temp folder.
  - `docker run --rm -v …:/src emscripten/emsdk:<tag> em++ -std=c++17 -O3 core/src/*.cpp <bindings> -Icore/include -sMODULARIZE -sEXPORT_ES6 -sENVIRONMENT=web,node -sALLOW_MEMORY_GROWTH -sFILESYSTEM=0 -sEXPORTED_FUNCTIONS=… -sEXPORTED_RUNTIME_METHODS=HEAPU8,HEAP32,HEAPF64 -o pathcore.mjs`
  - If the link fails on iostreams, retry without `-sFILESYSTEM=0`. Never patch the upstream sources.
  - Writes `SOURCE.txt`: repo, SHA, emsdk tag, date, byte sizes.
  - **[plan call]** `ENVIRONMENT=web,node`, not the spec's `web`, so the real module can be tested and used by `make-first-maze.ts` in Node. Record the size cost in `SOURCE.txt` and 0028.
- [ ] **Step 2: Write the bindings**, validating every argument before calling `pathcore` (sizes 3–99, in-bounds cells, algorithm 0–3), so no C++ exception is thrown. Then run `bash scripts/build-wasm.sh`. Expected: the files exist; `SOURCE.txt` shows the sizes (target ≤ 150 KB for both together).
- [ ] **Step 3: Write the failing test** `test/pathcore.test.ts`, loading `../public/wasm/pathcore.mjs` through `loadPathcore(new URL(…, import.meta.url).href)`:
  - `generate(31, 19, 7, 0.1)` gives `walls.length === 589`, with start and end not walls.
  - For each algorithm, `solve(...)`: `found === true`; the path starts at `start` and ends at `end`; every step moves one cell, onto a non-wall.
  - The path length is equal for Dijkstra, A* and BFS, and ≤ DFS's.
  - `setWall(start.x, start.y, true) === null`; `generate(2, 2, 1, 0)` throws a JS `RangeError` from `pathcore.ts`; `generate(100, 5, 1, 0)` throws `RangeError`.
- [ ] **Step 4: Run** `npm test`. Expected: FAIL (`pathcore.ts` missing).
- [ ] **Step 5:** Implement `pathcore.ts`: validate in JS and throw `RangeError`; map the algorithm ids 0–3; copy the HEAP slices.
- [ ] **Step 6: Run** `npm test`. Expected: PASS.
- [ ] **Step 7: First frames.** `make-first-maze.ts` uses the same module to write `first-maze.json` for both orientations with a fixed seed. Run it: the file exists and is ≤ 4 KB.
- [ ] **Step 8: `mazeCanvas.ts` and `PathfindingDemo.tsx` (§7.5)**
  - Draw `first-maze.json` at once (no layout shift: the canvas box has `aspect-ratio: width/height`).
  - Lazy-load `loadPathcore(sitePath('/wasm/pathcore.mjs'))` with `/* @vite-ignore */` when IntersectionObserver fires (`rootMargin: '100%'`) or a control gets focus.
  - Controls: the "Dijkstra | A* | BFS | DFS" segmented radios, "Run", "New maze" (random seed, loops 0.1).
  - Pointer drag toggles walls (`touch-action: none` on the canvas).
  - Re-solve on edit or algorithm change after a run.
  - Playback about 1.2s with `requestAnimationFrame`. A second Run cancels the running frame first (Review Focus 5). Under reduced motion, draw the final state at once.
  - Stats "Visited {n}   Path {n}   {ms} ms" (`tabular-nums`, `aria-live="polite"`), or "No path".
  - Canvas `role="img"` with an `aria-label` updated after each solve: "{Algorithm} found a path of {n} steps after visiting {m} cells".
  - Colours from computed tokens; redraw when `useTheme().mode` changes (Review Focus 4).
  - Orientation: below 480px use the portrait maze. On a change across 480px, cancel playback and generate the new size (Review Focus 3).
  - A load failure shows "The live demo couldn't load in this browser. Here's a recording instead." with the Pathfinding demo video (muted, controls, `autoPlay={!reduced}`). Catch the rejection; nothing unhandled (Review Focus 5).
  - "Open the full project" sets `location.hash = 'pathfinding-visualizer'`.
- [ ] **Step 9: Verify with Playwright**
  - At 1440×900: the network has no `pathcore.wasm` request before scrolling near `#try`, and has one after.
  - Run each algorithm: the stats appear.
  - Toggle the theme: the canvas pixels change.
  - At 390×844: cells ≥ 12px, drawing walls by touch works (`page.touchscreen`), and rotating to 844×390 regenerates with no console errors.
  - With `page.route('**/pathcore.wasm', r => r.abort())`: the fallback text and video show.
  - Reduced motion (`emulateMedia`): the result appears without playback.
  - `/test/` base build: the module loads.
- [ ] **Step 10:** Write decision 0028 (bindings, hand build, `web,node`, lazy load, measured sizes). Ask the owner, then commit: `Live pathcore demo in WebAssembly`.

### Task 7: Project sheets (PDF)

**Files:**
- Create: `web/scripts/make-project-sheets.ts`, `web/test/sheets.test.ts`, `web/public/sheets/<slug>.pdf` (×5), `decisions/0029-project-links-and-sheets.md`
- Modify: `CaseStudyDrawer.tsx` (the "Project sheet (PDF)" link to `sitePath('/sheets/' + slug + '.pdf')`), `shared/portfolio.config.ts` (a comment: re-run the script when case studies, results or media change), `decisions/README.md`

**Interfaces:**
- `interface SheetProject { slug: string; title: string; result?: string; description: string; stack: string[]; githubUrl: string; siteUrl: string; sections: { title: string; text: string }[]; owner: { name: string; email: string } }`
- `buildSheetHtml(project: SheetProject, assets: { fontCss: string; preview?: string; diagram?: string }): string` (`preview` and `diagram` are data URLs)

- [ ] **Step 1: Write the failing test** `test/sheets.test.ts` with a fixture project:
  - The HTML contains the title, the result, every section title with text, `#feedrank` in `siteUrl`, and `@page { size: A4`.
  - With `result` undefined, no element with class `result` appears.
  - With `diagram` undefined, there's no "Fig. 2".
  - Text in the fixture is HTML-escaped (`<b>` becomes `&lt;b&gt;`).
- [ ] **Step 2: Run** `npm test`. Expected: FAIL.
- [ ] **Step 3: Implement `buildSheetHtml`**
  - Light palette only.
  - Archivo inlined through `fontCss`.
  - Title block, Fig. 1 preview, sections, Fig. 2 light diagram, footer with name and email.
  - A `break-before: page` on Fig. 2 when needed (the builder detects one-page overflow by rendering and checking the PDF page count).
  - Body text ≥ 9pt.
- [ ] **Step 4: Run** `npm test`. Expected: PASS.
- [ ] **Step 5: The CLI part (`import.meta.main`)**
  - Read the config through relative `shared/` imports.
  - Build a `SheetProject` per featured repo: `siteUrl = projectLink('https://blackstorm-619.github.io', '/', slug)`.
  - Inline the preview WebP and `-light.svg` as data URLs.
  - Write temp HTML; run the local Chrome/Edge (same lookup as `make-social-images.ts`) with `--headless --print-to-pdf=… --no-pdf-header-footer`.
  - Run it. Expected: five PDFs, each ≤ 600 KB and 1–2 pages (check with the PDF page count from the file's `/Type /Page` count).
- [ ] **Step 6: Drawer link.** Add "Project sheet (PDF)". Verify in Playwright that the link returns 200 at both `/` and `/test/` bases. Open one PDF and check it visually.
- [ ] **Step 7:** Write decision 0029 (slugs, hash behaviour, sheets). Ask the owner, then commit: `Project sheets as PDFs`.

### Task 8: Favicon and social images

**Files:**
- Modify: `web/public/favicon.svg`, `web/scripts/make-social-images.ts`, `web/public/og.png`, `web/public/apple-touch-icon.png`, `decisions/0023-*.md` (dated note)

- [ ] **Step 1: Favicon.** An "A" in condensed Archivo outlines (converted to a path, so it needs no font), `#EEF2F5` on `#13233A`, 2px corner radius at 32 units.
- [ ] **Step 2: `make-social-images.ts`**
  - `og.png`: drafting paper `#EEF2F5` with `#DCE3EA` 24px grid lines.
  - The name in condensed Archivo `#13233A`, the tagline in `#4A5A6E`, and the site address in sentence-case Archivo. No uppercase letter-spaced label.
  - Touch icon: the favicon at 180×180.
  - Run it. Expected: both PNGs regenerated (1200×630 and 180×180).
- [ ] **Step 3: Verify.** Open both images. `index.html` description tags are unchanged. `theme-color` matches the mode.
- [ ] **Step 4:** Add the 0023 note. Ask the owner, then commit: `Favicon and social images in the drafting palette`.

### Task 9: Final verification, docs and merge

**Files:**
- Modify: `../CLAUDE.md` (commands: `npm test`, `check:contrast`, `build-wasm.sh`, `make-project-sheets.ts`; design notes), `task.md` (a Phase 8 section), `web/README.md`

- [ ] **Step 1: Full checks in `web/`.** `npm test`, `npm run lint`, `npm run check:contrast`, `npm run build`, `npm run build:pages`, and `VITE_BASE=/test/ npm run build:pages`: all pass. In `api/`, `npm test` and `npm run typecheck` pass (unaffected).
- [ ] **Step 2: Playwright sweep (§11)** at 1440×900 and 390×844, light and dark:
  - the first screen shows the projects
  - no flash on reload
  - `#feedrank` opens its drawer
  - the demo lazy-loads and runs
  - reduced motion is respected
  - no text under 13px above the fold
  - a keyboard tab through the nav, theme, rows, drawer and demo controls with visible focus
- [ ] **Step 3: Lighthouse** on `vite preview` of the pages build (mobile): Performance ≥ 90, Accessibility 100. Fix anything below before continuing.
- [ ] **Step 4: Docs.** Update CLAUDE.md, `task.md` and `web/README.md`.
- [ ] **Step 5: Ship.** Ask the owner, then commit the docs. Ask to merge `drafting-redesign` into `main` and push, which deploys the site. After the deploy, check the live site: the theme, `#feedrank`, the demo, and one PDF.
