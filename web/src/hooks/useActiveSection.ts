import { useEffect, useState } from 'react'

/**
 * Which of the sections (by element id) is under a line just above the middle of the viewport.
 * One IntersectionObserver for all of them. Returns null until one is found or when the ids
 * aren't in the page. With several crossing the line, the first in `ids` order wins. At the very
 * bottom of the page the last id wins, since a short last section may never reach that line.
 */
export function useActiveSection(ids: readonly string[]): string | null {
  const [active, setActive] = useState<string | null>(null)
  const key = ids.join('|') // a stable dependency even if the caller passes a new array each render

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return
    const order = key.split('|')
    const elements = order.map((id) => document.getElementById(id)).filter((el): el is HTMLElement => el !== null)
    const crossing = new Set<string>()
    const lastId = order[order.length - 1]
    let atBottom = false
    let fromObserver: string | null = null
    let frame = 0

    const publish = () => {
      if (atBottom && lastId && elements.some((el) => el.id === lastId)) setActive(lastId)
      else if (fromObserver) setActive(fromObserver)
    }

    // Read once per frame at most, on scroll and resize.
    const checkBottom = () => {
      frame = 0
      const root = document.documentElement
      const bottom = window.scrollY + window.innerHeight >= root.scrollHeight - 2
      if (bottom === atBottom) return
      atBottom = bottom
      publish()
    }
    const scheduleCheck = () => {
      if (!frame) frame = requestAnimationFrame(checkBottom)
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) crossing.add(entry.target.id)
          else crossing.delete(entry.target.id)
        }
        const first = order.find((id) => crossing.has(id))
        if (first) fromObserver = first // between sections, keep the last one
        publish()
      },
      // A thin band from 40% to 45% down the viewport.
      { rootMargin: '-40% 0px -55% 0px', threshold: 0 },
    )
    for (const element of elements) observer.observe(element)
    window.addEventListener('scroll', scheduleCheck, { passive: true })
    window.addEventListener('resize', scheduleCheck)
    scheduleCheck()
    return () => {
      observer.disconnect()
      window.removeEventListener('scroll', scheduleCheck)
      window.removeEventListener('resize', scheduleCheck)
      cancelAnimationFrame(frame)
    }
  }, [key])

  return active
}
