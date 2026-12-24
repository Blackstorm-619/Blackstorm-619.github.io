// When the interactive intro shows (decisions/0019). Kept out of Intro.tsx so that file exports
// only components (React fast refresh).
import { prefersReducedMotion } from './motion.ts'

const SEEN_KEY = 'portfolio:intro-seen'

/**
 * Show the intro? `?intro=1` always shows it (ignores the once-per-visit flag), for testing.
 * Otherwise it's skipped with reduced motion and after it was entered once in this tab.
 */
export function shouldShowIntro(): boolean {
  if (typeof window === 'undefined') return false
  if (new URLSearchParams(window.location.search).get('intro') === '1') return true
  if (prefersReducedMotion()) return false
  try {
    return sessionStorage.getItem(SEEN_KEY) !== '1'
  } catch {
    return true // storage blocked: show it; the Enter button still works
  }
}

export function markIntroSeen(): void {
  try {
    sessionStorage.setItem(SEEN_KEY, '1')
  } catch {
    // storage blocked: the intro shows again next time, which is harmless
  }
}
