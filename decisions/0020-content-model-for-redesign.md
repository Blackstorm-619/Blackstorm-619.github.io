# 0020: Content model for the redesign: experience, case studies, interests

- Date: 2026-12-24
- Status: Accepted. Extends 0003 (featured repos stay in the config). Superseded in part by 0022 (interests may have media) 0024 (case-study text from the READMEs; Chatbots removed) and 0026 (empty sections hidden, no "Coming soon").

## Context
The redesign adds sections the config can't describe yet: work experience, a highlights strip, case studies for projects, and interests. CLAUDE.md requires site content to live in `shared/portfolio.config.ts`, typed in `shared/types.ts`, and components to get it through `web/src/lib/api.ts`. The user's rule is no invented content: only what's in the repo or the resume, or what the user wrote.

## Decision
New fields in `PortfolioConfig` (all optional, so the api's use of the config is unaffected):
- **`experience`:** list of `{ role, org, start, end, highlights[] }`. Filled with the two resume roles: UG Research Assistant (ML), Chemistry Department, IIT Hyderabad, Aug 2025 to Dec 2025; Marketing Lead, Tayog, Jun 2025 to Dec 2025. Bullets copied from the resume.
- **`highlights`:** a short list for the strip below the timeline: MotiveVerse AI Hackathon 2nd place, 300+ DSA problems solved, and the positions of responsibility. Text from the resume.
- **`caseStudies`:** looked up by repo `name`, for FeedRank, Pathfinding Visualizer, LLM From Scratch and E-Commerce. Fields:
  - `hook`, `hardPart`, `architecture`, `tradeOff`, `outcome`: text, each optional. Filled only from the resume bullets, including their metrics ("O(n log k)", "10×"). A missing field shows a visible **"Coming soon"** placeholder in the drawer.
  - `stack`: tags for the row and the preview card.
  - `preview`: optional `{ src, alt }`, a root-relative path to a screenshot or GIF in `web/public/`, prefixed with `BASE_URL` like `resumeUrl`. Without one, the row shows a generated text preview (stack tags, a terminal-style metric card).
  - `diagram`: optional `{ src, alt }`, an SVG in `web/public/diagrams/`. Without one, the drawer shows an empty, labelled diagram slot.
- **Repos without a case study** (Motiverse, Chatbots) stay as simple rows that link to GitHub.
- **`interests`:** five groups (Music, Movies, Anime, Games, Sports personalities) of `{ title, note? }`, filled with the user's exact lists. `note` is an optional one-line comment for later. Text only, no posters or other copyrighted images.
- **`skills`:** add C and SQL (Languages), Pandas and NumPy (ML), Crow and SFML (Backend & tools), from the resume.

**Diagrams:** the user writes Mermaid sources as `web/diagrams/<name>.mmd` (committed) and renders them once to `web/public/diagrams/<name>.svg` with the Mermaid CLI (`npx @mermaid-js/mermaid-cli -i … -o …`). The site embeds the SVG as an image; Mermaid itself is never loaded in the browser.

## Alternatives rejected
- **Content inside components:** breaks the CLAUDE.md convention and makes edits harder.
- **A separate JSON or Markdown content folder:** another format and loader for little gain over the typed config.
- **Hiding unwritten case-study sections:** the user chose visible "Coming soon" placeholders.
- **Rendering Mermaid in the browser:** 600 KB+ of JavaScript for static pictures.

## Consequences
- The config file grows. It stays the single place to edit content.
- Rendering a diagram is a manual step (`npx`), documented in the config's comments.
- Resume metrics appear on the site as the user's own claims. If the resume changes, the config must be updated by hand.

## Implementation note (2026-12-24, milestone 2)
- Case studies are stored on their `featuredRepos` entry (`caseStudy`, plus an optional display `title`) instead of in a separate `caseStudies` map keyed by repo name. The content and fields are as decided above; nesting just means a misspelt repo name can't silently drop a case study.
- Components read the new content through `getExperience()`, `getHighlights()`, `getInterests()` and `getProjectInfo(repoName)` in `web/src/lib/api.ts`. `getProjectInfo` matches names case-insensitively and adds the base path to `preview` and `diagram`.
- `getProfile()` no longer returns the new fields, so the hero and about sections get only what they show.

## Update (2026-12-24): non-job experience entries
`ExperienceEntry.org`, `start` and `end` are now optional, and a `label` field was added (a short tag such as "Drop year"), so entries that aren't jobs need no invented organisation or dates. First use: "JEE Main & Advanced 2024" (label "Drop year"), with only the figures the owner gave: JEE Main 99.6 percentile (5.7k rank), JEE Advanced 8.1k rank.

## Update (2026-12-24): JEE dates and shorter bullets
- The JEE entry now has dates (2022–2024), given by the owner; the note above said it had none.
- Experience bullets were shortened for the one-entry-at-a-time stage, rewording only what was already there (no new facts).

## Update (2026-12-24, user request): Experience as five slides
- `experience` is now the single list of Experience slides, in order: UG Research Assistant, Marketing Lead, Positions of Responsibility, Achievements, JEE Main & Advanced 2024. The separate `highlights` list and the `Highlight` type are removed; positions and achievements became slides with the same wording. The api never read either field.
- New `shortTitle` (timeline label on narrow screens). A bullet can be `{ text, url }`, so the MotiveVerse and LeetCode links are kept.
- `getHighlights()` is removed from `web/src/lib/api.ts`.

## Update (2026-12-24, user request): every project has a drawer
- All six featured projects open the case-study drawer, not only the four with a `caseStudy`. Without one, every section shows "Coming soon" (no text is written for Motiverse or Chatbots), the tags fall back to the repo's language, and the diagram slot stays reserved. `FeaturedRepo.caseStudy` is unchanged and still optional; only its doc comment changed.
- Every project row has its own "GitHub ↗" link (new tab), which sits above the row's click area and does not open the drawer; the drawer keeps its "Code on GitHub" button.
- `caseStudy.preview` (screenshot or GIF) also fills a media slot in the drawer (`<img>`, base path added, required `alt`, `loading="lazy"`). With no preview set, the drawer shows no media box at all; the hover preview still draws its text-style card.

## Update (2026-12-24, milestone 8): interest groups carry a layout and media
- `InterestGroup` is now a union picked by `layout`: `music` (items: `title`, `note?`, `spotifyUrl?`, `cover?`), `posters` (`title`, `note?`, `poster?`) and `figurines` (`title`, `nickname?`, `number?`, `sport?`, `note?`, `avatar?`). Media paths are site-root paths; `getInterests()` adds the base path. See 0022.
- The Interests content is the owner's exact lists. Anime titles are now written without the abbreviations ("Attack on Titan", "Dragon Ball Z"), and "AB de Villiers" without "(ABD)", as given. The figurine nicknames and numbers (King Kohli #18, CR7 #7, Black Mamba #24, Mr. 360 #17) come from the owner.
- The earlier tab-and-card design (never committed) was replaced before review.
- Update (2026-12-24): `FigurineItem` no longer has `sport` (the jersey icons were removed) and gained an optional `jersey` kit; see 0022's updates for the current shape.
