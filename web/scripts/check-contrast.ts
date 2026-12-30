// Checks the WCAG contrast of every text pair in both palettes in src/index.css (decision 0027).
// Run by hand or in CI: `npm run check:contrast`. Exits 1 if any pair is below 4.5:1.
import { readFileSync } from 'node:fs'

type Tokens = Record<string, string>

function luminance(hex: string): number {
  const n = parseInt(hex.replace('#', ''), 16)
  const channel = (v: number) => {
    const s = v / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255)
}

export function contrastRatio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

function readBlock(css: string, selector: RegExp): Tokens {
  const match = selector.exec(css)
  if (!match) return {}
  const body = css.slice(match.index + match[0].length, css.indexOf('}', match.index + match[0].length))
  const tokens: Tokens = {}
  for (const m of body.replaceAll(/\/\*[\s\S]*?\*\//g, '').matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) {
    tokens[m[1]] = m[2].trim()
  }
  return tokens
}

/** Reads the `:root` (light) and `:root[data-theme='dark']` custom properties. */
export function parseThemeTokens(css: string): { light: Tokens; dark: Tokens } {
  return {
    light: readBlock(css, /:root\s*\{/),
    dark: readBlock(css, /:root\[data-theme=['"]dark['"]\]\s*\{/),
  }
}

if (import.meta.main) {
  const css = readFileSync(new URL('../src/index.css', import.meta.url), 'utf8')
  const themes = parseThemeTokens(css)
  const pairs: [string, string][] = [
    ...['ink', 'ink-muted', 'pencil'].flatMap((fg): [string, string][] => [
      [fg, 'paper'],
      [fg, 'surface'],
    ]),
    ['on-pencil', 'pencil'],
  ]
  let failed = false
  for (const mode of ['light', 'dark'] as const) {
    for (const [fg, bg] of pairs) {
      const a = themes[mode][`--${fg}`]
      const b = themes[mode][`--${bg}`]
      const ratio = a && b ? contrastRatio(a, b) : 0
      const ok = ratio >= 4.5
      if (!ok) failed = true
      console.log(`${mode.padEnd(5)} ${fg.padEnd(10)} on ${bg.padEnd(8)} ${ratio.toFixed(2).padStart(5)}  ${ok ? 'ok' : 'FAIL'}`)
    }
  }
  process.exit(failed ? 1 : 0)
}
