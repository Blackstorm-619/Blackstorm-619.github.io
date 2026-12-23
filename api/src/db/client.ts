// Creates the PostgreSQL connection pool (decisions/0014).

import { readFileSync } from 'node:fs'
import postgres, { type Sql } from 'postgres'
import type { DatabaseConfig } from '../config.ts'

export function createSql(db: DatabaseConfig): Sql {
  const options = {
    max: 5,
    connect_timeout: 10,
    // Nothing waits forever: getting a connection, and waiting plus running a query, are capped,
    // so a stalled database turns into errors (logged, 500 for contact) instead of hung requests.
    queue_timeout: 10,
    query_timeout: 30,
    // "relation already exists, skipping" and similar notices aren't worth logging.
    onnotice: () => {},
    connection: { application_name: 'portfolio-api' },
    // A Docker secret file (PGPASSWORD_FILE) is read when a connection opens, not kept in the env.
    ...(db.passwordFile ? { password: () => readFileSync(db.passwordFile as string, 'utf8').trim() } : {}),
  }
  // Without a URL, postgres.js takes PGHOST, PGPORT, PGUSER, PGDATABASE and PGPASSWORD from the env.
  return db.url ? postgres(db.url, options) : postgres(options)
}
