// Motion building blocks (decisions/0018). Effects animate only transform, opacity and clip-path,
// respect prefers-reduced-motion, and run only for a fine pointer that can hover (mouse, trackpad).

export const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)'
const FINE_HOVER_QUERY = '(hover: hover) and (pointer: fine)'

/** Same curves and durations as the --ease-* and --dur-* tokens in index.css, for element.animate(). */
export const easing = {
  out: 'cubic-bezier(0.16, 1, 0.3, 1)',
  inOut: 'cubic-bezier(0.65, 0, 0.35, 1)',
} as const
export const duration = { fast: 160, base: 320, slow: 640 } as const

export function prefersReducedMotion(): boolean {
  return typeof matchMedia === 'function' && matchMedia(REDUCED_MOTION_QUERY).matches
}

/** Elements that drift toward the pointer: every enabled .button, plus anything marked data-magnetic. */
const MAGNETIC_SELECTOR = '.button:not(:disabled), [data-magnetic]'
/** Elements with a cursor-tracked radial glow (styles in index.css). */
const GLOW_SELECTOR = '.glow-card'

const MAGNET_STRENGTH = 0.25 // share of the pointer's distance from the centre
const MAGNET_MAX_PX = 8

const clamp = (value: number, limit: number) => Math.max(-limit, Math.min(limit, value))

/**
 * One delegated pointer listener for the magnetic buttons and the card glow. Work is done at most
 * once per animation frame: one layout read and one style write per affected element.
 * Elements only get CSS variables (--mx/--my feed a transform; --glow-x/--glow-y move a gradient).
 * Returns a cleanup function.
 */
export function installPointerEffects(): () => void {
  if (typeof matchMedia !== 'function') return () => {}
  const reduced = matchMedia(REDUCED_MOTION_QUERY)
  const fineHover = matchMedia(FINE_HOVER_QUERY)

  let frame = 0
  let lastEvent: PointerEvent | null = null
  let magnet: HTMLElement | null = null
  // The offset currently applied to `magnet`, so its rect can be measured without it.
  let applied = { x: 0, y: 0 }

  const releaseMagnet = () => {
    if (!magnet) return
    magnet.style.removeProperty('--mx')
    magnet.style.removeProperty('--my')
    magnet = null
    applied = { x: 0, y: 0 }
  }

  const update = () => {
    frame = 0
    const event = lastEvent
    if (!event || !fineHover.matches) return releaseMagnet()
    const target = event.target instanceof Element ? event.target : null

    // Magnetic pull (skipped with reduced motion; the hover styles still work).
    const nextMagnet = reduced.matches ? null : (target?.closest<HTMLElement>(MAGNETIC_SELECTOR) ?? null)
    if (nextMagnet !== magnet) releaseMagnet()
    if (nextMagnet) {
      const rect = nextMagnet.getBoundingClientRect()
      const centreX = rect.left - applied.x + rect.width / 2
      const centreY = rect.top - applied.y + rect.height / 2
      applied = {
        x: clamp((event.clientX - centreX) * MAGNET_STRENGTH, MAGNET_MAX_PX),
        y: clamp((event.clientY - centreY) * MAGNET_STRENGTH, MAGNET_MAX_PX),
      }
      magnet = nextMagnet
      magnet.style.setProperty('--mx', `${applied.x.toFixed(2)}px`)
      magnet.style.setProperty('--my', `${applied.y.toFixed(2)}px`)
    }

    // Card glow: only moves a gradient inside the card, so it's fine with reduced motion.
    const card = target?.closest<HTMLElement>(GLOW_SELECTOR)
    if (card) {
      const rect = card.getBoundingClientRect()
      card.style.setProperty('--glow-x', `${Math.round(event.clientX - rect.left)}px`)
      card.style.setProperty('--glow-y', `${Math.round(event.clientY - rect.top)}px`)
    }
  }

  const onMove = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse') return
    lastEvent = event
    if (!frame) frame = requestAnimationFrame(update)
  }
  const onLeave = () => {
    lastEvent = null
    releaseMagnet()
  }

  document.addEventListener('pointermove', onMove, { passive: true })
  document.documentElement.addEventListener('pointerleave', onLeave)
  window.addEventListener('blur', onLeave)
  return () => {
    cancelAnimationFrame(frame)
    document.removeEventListener('pointermove', onMove)
    document.documentElement.removeEventListener('pointerleave', onLeave)
    window.removeEventListener('blur', onLeave)
    onLeave()
  }
}
