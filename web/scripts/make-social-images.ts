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

// Archivo Variable (width axis) embedded as a data URL, so the screenshot needs no file access to the font.
const archivo = readFileSync(
  join(webDir, 'node_modules/@fontsource-variable/archivo/files/archivo-latin-wdth-normal.woff2'),
).toString('base64')

const fontFaces = `
  @font-face { font-family: 'Archivo'; font-weight: 100 900; font-stretch: 62% 125%;
    src: url('data:font/woff2;base64,${archivo}') format('woff2'); }
`

function escapeHtml(text: string) {
  return text.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] ?? c)
}

// Light-mode palette from the site's tokens in src/index.css: drafting paper with a 24px grid.
const ogHtml = `<!doctype html><html><head><meta charset="utf-8"><style>
  ${fontFaces}
  html, body { margin: 0; width: 1200px; height: 630px; overflow: hidden; }
  body {
    box-sizing: border-box;
    display: flex; flex-direction: column; justify-content: center;
    padding: 0 96px;
    background-color: #EEF2F5;
    background-image:
      linear-gradient(#DCE3EA 1px, transparent 1px),
      linear-gradient(90deg, #DCE3EA 1px, transparent 1px);
    background-size: 24px 24px;
    color: #13233A;
    font-family: 'Archivo', sans-serif;
    -webkit-font-smoothing: antialiased;
  }
  h1 { margin: 0 0 28px; font-size: 128px; line-height: 1; font-weight: 750; font-stretch: 75%; letter-spacing: -0.01em; }
  p { margin: 0; max-width: 960px; font-size: 32px; line-height: 1.5; font-weight: 400; color: #4A5A6E; }
  .host { margin-top: 44px; font-size: 26px; font-weight: 500; color: #13233A; }
</style></head><body>
  <h1>${escapeHtml(config.name)}</h1>
  <p>${escapeHtml(config.tagline)}</p>
  <div class="host">${escapeHtml(SITE_HOST)}</div>
</body></html>`

// The favicon fills the whole icon: iOS rounds the corners itself, so the SVG's own rounded corners would show as
// dark wedges. The page background takes the favicon's first fill colour, so those corners match.
const favicon = readFileSync(join(publicDir, 'favicon.svg'), 'utf8')
const faviconFill = /fill="(#[0-9a-fA-F]{3,8})"/.exec(favicon)?.[1] ?? '#13233A'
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
