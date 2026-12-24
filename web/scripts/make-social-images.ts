// Renders the social preview (public/og.png, 1200×630) and the iOS home-screen icon (public/apple-touch-icon.png,
// 180×180) with a locally installed Chrome or Edge in headless mode. Run by hand when the name, tagline or favicon
// changes; the PNGs are committed, so neither the build nor CI runs this (decision 0023).
//
//   node scripts/make-social-images.ts            (in web/)
//   CHROME=/path/to/chrome node scripts/make-social-images.ts
//
// No dependencies: Node built-ins, the self-hosted font files in node_modules, and the browser.

import { execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import config from '../../shared/portfolio.config.ts'

const SITE_HOST = 'blackstorm-619.github.io'

const webDir = fileURLToPath(new URL('..', import.meta.url))
const publicDir = join(webDir, 'public')

const BROWSERS = [
  process.env.CHROME,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
]
const browser = BROWSERS.find((path) => path && existsSync(path))
if (!browser) {
  console.error('No Chrome or Edge found. Set CHROME to the browser executable.')
  process.exit(1)
}

function fontUrl(pkg: string, file: string) {
  return pathToFileURL(join(webDir, 'node_modules/@fontsource-variable', pkg, 'files', file)).href
}

const fontFaces = `
  @font-face { font-family: 'Space Grotesk'; font-weight: 300 700; src: url('${fontUrl('space-grotesk', 'space-grotesk-latin-wght-normal.woff2')}') format('woff2'); }
  @font-face { font-family: 'Inter'; font-weight: 100 900; src: url('${fontUrl('inter', 'inter-latin-wght-normal.woff2')}') format('woff2'); }
  @font-face { font-family: 'JetBrains Mono'; font-weight: 100 800; src: url('${fontUrl('jetbrains-mono', 'jetbrains-mono-latin-wght-normal.woff2')}') format('woff2'); }
`

function escapeHtml(text: string) {
  return text.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] ?? c)
}

// Same palette as the site's tokens in src/index.css.
const ogHtml = `<!doctype html><html><head><meta charset="utf-8"><style>
  ${fontFaces}
  html, body { margin: 0; width: 1200px; height: 630px; overflow: hidden; }
  body {
    box-sizing: border-box;
    display: flex; flex-direction: column; justify-content: center;
    padding: 0 96px;
    background:
      radial-gradient(640px 420px at 88% 8%, rgba(34, 211, 238, 0.14), transparent 70%),
      radial-gradient(520px 380px at 6% 100%, rgba(34, 211, 238, 0.06), transparent 70%),
      #050507;
    color: #f4f4f5;
    -webkit-font-smoothing: antialiased;
  }
  .label { display: flex; align-items: center; gap: 18px; font: 500 22px/1 'JetBrains Mono', monospace;
    letter-spacing: 0.1em; text-transform: uppercase; color: #22d3ee; }
  .label::before { content: ''; width: 56px; height: 3px; border-radius: 3px; background: #22d3ee; }
  h1 { margin: 36px 0 28px; font: 700 104px/1.02 'Space Grotesk', sans-serif; letter-spacing: -0.03em; }
  p { margin: 0; max-width: 960px; font: 400 32px/1.5 'Inter', sans-serif; color: #9ca3af; }
</style></head><body>
  <div class="label">${escapeHtml(SITE_HOST)}</div>
  <h1>${escapeHtml(config.name)}</h1>
  <p>${escapeHtml(config.tagline)}</p>
</body></html>`

// The favicon fills the whole icon: iOS rounds the corners itself, so the SVG's own rounded corners would show as
// dark wedges. The page background takes the favicon's first fill colour, so those corners match.
const favicon = readFileSync(join(publicDir, 'favicon.svg'), 'utf8')
const faviconFill = /fill="(#[0-9a-fA-F]{3,8})"/.exec(favicon)?.[1] ?? '#050507'
const iconHtml = `<!doctype html><html><head><meta charset="utf-8"><style>
  html, body { margin: 0; width: 180px; height: 180px; overflow: hidden; background: ${faviconFill}; }
  img { display: block; width: 180px; height: 180px; }
</style></head><body><img src="${pathToFileURL(join(publicDir, 'favicon.svg')).href}" alt=""></body></html>`

const work = mkdtempSync(join(tmpdir(), 'social-images-'))
try {
  render(ogHtml, 1200, 630, join(publicDir, 'og.png'))
  render(iconHtml, 180, 180, join(publicDir, 'apple-touch-icon.png'))
} finally {
  rmSync(work, { recursive: true, force: true })
}

function render(html: string, width: number, height: number, outFile: string) {
  const page = join(work, `page-${width}x${height}.html`)
  writeFileSync(page, html)
  execFileSync(
    browser!,
    [
      '--headless=new',
      '--disable-gpu',
      '--hide-scrollbars',
      '--force-device-scale-factor=1',
      '--allow-file-access-from-files',
      `--user-data-dir=${join(work, 'profile')}`,
      `--window-size=${width},${height}`,
      '--virtual-time-budget=3000', // lets the fonts load before the screenshot
      `--screenshot=${outFile}`,
      pathToFileURL(page).href,
    ],
    { stdio: 'ignore' },
  )
  console.log(`wrote ${outFile}`)
}
