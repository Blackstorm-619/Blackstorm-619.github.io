// POST /api/contact: validates and stores a contact message (decisions/0011).
//
// Spam and abuse defenses: strict JSON schema with length limits shared with the form,
// a small body limit (set in app.ts), per-IP rate limiting, and a honeypot field that is
// accepted with 202 but silently dropped.

import { randomUUID } from 'node:crypto'
import type { FastifyPluginAsync } from 'fastify'
import { CONTACT_LIMITS } from '../../../shared/contact.ts'
import type { ApiError, ContactRequest, ContactResponse } from '../../../shared/types.ts'
import type { MessageStore } from '../store.ts'

export interface ContactRouteOptions {
  store: MessageStore
  rateLimit: { max: number; timeWindow: number | string }
}

const bodySchema = {
  type: 'object',
  additionalProperties: false,
  required: ['name', 'email', 'message'],
  properties: {
    name: { type: 'string', minLength: CONTACT_LIMITS.name.min, maxLength: CONTACT_LIMITS.name.max },
    email: {
      type: 'string',
      minLength: CONTACT_LIMITS.email.min,
      maxLength: CONTACT_LIMITS.email.max,
      // Deliberately loose: one @, no spaces, a dot in the domain. Real checking is replying.
      pattern: '^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$',
    },
    message: { type: 'string', minLength: CONTACT_LIMITS.message.min, maxLength: CONTACT_LIMITS.message.max },
    website: { type: 'string', maxLength: 200 },
  },
} as const

export const contactRoutes: FastifyPluginAsync<ContactRouteOptions> = async (app, opts) => {
  app.post<{ Body: ContactRequest }>(
    '/api/contact',
    { schema: { body: bodySchema }, config: { rateLimit: opts.rateLimit } },
    async (request, reply) => {
      const accepted: ContactResponse = { ok: true }

      if (request.body.website) {
        request.log.info('contact: honeypot filled, message dropped')
        return reply.code(202).send(accepted)
      }

      // The schema checks raw lengths; whitespace-only input must not count.
      const name = request.body.name.trim()
      const email = request.body.email.trim()
      const message = request.body.message.trim()
      if (name.length < CONTACT_LIMITS.name.min || message.length < CONTACT_LIMITS.message.min) {
        const body: ApiError = { error: `Please enter your name and a message of at least ${CONTACT_LIMITS.message.min} characters.` }
        return reply.code(400).send(body)
      }

      const id = randomUUID()
      await opts.store.save({ id, receivedAt: new Date().toISOString(), name, email, message })
      // Log the id only: name, email and message are personal data.
      request.log.info({ contactId: id }, 'contact: message stored')
      return reply.code(202).send(accepted)
    },
  )
}
