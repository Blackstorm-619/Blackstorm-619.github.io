// Builds the Fastify app. Dependencies are passed in so tests can use fakes (test/app.test.ts);
// server.ts wires the real ones.

import rateLimit from '@fastify/rate-limit'
import Fastify, { type FastifyError, type FastifyInstance, type FastifyServerOptions } from 'fastify'
import type { ApiError, Repo } from '../../shared/types.ts'
import { contactRoutes } from './routes/contact.ts'
import { reposRoutes, type ReposCacheStore } from './routes/repos.ts'
import type { MessageStore } from './store.ts'

export interface AppOptions {
  fetchRepos: () => Promise<Repo[]>
  reposTtlMs: number
  /** Keeps the last good repos across restarts (PostgreSQL). Optional. */
  reposCache?: ReposCacheStore
  store: MessageStore
  /** Per-IP limit for POST /api/contact. */
  contactRateLimit?: { max: number; timeWindow: number | string }
  /** Number of trusted proxy hops (see config.ts), or false. */
  trustProxy?: number | false
  logger?: FastifyServerOptions['logger']
  now?: () => number
}

export async function buildApp(options: AppOptions): Promise<FastifyInstance> {
  const app = Fastify({
    logger: options.logger ?? false,
    // Trust only the first N hops: request.ip is then the client as seen by the outermost proxy,
    // and an X-Forwarded-For header sent by the client itself can't spoof it.
    trustProxy: options.trustProxy ? (_address: string, hop: number) => hop < (options.trustProxy as number) : false,
    // The largest valid contact message is about 6 KB of JSON.
    bodyLimit: 16 * 1024,
  })

  // Every error leaves the API as { error: string }. 5xx details are logged, never sent.
  app.setErrorHandler((error: FastifyError, request, reply) => {
    const status = error.statusCode && error.statusCode >= 400 && error.statusCode < 600 ? error.statusCode : 500
    if (status >= 500) request.log.error({ err: error }, 'request failed')
    const body: ApiError = { error: status >= 500 ? 'Something went wrong. Please try again later.' : error.message }
    return reply.code(status).send(body)
  })
  app.setNotFoundHandler((_request, reply) => {
    const body: ApiError = { error: 'Not found' }
    return reply.code(404).send(body)
  })

  // Limits apply only to routes that opt in (POST /api/contact).
  await app.register(rateLimit, { global: false })

  app.get('/api/health', async () => ({ status: 'ok' }))
  await app.register(reposRoutes, {
    fetchRepos: options.fetchRepos,
    ttlMs: options.reposTtlMs,
    now: options.now,
    persisted: options.reposCache,
  })
  await app.register(contactRoutes, {
    store: options.store,
    rateLimit: options.contactRateLimit ?? { max: 5, timeWindow: '1 hour' },
  })

  return app
}
