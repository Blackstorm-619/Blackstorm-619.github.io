import { About } from './components/About.tsx'
import { Contact } from './components/Contact.tsx'
import { Header } from './components/Header.tsx'
import { Hero } from './components/Hero.tsx'
import { Projects } from './components/Projects.tsx'
import { getProfile } from './lib/api.ts'

const year = new Date().getFullYear()

export default function App() {
  const profile = getProfile()

  return (
    <>
      <Header name={profile.name} />
      <main>
        <Hero profile={profile} />
        <Projects />
        <About paragraphs={profile.about} skills={profile.skills} />
        <Contact links={profile.contact} />
      </main>
      <footer className="container" style={{ padding: '2rem 1.25rem', color: 'var(--muted)', fontSize: '0.9rem' }}>
        © {year} {profile.name}
      </footer>
    </>
  )
}
