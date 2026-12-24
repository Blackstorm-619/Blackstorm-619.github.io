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
