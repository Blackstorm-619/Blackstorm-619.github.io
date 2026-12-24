import { useEffect, useRef, useState } from 'react'

interface Options {
  /** Stay in view after the first time it's seen. Default false: tracks leaving and re-entering. */
  once?: boolean
  /** Shrinks the viewport's bottom edge so things reveal a little after they appear. */
  rootMargin?: string
}

export interface InViewState {
  /** In the viewport now (or, with `once`, seen at least once). */
  inView: boolean
  /** Has been in the viewport at least once. */
  seen: boolean
  /** When out of view: it left past the top edge (scrolled up off screen), not the bottom. */
  above: boolean
}

const hasObserver = typeof IntersectionObserver !== 'undefined'

/**
 * Tracks whether the element is in the viewport. Threshold 0, so very tall elements still trigger.
 * Without IntersectionObserver it reports in view at once.
 */
export function useInView<T extends Element>({ once = false, rootMargin = '0px 0px -10% 0px' }: Options = {}) {
  const ref = useRef<T>(null)
  const [state, setState] = useState<InViewState>({ inView: !hasObserver, seen: !hasObserver, above: false })

  useEffect(() => {
    const element = ref.current
    if (!element || !hasObserver) return
    const observer = new IntersectionObserver(
      (entries) => {
        // Records arrive oldest first; after a fast scroll there can be several for this element.
        const entry = entries[entries.length - 1]
        if (entry.isIntersecting) {
          setState({ inView: true, seen: true, above: false })
          if (once) observer.disconnect()
        } else {
          // rootBounds is the (margin-adjusted) viewport; null only in cross-origin iframes.
          const above = entry.boundingClientRect.bottom <= (entry.rootBounds?.top ?? 0)
          setState((prev) => ({ inView: false, seen: prev.seen, above }))
        }
      },
      { rootMargin, threshold: 0 },
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [once, rootMargin])

  return [ref, state] as const
}
