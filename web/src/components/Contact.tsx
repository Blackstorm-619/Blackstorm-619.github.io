import { useEffect, useRef, useState } from 'react'
import type { ContactLink } from '../../../shared/types.ts'
import styles from './Contact.module.css'

// The email as a large link with a Copy email button, then the other links as plain text links.

type CopyState = 'idle' | 'copied' | 'failed'

const RESET_MS: Record<Exclude<CopyState, 'idle'>, number> = { copied: 2000, failed: 4000 }

export function Contact({ links }: { links: ContactLink[] }) {
  const emailLink = links.find((link) => /^mailto:/i.test(link.url))
  const email = emailLink ? addressOf(emailLink.url) : undefined
  const otherLinks = links.filter((link) => link !== emailLink)

  return (
    <section id="contact" className="container section" aria-labelledby="contact-title">
      <h2 id="contact-title">Contact</h2>
      <p className={`prose ${styles.intro}`}>Want to talk about a project or an opportunity? Reach me here:</p>

      {email && (
        <div className={styles.emailRow}>
          <a className={styles.email} href={emailLink?.url}>
            {email}
          </a>
          <CopyEmailButton email={email} />
        </div>
      )}

      {otherLinks.length > 0 && (
        <ul className={styles.links}>
          {otherLinks.map((link) => (
            <li key={link.url}>
              <a href={link.url} target="_blank" rel="noreferrer">
                {link.label}
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

/** The address in a mailto: URL, without any ?subject=… and with %-escapes decoded. */
function addressOf(mailto: string) {
  const raw = mailto.slice('mailto:'.length).split('?')[0]
  try {
    return decodeURIComponent(raw)
  } catch {
    return raw // malformed escape: show it as written
  }
}

function CopyEmailButton({ email }: { email: string }) {
  const [state, setState] = useState<CopyState>('idle')
  const resetTimer = useRef<number | undefined>(undefined)

  useEffect(() => () => window.clearTimeout(resetTimer.current), [])

  async function copy() {
    let next: CopyState = 'failed'
    try {
      // navigator.clipboard is undefined outside secure contexts; writeText rejects without permission or focus.
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(email)
        next = 'copied'
      }
    } catch {
      // Fall through to 'failed': the address stays visible and selectable.
    }
    window.clearTimeout(resetTimer.current)
    setState(next)
    resetTimer.current = window.setTimeout(() => setState('idle'), RESET_MS[next])
  }

  return (
    <>
      <button type="button" className="button button-secondary" onClick={copy}>
        Copy email
      </button>
      {/* Always mounted, so screen readers pick up each change. Visible text only for the outcome. */}
      <span className={styles.status} role="status" aria-live="polite">
        {state === 'copied' && 'Copied'}
        {state === 'failed' && 'Copy failed — select the address'}
      </span>
    </>
  )
}
