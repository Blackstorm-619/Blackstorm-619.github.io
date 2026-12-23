// Shapes shared by web/ and api/ (see decisions/0010).
// Only erasable TypeScript here: this file runs under Node's type stripping.

/** One featured repo as shown on the site. */
export interface Repo {
  name: string
  description: string
  language: string | null
  stars: number
  topics: string[]
  homepage: string | null
  url: string
  updatedAt: string
}

/** An entry in the featured-repo list of portfolio.config.ts. */
export interface FeaturedRepo {
  /** Repo name on GitHub, exactly as in the URL. */
  name: string
  /** Shown instead of the GitHub description, if set. */
  description?: string
}

export interface ContactLink {
  label: string
  url: string
}

export interface PortfolioConfig {
  githubUser: string
  name: string
  title: string
  tagline: string
  /** Link to a resume (PDF or page). The hero shows a Resume button when set. */
  resumeUrl?: string
  about: string[]
  skills: { group: string; items: string[] }[]
  contact: ContactLink[]
  featuredRepos: FeaturedRepo[]
}

// --- API contract ---------------------------------------------------------------

/** GET /api/repos */
export interface ReposResponse {
  repos: Repo[]
  /** When the data was fetched from GitHub (ISO 8601). */
  fetchedAt: string
  /** `github`: fresh; `stale`: GitHub failed, so an older copy is served. */
  source: 'github' | 'stale'
}

/** POST /api/contact request body. */
export interface ContactRequest {
  name: string
  email: string
  message: string
  /** Honeypot: hidden in the form, so it's empty unless a bot fills it in. */
  website?: string
}

/** POST /api/contact success response (202). */
export interface ContactResponse {
  ok: true
}

/** Body of every 4xx/5xx response from the API. */
export interface ApiError {
  error: string
}
