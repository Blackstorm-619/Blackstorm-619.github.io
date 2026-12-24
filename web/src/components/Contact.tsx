import { useEffect, useRef, useState } from 'react'
import type { ContactLink } from '../../../shared/types.ts'
import styles from './Contact.module.css'

// Milestone 9 (decision 0021): "Let's talk", the email address with a Copy Email button, then the other links.

type CopyState = 'idle' | 'copied' | 'failed'

const RESET_MS: Record<Exclude<CopyState, 'idle'>, number> = { copied: 2000, failed: 3500 }

const STATUS: Record<CopyState, string> = {
  idle: '',
  copied: 'Email address copied.',
  failed: "Couldn't copy the email address. Use the email link instead.",
}

export function Contact({ links }: { links: ContactLink[] }) {
  const emailLink = links.find((link) => /^mailto:/i.test(link.url))
  const email = emailLink ? addressOf(emailLink.url) : undefined
  const otherLinks = links.filter((link) => link !== emailLink)

  return (
    <section id="contact" className="container section" aria-labelledby="contact-title">
      <p className={`section-title ${styles.label}`}>Contact</p>
      <h2 id="contact-title" className={styles.heading}>
        Let's talk
      </h2>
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
              <a className="button button-secondary" href={link.url} target="_blank" rel="noreferrer">
                {link.label}
                <span className={styles.arrow} aria-hidden="true">
                  ↗
                </span>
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
      // Needs a secure context (Pages, ngrok and localhost are); otherwise clipboard is undefined.
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(email)
        next = 'copied'
      }
    } catch {
      // Permission denied or the document isn't focused: report it, the mailto link still works.
    }
    window.clearTimeout(resetTimer.current)
    setState(next)
    resetTimer.current = window.setTimeout(() => setState('idle'), RESET_MS[next])
  }

  return (
    <>
      <button type="button" className={`button button-secondary ${styles.copy}`} data-state={state} onClick={copy}>
        <span className="sr-only">Copy email address</span>
        {/* All three labels share one grid cell, so the button keeps the width of the longest. */}
        <span className={styles.copyLabels} aria-hidden="true">
          <span data-label="idle">Copy Email</span>
          <span data-label="copied">Copied!</span>
          <span data-label="failed">Copy failed</span>
        </span>
      </button>
      {/* Always in the DOM so screen readers pick up each change. */}
      <span className="sr-only" role="status" aria-live="polite">
        {STATUS[state]}
      </span>
    </>
  )
}
