// Copies contact messages from the Phase 3 JSON Lines file into PostgreSQL (decisions/0014).
// Safe to run more than once: messages already in the table (same id) are skipped.
//
//   docker compose exec api node scripts/import-messages.ts data/messages.jsonl
//
// Prints only counts, never message contents (they're personal data).

import { readFile } from 'node:fs/promises'
import { env } from '../src/config.ts'
import { createSql } from '../src/db/client.ts'
import { migrate } from '../src/db/migrate.ts'
import type { StoredMessage } from '../src/store.ts'

const path = process.argv[2]
if (!path) {
  console.error('usage: node scripts/import-messages.ts <messages.jsonl>')
  process.exit(2)
}
if (!env.database) {
  console.error('No database configured (set DATABASE_URL or PGHOST).')
  process.exit(2)
}

function isMessage(value: unknown): value is StoredMessage {
  const m = value as Partial<StoredMessage> | null
  return (
    typeof m === 'object' && m !== null &&
    [m.id, m.receivedAt, m.name, m.email, m.message].every((field) => typeof field === 'string' && field !== '')
  )
}

const lines = (await readFile(path, 'utf8')).split('\n').filter((line) => line.trim() !== '')
const messages: StoredMessage[] = []
let invalid = 0
for (const [index, line] of lines.entries()) {
  let parsed: unknown
  try {
    parsed = JSON.parse(line)
  } catch {
    parsed = null
  }
  if (isMessage(parsed)) messages.push(parsed)
  else {
    invalid++
    console.error(`line ${index + 1}: not a valid message, skipped`)
  }
}

const sql = createSql(env.database)
try {
  await migrate(sql)
  let imported = 0
  await sql.begin(async (tx) => {
    for (const m of messages) {
      const result = await tx`
        insert into contact_messages (id, received_at, name, email, message)
        values (${m.id}, ${m.receivedAt}, ${m.name}, ${m.email}, ${m.message})
        on conflict (id) do nothing`
      imported += result.count
    }
  })
  console.log(`${lines.length} lines: ${imported} imported, ${messages.length - imported} already present, ${invalid} invalid`)
} finally {
  await sql.end({ timeout: 5 })
}
