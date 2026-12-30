// When the interactive intro shows (decisions/0019). Kept out of Intro.tsx so that file exports
// only components (React fast refresh).
import { prefersReducedMotion } from './motion.ts'

/**
 * Show the intro? Only when the address has `?intro=1` (the footer's "Play the intro" link) and
 * motion isn't reduced. The defaults are read at call time, so this module is safe to import in tests.
 */
export function shouldShowIntro(
  search: string = typeof location === 'undefined' ? '' : location.search,
  reduced: boolean = prefersReducedMotion(),
): boolean {
  if (reduced) return false
  return new URLSearchParams(search).get('intro') === '1'
}
