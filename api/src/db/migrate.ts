// Applies the SQL files in api/migrations/ that haven't run yet (decisions/0014).
//
// - Files are named NNNN_description.sql and run in name order.
// - Everything runs in one transaction: either all pending files apply, or none do.
// - An advisory lock makes a second api instance wait instead of applying the same files twice.
// - schema_migrations records each applied file. Applied files must never be edited.

import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { Sql } from 'postgres'

export const MIGRATIONS_DIR = fileURLToPath(new URL('../../migrations/', import.meta.url))

const FILE_PATTERN = /^\d{4}_[a-z0-9_]+\.sql$/

/** Returns the names of the files applied by this call (empty when the schema was up to date). */
export async function migrate(sql: Sql, dir: string = MIGRATIONS_DIR): Promise<string[]> {
  const files = (await readdir(dir)).filter((name) => FILE_PATTERN.test(name)).sort()

  return sql.begin(async (tx) => {
    // Any fixed number works; it only has to be the same for every instance of this api.
    await tx`select pg_advisory_xact_lock(7342001)`
    await tx`
      create table if not exists schema_migrations (
        name       text primary key,
        applied_at timestamptz not null default now()
      )`
    const done = new Set((await tx<{ name: string }[]>`select name from schema_migrations`).map((row) => row.name))

    const applied: string[] = []
    for (const name of files) {
      if (done.has(name)) continue
      // A file may hold several statements; unsafe() without parameters sends them as one simple query.
      await tx.unsafe(await readFile(join(dir, name), 'utf8'))
      await tx`insert into schema_migrations (name) values (${name})`
      applied.push(name)
    }
    return applied
  })
}
