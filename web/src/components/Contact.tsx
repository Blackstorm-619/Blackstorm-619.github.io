import type { ContactLink } from '../../../shared/types.ts'
import styles from './Contact.module.css'
import { ContactForm } from './ContactForm.tsx'

export function Contact({ links }: { links: ContactLink[] }) {
  return (
    <section id="contact" className="container section">
      <h2 className="section-title">Contact</h2>
      <p className={styles.intro}>Want to talk about a project or an opportunity? Reach me here:</p>
      <ul className={styles.links}>
        {links.map((link) => (
          <li key={link.url}>
            <a
              className="button button-secondary"
              href={link.url}
              target={link.url.startsWith('mailto:') ? undefined : '_blank'}
              rel="noreferrer"
            >
              {link.label}
            </a>
          </li>
        ))}
      </ul>
      <ContactForm />
    </section>
  )
}
