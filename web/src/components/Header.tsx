import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import { useActiveSection } from '../hooks/useActiveSection.ts'
import styles from './Header.module.css'

export interface NavSection {
  /** Element id of the section, e.g. "projects". */
  id: string
  label: string
}

interface Props {
  name: string
  sections: NavSection[]
}

/** "Annant Pathak" -> "AP", for narrow screens. */
const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word[0].toUpperCase())
    .join('')

/** The highlight layer's width (the list's full scrollable width) and its insets, in px. */
type Inset = { track: number; left: number; right: number }

/**
 * Floating pill navbar. One highlight layer spans the whole link list and is clipped to the target
 * link with clip-path, so it slides between links of different widths without animating layout.
 * Target: the hovered link (mouse only), else the section in view. The hero ("top") has none.
 */
export function Header({ name, sections }: Props) {
  const active = useActiveSection(['top', ...sections.map((s) => s.id)])
  const [hovered, setHovered] = useState<string | null>(null)
  const target = hovered ?? (active && active !== 'top' ? active : null)

  const listRef = useRef<HTMLUListElement>(null)
  const linkRefs = useRef(new Map<string, HTMLAnchorElement>())
  const [inset, setInset] = useState<Inset | null>(null)

  // Measure the target link: when it changes, and when the list resizes (fonts loading, viewport).
  useEffect(() => {
    const list = listRef.current
    if (!list) return
    const measure = () => {
      const link = target ? linkRefs.current.get(target) : undefined
      if (!link) return setInset(null)
      // scrollWidth, not clientWidth: on narrow screens the list scrolls and links can sit past its edge.
      const track = list.scrollWidth
      const left = link.offsetLeft
      setInset({ track, left, right: track - left - link.offsetWidth })
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(list)
    return () => observer.disconnect()
  }, [target])

  const onPointerEnter = (id: string) => (event: PointerEvent) => {
    if (event.pointerType === 'mouse') setHovered(id)
  }

  const indicatorStyle = inset
    ? ({
        '--track-width': `${inset.track}px`,
        '--inset-left': `${inset.left}px`,
        '--inset-right': `${inset.right}px`,
      } as CSSProperties)
    : undefined

  return (
    <header className={styles.header}>
      <nav className={styles.pill} aria-label="Sections">
        <a href="#top" className={styles.brand} aria-label={`${name}, back to top`}>
          <span className={styles.fullName} aria-hidden="true">
            {name}
          </span>
          <span className={styles.initials} aria-hidden="true">
            {initials(name)}
          </span>
        </a>
        <ul ref={listRef} className={styles.links} onPointerLeave={() => setHovered(null)}>
          <li aria-hidden="true" className={styles.indicator} data-visible={inset ? '' : undefined} style={indicatorStyle} />
          {sections.map((section) => (
            <li key={section.id}>
              <a
                ref={(el) => {
                  if (el) linkRefs.current.set(section.id, el)
                  else linkRefs.current.delete(section.id)
                }}
                href={`#${section.id}`}
                className={styles.link}
                aria-current={active === section.id ? 'location' : undefined}
                data-target={target === section.id ? '' : undefined}
                onPointerEnter={onPointerEnter(section.id)}
              >
                {section.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  )
}
