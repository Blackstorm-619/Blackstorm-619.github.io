import { useState, type CSSProperties, type ReactNode } from 'react'
import { useInView } from '../hooks/useInView.ts'

interface Props {
  children: ReactNode
  /** Wait this many ms after coming into view, for staggering siblings. */
  delay?: number
  className?: string
  /** Hold the reveal while false, e.g. until the intro closes. Default true. */
  active?: boolean
}

/**
 * Fades and slides its children in whenever they scroll into view, and hides them again when they
 * leave (styles: [data-reveal] in index.css). The first reveal rises 24px; later ones move only
 * 10px, from the side the element left by, so scrolling back up stays smooth.
 * Hidden only once the `js` class is on <html>, and never with reduced motion.
 * Don't put position: fixed elements inside: the wrapper is transformed while hidden.
 */
export function Reveal({ children, delay = 0, className, active = true }: Props) {
  const [ref, { inView, above }] = useInView<HTMLDivElement>()
  const revealed = inView && active

  // Remember the first reveal (state updated during render: React's pattern for derived history).
  const [revealedBefore, setRevealedBefore] = useState(false)
  if (revealed && !revealedBefore) setRevealedBefore(true)

  const style = delay ? ({ '--reveal-delay': `${delay}ms` } as CSSProperties) : undefined
  return (
    <div
      ref={ref}
      className={className}
      data-reveal=""
      data-revealed={revealed ? '' : undefined}
      data-reveal-again={revealedBefore ? '' : undefined}
      data-reveal-from={revealedBefore && above ? 'above' : undefined}
      style={style}
    >
      {children}
    </div>
  )
}
