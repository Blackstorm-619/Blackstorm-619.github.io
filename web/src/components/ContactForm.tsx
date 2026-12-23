import { useState, type FormEvent } from 'react'
import { CONTACT_LIMITS } from '../../../shared/contact.ts'
import { sendContact } from '../lib/api.ts'
import styles from './ContactForm.module.css'

type Status = { state: 'idle' } | { state: 'sending' } | { state: 'sent' } | { state: 'error'; message: string }

export function ContactForm() {
  const [status, setStatus] = useState<Status>({ state: 'idle' })

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    setStatus({ state: 'sending' })
    try {
      await sendContact({
        name: String(data.get('name') ?? ''),
        email: String(data.get('email') ?? ''),
        message: String(data.get('message') ?? ''),
        website: String(data.get('website') ?? ''),
      })
      form.reset()
      setStatus({ state: 'sent' })
    } catch (err) {
      setStatus({ state: 'error', message: (err as Error).message })
    }
  }

  const sending = status.state === 'sending'

  return (
    <form className={styles.form} onSubmit={handleSubmit} aria-labelledby="contact-form-title">
      <h3 id="contact-form-title" className={styles.title}>
        Or send me a message
      </h3>

      <div className={styles.row}>
        <label className={styles.field}>
          <span>Name</span>
          <input name="name" type="text" autoComplete="name" required maxLength={CONTACT_LIMITS.name.max} />
        </label>
        <label className={styles.field}>
          <span>Email</span>
          <input name="email" type="email" autoComplete="email" required maxLength={CONTACT_LIMITS.email.max} />
        </label>
      </div>

      <label className={styles.field}>
        <span>Message</span>
        <textarea
          name="message"
          rows={5}
          required
          minLength={CONTACT_LIMITS.message.min}
          maxLength={CONTACT_LIMITS.message.max}
        />
      </label>

      {/* Honeypot: hidden from people and screen readers; bots that fill every field get dropped. */}
      <div className={styles.honeypot} aria-hidden="true">
        <label>
          Website
          <input name="website" type="text" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <div className={styles.actions}>
        <button className="button button-primary" type="submit" disabled={sending}>
          {sending ? 'Sending…' : 'Send message'}
        </button>
        <p className={styles.status} role="status" aria-live="polite">
          {status.state === 'sent' && 'Thanks! Your message was sent. I will get back to you soon.'}
        </p>
      </div>
      {status.state === 'error' && (
        <p className={styles.error} role="alert">
          {status.message}
        </p>
      )}
    </form>
  )
}
