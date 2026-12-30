import assert from 'node:assert/strict'
import { test } from 'node:test'
import { buildSheetHtml, countPdfPages, withJpegImages } from '../scripts/make-project-sheets.ts'
import type { SheetProject } from '../scripts/make-project-sheets.ts'

const project: SheetProject = {
  slug: 'feedrank',
  title: 'FeedRank',
  result: 'Ranks 10k posts in 3 ms',
  description: 'A feed <b>ranker</b>',
  stack: ['C++', 'SQLite'],
  githubUrl: 'https://github.com/Blackstorm-619/feedrank',
  siteUrl: 'https://blackstorm-619.github.io/#feedrank',
  sections: [
    { title: 'Hook', text: 'Hook text with <b>markup</b> & more' },
    { title: 'The hard part', text: 'Hard part text' },
  ],
  owner: { name: 'Test Owner', email: 'owner@example.com' },
}
const assets = { fontCss: '', preview: 'data:image/webp;base64,AAAA', diagram: 'data:image/svg+xml;base64,BBBB' }

test('sheet contains the project content and A4 page rule', () => {
  const html = buildSheetHtml(project, assets)
  for (const text of ['FeedRank', 'Ranks 10k posts in 3 ms', 'Hook', 'The hard part', 'Hard part text', 'Test Owner', 'owner@example.com']) {
    assert.ok(html.includes(text), text)
  }
  assert.ok(html.includes('https://blackstorm-619.github.io/#feedrank'))
  assert.ok(html.includes('@page { size: A4'))
  assert.ok(html.includes('Fig. 1') && html.includes('Fig. 2'))
})

test('no result element without a result', () => {
  assert.ok(buildSheetHtml(project, assets).includes('class="result"'))
  assert.ok(!buildSheetHtml({ ...project, result: undefined }, assets).includes('class="result"'))
})

test('no Fig. 2 without a diagram, no Fig. 1 without a preview', () => {
  const html = buildSheetHtml(project, { ...assets, diagram: undefined, preview: undefined })
  assert.ok(!html.includes('Fig. 2'))
  assert.ok(!html.includes('Fig. 1'))
})

test('text is HTML-escaped', () => {
  const html = buildSheetHtml(project, assets)
  assert.ok(html.includes('&lt;b&gt;ranker&lt;/b&gt;'))
  assert.ok(html.includes('&lt;b&gt;markup&lt;/b&gt; &amp; more'))
  assert.ok(!html.includes('<b>'))
})

test('diagram can be forced onto page 2', () => {
  assert.ok(!buildSheetHtml(project, assets).includes('break-before: page;'))
  assert.ok(buildSheetHtml(project, assets, { diagramOnPage2: true }).includes('break-before: page;'))
})

test('countPdfPages counts Page objects, not Pages', () => {
  const pdf = Buffer.from('<< /Type /Pages /Count 2 >> << /Type /Page >> << /Type /Page /Parent 1 0 R >>')
  assert.equal(countPdfPages(pdf), 2)
})

test('withJpegImages adds the re-encoding script inside the body', () => {
  const html = withJpegImages(buildSheetHtml(project, assets))
  assert.ok(html.includes("toDataURL('image/jpeg', 0.82)"))
  assert.ok(html.indexOf('<script>') < html.indexOf('</body>'))
  assert.equal(html.match(/<\/body>/g)?.length, 1)
})
