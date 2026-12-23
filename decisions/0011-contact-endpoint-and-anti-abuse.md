# 0011: Contact endpoint, storage, anti-spam, and the localhost-only port 8088

- Date: 2026-12-23
- Status: Accepted. Changes the web port given in 0004 (8080 → 8088, bound to 127.0.0.1). The JSONL storage in Docker is superseded by [0014](0014-postgres-driver-migrations-secrets.md) (PostgreSQL); the rest stands.

## Context
Phase 3 adds `POST /api/contact` and a form on the site. The site is public through ngrok, so the endpoint will get spam and abuse. There is no database until Phase 4. Messages contain personal data (names and email addresses).

## Decision
- **Storage:** a JSON Lines file, `data/messages.jsonl`, written with file mode 0600 to the named Docker volume `api-data`. It isn't in git or in any image (`.gitignore` and `.dockerignore` both exclude `api/data`). Storage sits behind a small `MessageStore` interface, so Phase 4 can swap in PostgreSQL without changing the route. Logs record only the message id, never the content.
- **Validation:** a strict JSON schema (`additionalProperties: false`, length limits from `shared/contact.ts`, simple email pattern). Values are trimmed and checked again. The body limit is 16 KB in Fastify and 32 KB in nginx.
- **Anti-spam:**
  - A hidden honeypot field, `website`. If it's filled in, the server answers 202 as if the message was accepted and drops it, so bots get no signal.
  - A per-IP rate limit (`@fastify/rate-limit`) of 5 messages per hour, on this route only.
- **Client IP:** Fastify trusts exactly **2 proxy hops** (`TRUST_PROXY_HOPS`, from ngrok then nginx). It takes the client IP from the right side of `X-Forwarded-For`, so a forged header from the client is ignored. Verified: a spoofed `6.6.6.6` was ignored and the real address was used.
- **Port:** the code review found that publishing nginx on `0.0.0.0` let LAN clients reach it with only one proxy hop. They could forge `X-Forwarded-For` and get around the rate limit. The `web` service is now published on **`127.0.0.1` only**. The port is **8088**, because 8080 on this PC belongs to the Windows service *NI Application Web Server* (`NIApplicationWebServer`, auto-start). That service isn't ours and is left alone. So every outside request goes through ngrok, which makes 2 hops.

## Consequences
- The site's local address is now `http://localhost:8088`. The public URL is unchanged.
- The rate limit is held in memory, so it resets when the api restarts. That's fine with one instance. It should move to the database or Redis if there are ever more instances.
- Nobody is notified of new messages yet. Read them with `docker compose exec api cat data/messages.jsonl`. Phase 4 moves them into PostgreSQL. Email notifications would be a separate decision.
- If the proxy chain changes (for example ngrok is removed), `TRUST_PROXY_HOPS` must change to match.
