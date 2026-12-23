// PostgreSQL implementations of the api's storage interfaces (decisions/0014).
// Queries use tagged templates, so every ${value} is sent as a parameter, never spliced into SQL.

import type { Sql } from 'postgres'
import type { Repo } from '../../../shared/types.ts'
import type { ReposCacheEntry, ReposCacheStore } from '../routes/repos.ts'
import type { MessageStore } from '../store.ts'

type JsonValue = Parameters<Sql['json']>[0]

/**
 * Repo objects are plain JSON data, but TypeScript interfaces lack the index signature that
 * sql.json() asks for. Always pass objects to sql.json(): a value that's already a string would
 * be encoded a second time and stored as a JSON string (caught by test/db.test.ts).
 */
function toJson(value: readonly Repo[]): JsonValue {
  return value as unknown as JsonValue
}

export function createPgMessageStore(sql: Sql): MessageStore {
  return {
    async save(message) {
      await sql`
        insert into contact_messages (id, received_at, name, email, message)
        values (${message.id}, ${message.receivedAt}, ${message.name}, ${message.email}, ${message.message})`
    },
  }
}

/**
 * Keeps the last good GitHub data in the single repos_cache row.
 * `configKey` identifies the featured-repo list: a row saved for a different list is ignored.
 */
export function createPgReposCache(sql: Sql, configKey: string): ReposCacheStore {
  return {
    async load() {
      const [row] = await sql<[{ repos: Repo[]; fetched_at: Date }?]>`
        select repos, fetched_at from repos_cache where id and config_key = ${configKey}`
      return row ? { repos: row.repos, fetchedAt: row.fetched_at.getTime() } : null
    },
    async save(entry: ReposCacheEntry) {
      await sql`
        insert into repos_cache (id, config_key, repos, fetched_at)
        values (true, ${configKey}, ${sql.json(toJson(entry.repos))},${new Date(entry.fetchedAt).toISOString()})
        on conflict (id) do update
          set config_key = excluded.config_key, repos = excluded.repos, fetched_at = excluded.fetched_at`
    },
  }
}
