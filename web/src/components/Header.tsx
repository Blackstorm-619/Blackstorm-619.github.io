import { useEffect, useRef, useState } from 'react'
import { useActiveSection } from '../hooks/useActiveSection.ts'
import { ThemeControl } from './ThemeControl.tsx'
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

/** Past this many px below the top of the hero's bottom edge, the bar gets its paper background. */
const BAR_HEIGHT = 64

/**
 * Fixed single-line header (spec 7.1): transparent over the hero, then `--paper` with a hairline
 * once the page has scrolled past it. At <= 720px the links collapse into a "Menu" panel.
 */
export function Header({ name, sections }: Props) {
  const active = useActiveSection(['top', ...sections.map((s) => s.id)])
  const [scrolled, setScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const menuButtonRef = useRef<HTMLButtonElement>(null)

  // "Past the hero": the bottom of #top is above the bar.
  useEffect(() => {
    const update = () => {
      const hero = document.getElementById('top')
      const past = hero ? hero.getBoundingClientRect().bottom <= BAR_HEIGHT : window.scrollY > BAR_HEIGHT
      setScrolled(past)
    }
    update()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [])

  // Esc closes the menu and returns focus to its button.
  useEffect(() => {
    if (!menuOpen) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      setMenuOpen(false)
      menuButtonRef.current?.focus()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [menuOpen])

  return (
    <header className={styles.header} data-scrolled={scrolled || menuOpen ? '' : undefined}>
      <nav className={`${styles.bar} container`} aria-label="Sections">
        <a href="#top" className={styles.brand}>
          {name}
        </a>
        <button
          ref={menuButtonRef}
          type="button"
          className={styles.menuButton}
          aria-expanded={menuOpen}
          aria-controls="site-menu"
          onClick={() => setMenuOpen((open) => !open)}
        >
          Menu
        </button>
        <ul id="site-menu" className={styles.links} data-open={menuOpen ? '' : undefined}>
          {sections.map((section) => (
            <li key={section.id}>
              <a
                href={`#${section.id}`}
                className={styles.link}
                aria-current={active === section.id ? 'location' : undefined}
                onClick={() => setMenuOpen(false)}
              >
                {section.label}
              </a>
            </li>
          ))}
        </ul>
        <div className={styles.theme}>
          <ThemeControl />
        </div>
      </nav>
    </header>
  )
}
