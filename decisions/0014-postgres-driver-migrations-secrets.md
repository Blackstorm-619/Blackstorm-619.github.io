# 0014: PostgreSQL setup: driver, migrations, password, tables

- Date: 2026-12-23
- Status: Accepted. Replaces the JSONL message file from 0011 in Docker (the file store stays for running without a database). Changes "`DATABASE_URL` in `.env`" from the Phase 4 outline.

## Context
Phase 4 (0005) adds PostgreSQL for contact messages and cached repo data. Several choices were left open: the client library, the migration tool, and how the api gets the database password. The `.env` file can't be edited by Claude (0008).

## Decision
- **Database:** the `postgres:18-alpine` service `db` in Compose. Its data is in the named volume `db-data`, mounted at `/var/lib/postgresql` (the path changed in the 18 images). It publishes no port, so only containers on the Compose network reach it. There's a healthcheck with `pg_isready`, and the api waits for it.
- **Driver:** [`postgres`](https://github.com/porsager/postgres) (postgres.js) v4.
  - It has no dependencies, ships its own types and is ESM. Tagged-template queries are parameterized by default, which rules out SQL injection from string building.
  - `pg` would also work, but it needs `@types/pg` and more boilerplate. An ORM (Prisma, Drizzle) is too much for two tables, and Prisma's code generation doesn't fit the no-build setup (0010).
- **Migrations:** plain numbered SQL files in `api/migrations/` (`0001_init.sql`, …), applied by a small runner (`src/db/migrate.ts`) when the api starts:
  - one transaction, holding an advisory lock so two instances can't migrate at once
  - a `schema_migrations` table records what was applied
  - applied files are never edited: changes go in a new file
  - No tool such as node-pg-migrate or Flyway: the runner is about 40 lines and shows exactly what happens.
- **Password:** a Docker Compose secret read from `secrets/postgres_password.txt`.
  - The file is gitignored and dockerignored, and is generated locally with a random value.
  - Postgres reads it through `POSTGRES_PASSWORD_FILE`, and the api through `PGPASSWORD_FILE`.
  - Secrets are mounted as files at `/run/secrets/`, not environment variables, so they don't show in `docker inspect`. Nobody has to copy the password into `.env` or a chat.
- **Connection settings:** the api uses `DATABASE_URL` when it's set. Otherwise it uses `PGHOST`, `PGUSER` and `PGDATABASE`. With none of them set, it falls back to the JSONL file store, so `npm run dev` works without a database.
- **Tables** (`0001_init.sql`):
  - `contact_messages (id uuid pk, received_at timestamptz, name, email, message)`. Field limits are enforced by the api from `shared/contact.ts`. The database only refuses empty values, so the limits live in one place.
  - `repos_cache`: a single row holding the last good GitHub data (`jsonb`), `fetched_at`, and a `config_key` made from the featured-repo list. The api loads it on startup, so a restart doesn't need GitHub and doesn't answer 503. A row saved for a different featured-repo list is ignored.
- **Existing messages:** `scripts/import-messages.ts` copies the Phase 3 JSONL file into the table. It can be run more than once (`on conflict (id) do nothing`).

## Consequences
- The password is only used the first time the volume is initialized. Changing the file later needs `ALTER USER portfolio PASSWORD ...` too, or a fresh volume.
- Backups are manual: `docker compose exec db pg_dump -U portfolio portfolio > backups/<date>.sql`. `backups/` is gitignored, because it contains personal data.
- The rate limit is still in memory (0011). It moves to the database only if the api ever runs as more than one instance.
- Database tests (`test/db.test.ts`) run only when `TEST_DATABASE_URL` is set. They refuse any database whose name doesn't end in `_test`, because they reset the schema.
