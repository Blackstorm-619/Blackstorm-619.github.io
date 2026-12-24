import { useEffect, useState } from 'react'

/**
 * Which of the sections (by element id) is under a line just above the middle of the viewport.
 * One IntersectionObserver for all of them. Returns null until one is found or when the ids
 * aren't in the page. With several crossing the line, the first in `ids` order wins.
 */
export function useActiveSection(ids: readonly string[]): string | null {
  const [active, setActive] = useState<string | null>(null)
  const key = ids.join('|') // a stable dependency even if the caller passes a new array each render

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return
    const order = key.split('|')
    const elements = order.map((id) => document.getElementById(id)).filter((el): el is HTMLElement => el !== null)
    const crossing = new Set<string>()

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) crossing.add(entry.target.id)
          else crossing.delete(entry.target.id)
        }
        const first = order.find((id) => crossing.has(id))
        if (first) setActive(first) // between sections, keep the last one
      },
      // A thin band from 40% to 45% down the viewport.
      { rootMargin: '-40% 0px -55% 0px', threshold: 0 },
    )
    for (const element of elements) observer.observe(element)
    return () => observer.disconnect()
  }, [key])

  return active
}
