# 0023: Link previews, touch icon and a self-contained 404 page

- Date: 2026-12-25
- Status: Accepted

## Context
Before launch, a shared link to the site showed no preview card, iOS had no home-screen icon, and a mistyped URL landed on GitHub's default 404 page. The site is the root user site `https://blackstorm-619.github.io/`, built by `npm run build:pages` (0015).

## Decision
- **Open Graph and Twitter tags** in `web/index.html`: `og:type`, `og:url`, `og:site_name`, `og:title`, `og:description`, `og:image` with width, height and alt, and `twitter:card` = `summary_large_image` with title, description, image and alt.
- **Absolute URLs** for `og:url` and the images (`https://blackstorm-619.github.io/og.png`): crawlers don't resolve relative URLs, and they only ever fetch the live site. These are written by hand, not built from `BASE_URL`, so a `/test/` build still points previews at production.
- **Static values, kept by hand:** the description, title and alt text are repeated in the tags rather than injected from `shared/portfolio.config.ts` by a Vite plugin. It's 4 short strings that rarely change; a plugin would be more machinery than the problem. When the name, title or tagline changes in the config, update these tags and rerun the image script.
- **Generated images:** `web/scripts/make-social-images.ts` renders `public/og.png` (1200×630: the site address as a mono label, the name, the tagline; site colours and the self-hosted fonts) and `public/apple-touch-icon.png` (180×180, the favicon filling the square because iOS rounds the corners itself) with a local Chrome or Edge in headless mode. No dependencies: Node built-ins, the font files already in `node_modules`, and the browser. It is run by hand; the PNGs are committed, so neither the build nor CI needs a browser.
- **Icons in the head** use `%BASE_URL%`, so subpath builds rewrite them.
- **`public/404.html`:** GitHub Pages serves it for any unknown path at any depth (`/projects/typo` too), so it is fully self-contained: inline CSS, system fonts, no images or scripts, `noindex`, and an absolute `href="/"` link home. Relative links would resolve against the mistyped folder.

## Alternatives rejected
- **A Vite plugin that injects the meta tags from the config:** keeps them in sync automatically, but adds build code for 4 rarely changing strings.
- **Satori, Puppeteer or Playwright to make the image:** heavy dev dependencies for a file that changes almost never. The installed browser does the same job.
- **A 404 page that loads the site's CSS and fonts:** hashed asset names change every build, and relative paths break at nested URLs.
- **An SPA-style 404 that redirects into the app:** the site is a single page with anchors, so there's nothing to route to.

## Consequences
- Social platforms cache previews: after changing `og.png`, a platform may show the old card until its cache expires (most have a "re-scrape" tool).
- If the site ever moves to a project repo or a custom domain, update the absolute URLs in `index.html`, the `SITE_HOST` label in the script, and the `/` home link in `404.html`.
- The touch icon follows the favicon: a dark `#050507` "A" on a cyan `#22d3ee` rounded square, replacing the original indigo (`#4f46e5`) one. A solid cyan fill reads at 16px on both light and dark tab bars, where a thin cyan border on a dark square would blur. Changing it means editing `public/favicon.svg` and rerunning the script.

## Note, 2026-12-30: drafting palette
The drafting redesign moved the images to the new look; the decision above is unchanged. `og.png` is now `#EEF2F5` paper with a `#DCE3EA` 24px grid, the name in condensed Archivo (`#13233A`), the tagline in `#4A5A6E` and the site address in sentence-case Archivo, with no label. Archivo Variable is embedded in the page as a data URL. The favicon is a `#EEF2F5` "A" on a `#13233A` square with 2px corners, drawn as an SVG path (no font needed); the touch icon is still the favicon filling 180×180. The earlier cyan colours in the Consequences section are superseded.
