// Motion building blocks (decisions/0018, 0027). The magnetic and glow pointer effects are gone.

export const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)'

/** Same curves and durations as the --ease-* and --dur-* tokens in index.css, for element.animate(). */
export const easing = {
  out: 'cubic-bezier(0.2, 0.7, 0.2, 1)',
  inOut: 'cubic-bezier(0.65, 0, 0.35, 1)',
} as const
export const duration = { fast: 140, base: 180, slow: 240 } as const

export function prefersReducedMotion(): boolean {
  return typeof matchMedia === 'function' && matchMedia(REDUCED_MOTION_QUERY).matches
}
