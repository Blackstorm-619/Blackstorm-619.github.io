# Annant Pathak · Portfolio

A dark, motion-driven personal portfolio: experience, hand-picked GitHub projects with case studies, interests, and contact.

**Live:** https://blackstorm-619.github.io/

## Stack

- **Frontend (`web/`):** Vite, React 19, TypeScript, CSS modules. No UI library. Self-hosted fonts (Space Grotesk, Inter, JetBrains Mono).
- **Hosting:** a static build deployed to GitHub Pages by `.github/workflows/pages.yml` on every push to `main`, plus a daily rebuild to refresh repo stats.
- **Optional backend (`api/`):** Fastify and PostgreSQL, run with Docker Compose behind nginx. It serves `/api/repos`. The GitHub Pages site doesn't use it.

## Run it locally

```bash
cd web
npm install
npm run dev           # http://localhost:5173
npm run build:pages   # the static GitHub Pages build, in web/dist/
npm run lint
```

Without the api, the projects list uses the bundled snapshot in `web/src/data/repos.json`, which every build refreshes from the GitHub API.

With Docker, `docker compose up --build -d web api` (in this folder) serves the site on http://localhost:8088 with the api and database. It needs `secrets/postgres_password.txt`; see the header of `docker-compose.yml`.

## Editing content

All site content lives in **`shared/portfolio.config.ts`**:
- name, tagline, bio and skills
- experience
- the featured repos and their case studies
- interests
- contact links

Images go in `web/public/` and are written in the config as site-root paths. `web/public/resume.pdf` is the resume.

## More

- `decisions/`: numbered decision records explaining the main choices.
- `task.md`: the build log and what's left.
