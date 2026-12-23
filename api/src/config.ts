// Runtime settings from environment variables. Defaults suit local development;
// docker-compose.yml sets the container values.

function intFromEnv(name: string, fallback: number): number {
  const raw = process.env[name]
  if (raw === undefined || raw === '') return fallback
  const value = Number(raw)
  if (!Number.isInteger(value) || value < 0) {
    throw new Error(`${name} must be a non-negative integer, got "${raw}"`)
  }
  return value
}

export interface DatabaseConfig {
  /** postgres://user:pass@host:port/db. When absent, postgres.js reads PGHOST, PGUSER, PGDATABASE, ... */
  url?: string
  /** File holding the password (a Docker secret), read when a connection opens. */
  passwordFile?: string
}

/** null means no database: contact messages go to the JSONL file instead (decisions/0014). */
function databaseFromEnv(): DatabaseConfig | null {
  const url = process.env.DATABASE_URL || undefined
  if (!url && !process.env.PGHOST) return null
  return { url, passwordFile: process.env.PGPASSWORD_FILE || undefined }
}

export const env = {
  /** 127.0.0.1 locally; the Docker image sets 0.0.0.0. */
  host: process.env.HOST || '127.0.0.1',
  port: intFromEnv('PORT', 3000),
  logLevel: process.env.LOG_LEVEL || 'info',
  /** How long GitHub data is served before it is fetched again. */
  reposTtlMs: intFromEnv('REPOS_CACHE_TTL_SECONDS', 3600) * 1000,
  database: databaseFromEnv(),
  /** Where contact messages are appended (JSON Lines) when there's no database. */
  contactStorePath: process.env.CONTACT_STORE_PATH || 'data/messages.jsonl',
  /**
   * Number of reverse proxies in front of the API whose X-Forwarded-For entries are trusted:
   * nginx, plus ngrok for public traffic. Used for per-IP rate limiting (decisions/0011).
   */
  trustProxyHops: intFromEnv('TRUST_PROXY_HOPS', 2),
  githubToken: process.env.GITHUB_TOKEN || undefined,
}
