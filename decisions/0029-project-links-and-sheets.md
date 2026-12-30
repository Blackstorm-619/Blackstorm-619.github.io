# 0029: Project links and project sheets

- Date: 2026-12-30
- Status: Accepted

## Context
The drafting redesign (spec sections 7 and 9.2) wants each featured project to have a stable link that can be shared, and a printable summary that works without the site.

## Decision
- **Slugs.** Every featured repo in `shared/portfolio.config.ts` has a required `slug` (lowercase letters, digits, hyphens), used as the URL fragment: `/#feedrank`.
- **Hash behaviour.**
  - Opening a drawer sets `#slug` with `history.replaceState`; closing it sets `#projects`.
  - A `#slug` link opens that drawer once the repo list has loaded (the list can arrive after the page, so the link is remembered until then).
  - "Copy link" copies `origin + BASE_URL + '#' + slug` (`projectLink()` in `web/src/lib/projectLinks.ts`, pure, so Node scripts and tests share it).
- **Project sheets.** `web/scripts/make-project-sheets.ts` renders one A4 PDF per project to `web/public/sheets/<slug>.pdf` with the local headless Chrome or Edge (`--print-to-pdf`). It is run by hand, like `make-social-images.ts`; the PDFs are committed.
  - Content: title, result (pencil), description, stack, GitHub URL and the `#slug` site link as text, the preview as Fig. 1, the case-study sections that have text (0026), the light diagram as Fig. 2, and the owner's name and email.
  - Light palette only, Archivo inlined as a data URL, body text at least 9pt. The page is white, not the site's paper tint, so printing doesn't fill the page with ink.
  - Overflow: the script renders once and counts `/Type /Page` objects. If there is more than one page, it renders again with the diagram forced onto page 2 (`break-before: page`). Text is never shrunk.
  - The drawer links to it as "Project sheet (PDF)" through `sitePath()`.
- **Re-run** the script whenever case-study text, results or media change (a comment in the config says so).

## Alternatives rejected
- **Generating PDFs in CI or at build time:** needs Chrome on the runner for a rarely changing output; the PDFs are small enough to commit.
- **Shrinking text to fit one page:** unreadable in print; a second page is fine.

## Consequences
- The PDFs can go stale if someone edits the config and forgets to re-run the script.
- Chrome embeds a WebP preview as raw pixels. The script therefore re-encodes the previews as JPEG in the page, and the sheets come to 258 to 314 KB.
