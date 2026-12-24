# 0021: Contact section: "Let's talk" with a Copy Email button

- Date: 2026-12-24
- Status: Accepted. Keeps 0011's form for the Docker build and 0015's link-only Pages build.

## Context
The GitHub Pages build has no API, so the contact form is hidden there (0015) and visitors see only a row of link buttons. The redesign wants a bolder ending, with an easy way to get the email address, without adding a third-party service.

## Decision
- A large "Let's talk" section, the last one on the page.
- **Copy Email button:** copies the address with `navigator.clipboard.writeText()` and shows a "Copied!" state for about 2 seconds, announced to screen readers through a polite live region. If copying fails (no permission, or an insecure context), it says so and the `mailto:` link next to it still works.
- The address comes from the `Email` entry in `contact` (the part after `mailto:`), so it isn't duplicated in the config.
- LinkedIn, GitHub and LeetCode links below it, with the shared button styles (0018).
- The contact form stays, shown only when `apiEnabled` is true (Docker build), restyled with the new tokens. No change to the API.

## Alternatives rejected
- **Form services (Formspree and similar) on Pages:** a third party receives personal data, and needs an account and a key.
- **Showing the address as plain text only:** less convenient, and the copy button gives clear feedback.

## Consequences
- The email address is in the page, as it already is in the `mailto:` link. Spam bots can read it either way.
- The Clipboard API needs a secure context. GitHub Pages, ngrok and `localhost` all are; plain-HTTP LAN addresses aren't, and get the fallback message.

## Update (2026-12-24, user request): contact form removed from the frontend
- The message form (name, email, message) is gone from every build: dev, Docker and Pages. `ContactForm.tsx`, its CSS and the `sendContact()` helper in `web/src/lib/api.ts` were deleted. This replaces the "contact form stays when `apiEnabled`" point above.
- The Contact section will be only the "Let's talk" heading, the Copy Email button and the social links (milestone 9).
- The api's `POST /api/contact` route, its storage and its tests are left in place for now (no frontend calls it). `ContactRequest` stays in `shared/types.ts` because the api uses it.

## Update (2026-12-25): built (milestone 9)
- Layout, open on the page canvas with no card: the cyan "Contact" label, a "Let's talk" heading (size: see the note below), the existing intro line, then the email row between two hairlines, then the other links.
- Email row: the address as a mono `mailto:` link, sized with `clamp()` and `overflow-wrap: anywhere`; the Copy Email button beside it, and under it at 640px and below. No horizontal scroll at 375px.
- Copy Email: "Copied!" for 2 s, or "Copy failed" for 3.5 s when the Clipboard API is missing or refuses; the timer is cleared on a new click and on unmount. The three labels share one grid cell, so the button's width never changes. A persistent `role="status"` (`aria-live="polite"`) element announces both results. The swap uses opacity and transform; reduced motion makes it instant.
- LinkedIn, GitHub and LeetCode: the shared secondary buttons with a cyan ↗ and a screen-reader "(opens in a new tab)". Links come from `contact` in the config, in its order; the `mailto:` entry feeds the email row.
- Later the same day (user request): scaled down to match the other sections. "Let's talk" uses `--text-title` instead of `--text-2xl`, the address is `clamp(0.95rem, 0.85rem + 0.6vw, 1.2rem)`, and the gaps are tighter (row padding `--space-4`, at most 40rem wide).
