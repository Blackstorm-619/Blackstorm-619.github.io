// Renders one printable A4 sheet per featured project (public/sheets/<slug>.pdf) with a locally installed Chrome or
// Edge in headless mode. Run by hand whenever case-study text, results or media change; the PDFs are committed, so
// neither the build nor CI runs this (decision 0029).
//
//   node scripts/make-project-sheets.ts            (in web/)
//   CHROME=/path/to/chrome node scripts/make-project-sheets.ts
//
// No dependencies: Node built-ins, the self-hosted Archivo file in node_modules, and the browser. Light palette only
// (spec 9.2). Page colour is plain white, not the site's paper tint, so printing doesn't flood the page with ink.

import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { projectLink } from '../src/lib/projectLinks.ts'

export interface SheetProject {
  slug: string
  title: string
  result?: string
  description: string
  stack: string[]
  githubUrl: string
  siteUrl: string
  sections: { title: string; text: string }[]
  owner: { name: string; email: string }
}

/** `preview` and `diagram` are data URLs; `fontCss` holds the @font-face rule. */
export interface SheetAssets {
  fontCss: string
  preview?: string
  diagram?: string
}

export function escapeHtml(text: string) {
  return text.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c)
}

/** Number of pages in a PDF: counts `/Type /Page` objects, not `/Type /Pages`. */
export function countPdfPages(pdf: Uint8Array): number {
  return (Buffer.from(pdf).toString('latin1').match(/\/Type\s*\/Page(?![A-Za-z])/g) ?? []).length
}

// Light tokens from the site (spec 5.1).
const INK = '#13233A'
const INK_MUTED = '#4A5A6E'
const RULE = '#C5CFDA'
const SURFACE = '#E3E9EF'
const PENCIL = '#B3261E'

export function buildSheetHtml(
  project: SheetProject,
  assets: SheetAssets,
  options: { diagramOnPage2?: boolean } = {},
): string {
  const e = escapeHtml
  const { owner } = project
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>${e(project.title)}</title>
<style>
  ${assets.fontCss}
  @page { size: A4; margin: 14mm 16mm; }
  * { box-sizing: border-box; }
  html { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  body { margin: 0; background: #fff; color: ${INK}; font: 400 9.5pt/1.5 'Archivo', system-ui, sans-serif; }
  h1 { margin: 0; font-size: 26pt; line-height: 1.1; font-weight: 700; font-stretch: 75%; }
  h2 { margin: 14pt 0 3pt; font-size: 12pt; line-height: 1.2; font-weight: 700; font-stretch: 75%; }
  p { margin: 0; }
  .result { margin-top: 6pt; font-size: 12pt; font-weight: 600; color: ${PENCIL}; }
  .description { margin-top: 8pt; font-size: 10.5pt; }
  .stack { margin-top: 4pt; color: ${INK_MUTED}; }
  .links { margin-top: 8pt; padding-top: 6pt; border-top: 1px solid ${RULE}; color: ${INK_MUTED}; overflow-wrap: anywhere; }
  figure { margin: 14pt 0 0; break-inside: avoid; }
  .mat { padding: 8pt; background: ${SURFACE}; border: 1px solid ${RULE}; }
  .mat img { display: block; width: 100%; max-height: 80mm; object-fit: contain; }
  figcaption { margin-top: 4pt; color: ${INK_MUTED}; }
  .section { break-inside: avoid; }
  .fig2 .mat img { max-height: 230mm; }
  .fig2 { ${options.diagramOnPage2 ? 'break-before: page;' : ''} }
  footer { margin-top: 16pt; padding-top: 6pt; border-top: 1px solid ${RULE}; color: ${INK_MUTED}; }
</style></head><body>
  <header>
    <h1>${e(project.title)}</h1>
    ${project.result ? `<p class="result">${e(project.result)}</p>` : ''}
    ${project.description ? `<p class="description">${e(project.description)}</p>` : ''}
    ${project.stack.length ? `<p class="stack">${e(project.stack.join(', '))}</p>` : ''}
    <p class="links">${e(project.githubUrl)}<br>${e(project.siteUrl)}</p>
  </header>
  ${assets.preview ? `<figure><div class="mat"><img src="${assets.preview}" alt=""></div><figcaption>Fig. 1</figcaption></figure>` : ''}
  ${project.sections
    .map((s) => `<section class="section"><h2>${e(s.title)}</h2><p>${e(s.text)}</p></section>`)
    .join('\n  ')}
  ${assets.diagram ? `<figure class="fig2"><div class="mat"><img src="${assets.diagram}" alt=""></div><figcaption>Fig. 2</figcaption></figure>` : ''}
  <footer>${e(owner.name)}, ${e(owner.email)}</footer>
</body></html>`
}

/**
 * Adds a script that re-encodes WebP images to JPEG in the page before printing: Chrome stores WebP pixels raw in
 * a PDF (hundreds of KB), but keeps JPEG as-is. Only the in-memory page changes; the committed WebP files don't.
 */
export function withJpegImages(html: string, quality = 0.82): string {
  const script = `<script>
  addEventListener('load', async () => {
    for (const img of document.querySelectorAll('img[src^="data:image/webp"]')) {
      await img.decode()
      const canvas = document.createElement('canvas')
      canvas.width = img.naturalWidth
      canvas.height = img.naturalHeight
      const ctx = canvas.getContext('2d')
      ctx.fillStyle = '#fff'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      ctx.drawImage(img, 0, 0)
      img.src = canvas.toDataURL('image/jpeg', ${quality})
      await img.decode()
    }
  })
</script>`
  return html.replace('</body>', `${script}</body>`)
}

// ---- CLI ----

const SITE_ORIGIN = 'https://blackstorm-619.github.io'
const SECTIONS = [
  ['hook', 'Overview'],
  ['hardPart', 'The hard part'],
  ['architecture', 'Architecture'],
  ['tradeOff', 'Trade-off'],
  ['outcome', 'Outcome'],
] as const

function dataUrl(file: string, mime: string) {
  return `data:${mime};base64,${readFileSync(file).toString('base64')}`
}

function findBrowser() {
  const candidates = [
    process.env.CHROME,
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
  ]
  return candidates.find((path) => path && existsSync(path))
}

async function main() {
  const browser = findBrowser()
  if (!browser) {
    console.error('No Chrome or Edge found. Set CHROME to the browser executable.')
    process.exit(1)
  }
  const { default: config } = await import('../../shared/portfolio.config.ts')
  const webDir = fileURLToPath(new URL('..', import.meta.url))
  const publicDir = join(webDir, 'public')
  const outDir = join(publicDir, 'sheets')
  const repos: { name: string; description: string; language: string | null; url: string }[] = JSON.parse(
    readFileSync(join(webDir, 'src/data/repos.json'), 'utf8'),
  )
  const email = config.contact.find((c) => c.label === 'Email')?.url.replace(/^mailto:/, '')
  if (!email) throw new Error('No Email entry in config.contact')

  const fontFile = join(webDir, 'node_modules/@fontsource-variable/archivo/files/archivo-latin-wdth-normal.woff2')
  const fontCss = `@font-face { font-family: 'Archivo'; font-weight: 100 900; font-stretch: 62% 125%; src: url('${dataUrl(fontFile, 'font/woff2')}') format('woff2'); }`

  mkdirSync(outDir, { recursive: true })
  const work = mkdtempSync(join(tmpdir(), 'project-sheets-'))
  try {
    for (const entry of config.featuredRepos) {
      const repo = repos.find((r) => r.name.toLowerCase() === entry.name.toLowerCase())
      const study = entry.caseStudy
      const project: SheetProject = {
        slug: entry.slug,
        title: entry.title ?? entry.name.replace(/[_-]+/g, ' ').trim(),
        result: entry.result,
        description: entry.description ?? repo?.description ?? '',
        stack: study?.stack ?? (repo?.language ? [repo.language] : []),
        githubUrl: repo?.url ?? `https://github.com/${config.githubUser}/${entry.name}`,
        siteUrl: projectLink(SITE_ORIGIN, '/', entry.slug),
        sections: SECTIONS.flatMap(([key, title]) => {
          const text = study?.[key]
          return text ? [{ title, text }] : []
        }),
        owner: { name: config.name, email },
      }
      const assets: SheetAssets = { fontCss }
      if (study?.preview) assets.preview = dataUrl(join(publicDir, study.preview.src), 'image/webp')
      if (study?.diagram) assets.diagram = dataUrl(join(publicDir, `${study.diagram.src}-light.svg`), 'image/svg+xml')

      const outFile = join(outDir, `${entry.slug}.pdf`)
      let pages = render(browser, work, withJpegImages(buildSheetHtml(project, assets)), outFile)
      if (pages > 1 && assets.diagram) pages = render(browser, work, withJpegImages(buildSheetHtml(project, assets, { diagramOnPage2: true })), outFile)
      const kb = Math.round(statSync(outFile).size / 1024)
      console.log(`wrote ${outFile} (${kb} KB, ${pages} page${pages === 1 ? '' : 's'})${pages > 2 || kb > 600 ? '  <-- CHECK' : ''}`)
    }
  } finally {
    rmSync(work, { recursive: true, force: true })
  }
}

function render(browser: string, work: string, html: string, outFile: string) {
  const page = join(work, 'sheet.html')
  writeFileSync(page, html)
  execFileSync(
    browser,
    [
      '--headless=new',
      '--disable-gpu',
      '--allow-file-access-from-files',
      `--user-data-dir=${join(work, 'profile')}`,
      '--virtual-time-budget=3000', // lets the font and images load before printing
      '--no-pdf-header-footer',
      `--print-to-pdf=${outFile}`,
      pathToFileURL(page).href,
    ],
    { stdio: 'ignore' },
  )
  return countPdfPages(readFileSync(outFile))
}

if (import.meta.main) await main()
