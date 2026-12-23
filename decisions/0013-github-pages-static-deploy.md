# 0013: Public site on GitHub Pages, deployed from this repo

- Date: 2026-12-23
- Status: Accepted (planned for Phase 5)

## Context
The Docker + ngrok setup only works while this PC is on, and free ngrok shows visitors a warning page first. The user wants a free, always-on public site, and also wants to keep the full-stack setup to learn from. Two options came up: a second frontend-only repo, or a static deploy from this repo.

## Decision
- **One repo.** A GitHub Actions workflow builds `web/` in a static mode and publishes it to GitHub Pages. A separate frontend repo would have to copy `shared/` (config and types) and keep that copy in sync by hand.
- **Static mode** is a build-time flag (for example `VITE_API_ENABLED=false`):
  - projects come from the bundled `repos.json` without calling `/api/repos`
  - the contact form is replaced by the contact links (or a form service, decided then)
- A scheduled workflow (for example daily) runs `fetch-repos` and redeploys, so repo data stays fresh without a server.
- The Docker stack (nginx, api, PostgreSQL, ngrok) stays as the full-stack version for local use and learning.

## Consequences
- Two ways to run the same frontend. The static mode must be covered by the build, so a change that breaks it is caught.
- If the repo is named `Blackstorm-619.github.io`, the site is served at the root. Any other name needs Vite's `base` set to `/<repo>/`.
- Before the repo goes public: check the git history for secrets, decide whether to remove the ngrok URL from `task.md`, and add a license.
