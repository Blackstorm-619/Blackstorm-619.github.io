import { test } from 'node:test'
import assert from 'node:assert/strict'
import { contrastRatio, parseThemeTokens } from '../scripts/check-contrast.ts'

test('contrastRatio matches known values', () => {
  assert.ok(Math.abs(contrastRatio('#000000', '#FFFFFF') - 21) < 0.01)
  assert.ok(Math.abs(contrastRatio('#13233A', '#EEF2F5') - 14.03) < 0.05)
})

test('parseThemeTokens reads the light and dark blocks', () => {
  const css = `
:root {
  --ink: #13233A;
  --paper: #EEF2F5;
}
:root[data-theme='dark'] {
  --ink: #E8EEF5;
  --paper: #0E1C2C;
}
`
  const { light, dark } = parseThemeTokens(css)
  assert.equal(light['--ink'], '#13233A')
  assert.equal(dark['--ink'], '#E8EEF5')
  assert.equal(dark['--paper'], '#0E1C2C')
})
