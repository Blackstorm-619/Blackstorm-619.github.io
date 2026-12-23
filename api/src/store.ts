// Where contact messages go. Phase 3 appends them to a JSON Lines file on a Docker volume;
// Phase 4 adds a PostgreSQL implementation of the same interface (decisions/0011).

import { appendFile, mkdir } from 'node:fs/promises'
import { dirname } from 'node:path'

export interface StoredMessage {
  id: string
  receivedAt: string
  name: string
  email: string
  message: string
}

export interface MessageStore {
  save(message: StoredMessage): Promise<void>
}

/** Appends one JSON object per line. Each append is a single small write. */
export function createFileStore(path: string): MessageStore {
  let ready: Promise<unknown> | null = null
  return {
    async save(message) {
      ready ??= mkdir(dirname(path), { recursive: true })
      await ready
      await appendFile(path, JSON.stringify(message) + '\n', { encoding: 'utf8', mode: 0o600 })
    },
  }
}

/** In-memory store for tests. */
export function createMemoryStore(): MessageStore & { messages: StoredMessage[] } {
  const messages: StoredMessage[] = []
  return {
    messages,
    async save(message) {
      messages.push(message)
    },
  }
}
