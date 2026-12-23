// GET /api/repos: featured repos from GitHub, cached in memory (decisions/0012).
//
// - Fresh data is served for `ttlMs`, then refetched on the next request.
// - Concurrent requests share one in-flight GitHub fetch.
// - If GitHub fails, the last good copy is served with `source: "stale"`, and GitHub is not
//   retried for `retryAfterFailureMs`, so an outage doesn't turn into a request per visitor.
// - With no copy at all, the route returns 503 and the frontend falls back to its snapshot.

import type { FastifyPluginAsync } from 'fastify'
import type { ApiError, Repo, ReposResponse } from '../../../shared/types.ts'

export interface ReposRouteOptions {
  fetchRepos: () => Promise<Repo[]>
  ttlMs: number
  retryAfterFailureMs?: number
  now?: () => number
}

interface CacheEntry {
  repos: Repo[]
  fetchedAt: number
}

export const reposRoutes: FastifyPluginAsync<ReposRouteOptions> = async (app, opts) => {
  const now = opts.now ?? Date.now
  const retryAfterFailureMs = opts.retryAfterFailureMs ?? 60_000
  let cache: CacheEntry | null = null
  let lastFailureAt = -Infinity
  let inFlight: Promise<CacheEntry> | null = null

  function refresh(): Promise<CacheEntry> {
    inFlight ??= opts
      .fetchRepos()
      .then((repos) => {
        cache = { repos, fetchedAt: now() }
        return cache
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

    if (current) return send(current, 'stale')
    const body: ApiError = { error: 'Projects are unavailable right now. Please try again later.' }
    return reply.code(503).header('Cache-Control', 'no-store').send(body)

    function send(entry: CacheEntry, source: ReposResponse['source']) {
      const body: ReposResponse = { repos: entry.repos, fetchedAt: new Date(entry.fetchedAt).toISOString(), source }
      // Browsers and nginx may reuse a fresh answer briefly; a stale one must not be cached.
      return reply.header('Cache-Control', source === 'github' ? 'public, max-age=300' : 'no-store').send(body)
    }
  })
}
