import { useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { About } from './components/About.tsx'
import { Contact } from './components/Contact.tsx'
import { Experience } from './components/Experience.tsx'
import { Header, type NavSection } from './components/Header.tsx'
import { Hero } from './components/Hero.tsx'
import { Interests } from './components/Interests.tsx'
import { Intro } from './components/Intro.tsx'
import { PathfindingDemo } from './components/PathfindingDemo.tsx'
import { Projects } from './components/Projects.tsx'
import { getExperience, getInterests, getProfile } from './lib/api.ts'
import { shouldShowIntro } from './lib/intro.ts'
import { prefersReducedMotion } from './lib/motion.ts'

const year = new Date().getFullYear()

// Header links, in page order (Hero, then these). The "try" section is not a link (spec 7).
const sections: NavSection[] = [
  { id: 'projects', label: 'Projects' },
  { id: 'experience', label: 'Experience' },
  { id: 'about', label: 'About' },
  { id: 'interests', label: 'Interests' },
  { id: 'contact', label: 'Contact' },
]

export default function App() {
  const profile = getProfile()
  const experience = getExperience()
  const interests = getInterests()
  // Decided once per page load: only with ?intro=1 and no reduced motion (decisions/0019).
  const [introOpen, setIntroOpen] = useState(shouldShowIntro)
  const mainRef = useRef<HTMLElement>(null)

  // Remove `inert` first (flushSync), then move focus from the vanished Enter button to the page.
  const closeIntro = () => {
    flushSync(() => setIntroOpen(false))
    mainRef.current?.focus({ preventScroll: true })
  }

  return (
    <>
      {introOpen && <Intro name={profile.name} title={profile.title} onDone={closeIntro} />}
      {/* The page can't be focused or read by screen readers while the intro is open. */}
      <div inert={introOpen}>
        <Header name={profile.name} sections={sections} />
        <main ref={mainRef} tabIndex={-1}>
          <Hero profile={profile} />
          <Projects />
          <PathfindingDemo />
          <Experience experience={experience} />
          <About paragraphs={profile.about} skills={profile.skills} />
          <Interests groups={interests} />
          <Contact links={profile.contact} />
        </main>
        <footer className="container site-footer">
          <span>
            © {year} {profile.name}
          </span>
          {!prefersReducedMotion() && <a href="?intro=1">Play the intro</a>}
        </footer>
      </div>
    </>
  )
}
