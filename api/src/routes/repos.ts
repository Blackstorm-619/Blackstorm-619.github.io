// GET /api/repos: featured repos from GitHub, cached in memory (decisions/0012).
//
// - Fresh data is served for `ttlMs`, then refetched on the next request.
// - Concurrent requests share one in-flight GitHub fetch.
// - If GitHub fails, the last good copy is served with `source: "stale"`, and GitHub is not
//   retried for `retryAfterFailureMs`, so an outage doesn't turn into a request per visitor.
// - With no copy at all, the route returns 503 and the frontend falls back to its snapshot.
// - With a `persisted` store (PostgreSQL, decisions/0014), the last good copy survives restarts:
//   it's loaded at startup and saved after each successful fetch. Store errors are logged, never
//   sent to visitors, because the in-memory cache still works without it.

import type { FastifyPluginAsync } from 'fastify'
import type { ApiError, Repo, ReposResponse } from '../../../shared/types.ts'

export interface ReposCacheEntry {
  repos: Repo[]
  /** Epoch milliseconds. */
  fetchedAt: number
}

export interface ReposCacheStore {
  load(): Promise<ReposCacheEntry | null>
  save(entry: ReposCacheEntry): Promise<void>
}

export interface ReposRouteOptions {
  fetchRepos: () => Promise<Repo[]>
  ttlMs: number
  retryAfterFailureMs?: number
  now?: () => number
  persisted?: ReposCacheStore
}

export const reposRoutes: FastifyPluginAsync<ReposRouteOptions> = async (app, opts) => {
  const now = opts.now ?? Date.now
  const retryAfterFailureMs = opts.retryAfterFailureMs ?? 60_000
  let cache: ReposCacheEntry | null = null
  let lastFailureAt = -Infinity
  let inFlight: Promise<ReposCacheEntry> | null = null

  // Not awaited, so a slow database can't hold up startup. Requests that arrive before it
  // finishes simply fetch from GitHub; a saved copy never replaces a newer one.
  if (opts.persisted) {
    const store = opts.persisted
    Promise.resolve()
      .then(() => store.load())
      .then((saved) => {
        if (saved && (cache === null || saved.fetchedAt > cache.fetchedAt)) cache = saved
      })
      .catch((err: unknown) => app.log.warn({ err }, 'could not load the saved repos cache'))
  }

  function refresh(): Promise<ReposCacheEntry> {
    inFlight ??= opts
      .fetchRepos()
      .then((repos) => {
        const entry = { repos, fetchedAt: now() }
        cache = entry
        // Not awaited, and isolated so even a synchronous throw can't fail the response or count
        // as a GitHub failure.
        if (opts.persisted) {
          const store = opts.persisted
          Promise.resolve()
            .then(() => store.save(entry))
            .catch((err: unknown) => app.log.warn({ err }, 'could not save the repos cache'))
        }
        return entry
      })
      .catch((err: unknown) => {
        lastFailureAt = now()
        throw err
      })
      .finally(() => {
        inFlight = null
      })
    return inFlight
  }

  app.get('/api/repos', async (request, reply) => {
    const current = cache
    const fresh = current !== null && now() - current.fetchedAt < opts.ttlMs
    if (fresh) return send(current, 'github')

    const recentlyFailed = now() - lastFailureAt < retryAfterFailureMs
    if (!recentlyFailed) {
      try {
        return send(await refresh(), 'github')
      } catch (err) {
        request.log.warn({ err }, 'GitHub fetch failed')
      }
    }

    // Read again: the saved copy may have finished loading while GitHub was being tried.
    const fallback = cache
    if (fallback) return send(fallback, 'stale')
    const body: ApiError = { error: 'Projects are unavailable right now. Please try again later.' }
    return reply.code(503).header('Cache-Control', 'no-store').send(body)

    function send(entry: ReposCacheEntry, source: ReposResponse['source']) {
      const body: ReposResponse = { repos: entry.repos, fetchedAt: new Date(entry.fetchedAt).toISOString(), source }
      // Browsers and nginx may reuse a fresh answer briefly; a stale one must not be cached.
      return reply.header('Cache-Control', source === 'github' ? 'public, max-age=300' : 'no-store').send(body)
    }
  })
}
