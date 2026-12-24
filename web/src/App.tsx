import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { About } from './components/About.tsx'
import { Contact } from './components/Contact.tsx'
import { Experience } from './components/Experience.tsx'
import { Header, type NavSection } from './components/Header.tsx'
import { Hero } from './components/Hero.tsx'
import { Interests } from './components/Interests.tsx'
import { Intro } from './components/Intro.tsx'
import { Projects } from './components/Projects.tsx'
import { Reveal } from './components/Reveal.tsx'
import { getExperience, getInterests, getProfile } from './lib/api.ts'
import { shouldShowIntro } from './lib/intro.ts'
import { installPointerEffects } from './lib/motion.ts'

const year = new Date().getFullYear()

// Navbar links, in page order (Hero → Experience → Projects → About → Interests → Contact).
const sections: NavSection[] = [
  { id: 'experience', label: 'Experience' },
  { id: 'projects', label: 'Projects' },
  { id: 'about', label: 'About' },
  { id: 'interests', label: 'Interests' },
  { id: 'contact', label: 'Contact' },
]

export default function App() {
  const profile = getProfile()
  const experience = getExperience()
  const interests = getInterests()
  // Decided once per page load: ?intro=1, reduced motion and the once-per-visit flag (decisions/0019).
  const [introOpen, setIntroOpen] = useState(shouldShowIntro)
  const mainRef = useRef<HTMLElement>(null)

  // Remove `inert` first (flushSync), then move focus from the vanished Enter button to the page.
  const closeIntro = () => {
    flushSync(() => setIntroOpen(false))
    mainRef.current?.focus({ preventScroll: true })
  }

  // Magnetic buttons and card glow, for the whole page (lib/motion.ts). Returns its cleanup.
  useEffect(() => installPointerEffects(), [])

  return (
    <>
      {/* Outside the Reveal wrappers: fixed-position elements must not sit inside a transform. */}
      {introOpen && <Intro name={profile.name} title={profile.title} onDone={closeIntro} />}
      {/* The page can't be focused or read by screen readers while the intro is open. */}
      <div inert={introOpen}>
        <Header name={profile.name} sections={sections} />
        <main ref={mainRef} tabIndex={-1}>
          {/* Held until the intro closes, so the hero's fade-up is the entrance. */}
          <Reveal active={!introOpen}>
            <Hero profile={profile} />
          </Reveal>
          {/* Not in a Reveal: it's a full-screen pinned section that manages its own motion. */}
          <Experience experience={experience} />
          <Reveal>
            <Projects />
          </Reveal>
          <Reveal>
            <About paragraphs={profile.about} skills={profile.skills} />
          </Reveal>
          {/* Not in a Reveal either: a full-screen pinned deck like Experience. */}
          <Interests groups={interests} />
          <Reveal>
            <Contact links={profile.contact} />
          </Reveal>
        </main>
        <footer className="container" style={{ padding: '2rem 1.25rem', color: 'var(--muted)', fontSize: '0.9rem' }}>
          © {year} {profile.name}
        </footer>
      </div>
    </>
  )
}
