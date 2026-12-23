# 0007: Run the fetch script with Node's built-in TypeScript support

- Date: 2026-12-22
- Status: Accepted

## Context
`scripts/fetch-repos.ts` imports `portfolio.config.ts`, which the React app also imports. It needs to run as TypeScript before the build. On this machine Node's `fetch` also timed out reaching `api.github.com` over IPv6, while IPv4 worked.

## Decision
- Run it with plain `node scripts/fetch-repos.ts`. Node 22.18+ strips types natively, so there's no `tsx` or `ts-node` dependency. The config and script use only erasable TS syntax (no enums or namespaces), which `erasableSyntaxOnly` in the tsconfigs enforces.
- The script calls `dns.setDefaultResultOrder('ipv4first')` before fetching.
- `tsconfig.node.json` includes `portfolio.config.ts` and `scripts/`, so `tsc -b` type-checks them.

## Consequences
- The Docker build stage must use a Node version with type stripping. `node:lts-alpine` qualifies.
- Imports between these files must use explicit `.ts` extensions.
