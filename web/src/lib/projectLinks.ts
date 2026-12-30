// Pure helpers for #slug project links. No import.meta.env or DOM: node:test and Node scripts import this.

/** The slug in a location hash ("#feedrank"), if it is one of `slugs` (exact match); otherwise null. */
export function parseProjectHash(hash: string, slugs: readonly string[]): string | null {
  const slug = hash.startsWith('#') ? hash.slice(1) : ''
  return slug && slugs.includes(slug) ? slug : null
}

/** Absolute link to a project: origin + deploy base path + #slug. */
export function projectLink(origin: string, base: string, slug: string): string {
  return origin.replace(/\/$/, '') + '/' + base.replace(/^\/+/, '') + '#' + slug
}
