// Shared shapes for the site's data. In Phase 3 these move to shared/ so the API can use them too.

/** One repo as stored in src/data/repos.json (written by scripts/fetch-repos.ts). */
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
