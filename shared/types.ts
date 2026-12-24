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

/** An image or SVG in web/public/, given as a site-root path ("/diagrams/feedrank.svg"). */
export interface MediaRef {
  src: string
  /** Describes the picture for screen readers. Required: every preview and diagram needs one. */
  alt: string
}

/**
 * Case study shown in a project's drawer (decisions/0020). Every text section is optional:
 * a missing one shows "Coming soon". Only facts the owner wrote (resume, README) go here.
 */
export interface CaseStudy {
  hook?: string
  hardPart?: string
  architecture?: string
  tradeOff?: string
  outcome?: string
  /** Tech tags for the project row, preview card and drawer. */
  stack: string[]
  /** Screenshot or GIF for the hover preview and the drawer's media slot. Without one, the hover shows a
   * text-style card and the drawer shows no media box. */
  preview?: MediaRef
  /** Architecture diagram, pre-rendered from web/diagrams/<name>.mmd. Without one, an empty slot is shown. */
  diagram?: MediaRef
}

/** An entry in the featured-repo list of portfolio.config.ts. */
export interface FeaturedRepo {
  /** Repo name on GitHub, exactly as in the URL. */
  name: string
  /** Shown instead of the GitHub description, if set. */
  description?: string
  /** Display name, e.g. "FeedRank". Defaults to the repo name with _ and - as spaces. */
  title?: string
  /** Shown in the project's drawer. Every project has a drawer; without this, its sections say "Coming soon". */
  caseStudy?: CaseStudy
}

export interface ContactLink {
  label: string
  url: string
}

/** A bullet on an Experience slide: plain text, or text that links somewhere (repo, profile). */
export type ExperiencePoint = string | { text: string; url: string }

/** One slide of the Experience section: a job, or a group such as positions or achievements. */
export interface ExperienceEntry {
  /** Slide title: the role, or the group's name. */
  role: string
  /** Compact label for the timeline on narrow screens, e.g. "Tayog". Defaults to `role`. */
  shortTitle?: string
  /** Organisation, for jobs. Leave out when there isn't one. */
  org?: string
  /** Short tag shown next to (or instead of) the organisation, e.g. "Drop year". */
  label?: string
  /** Shown as written, e.g. "Aug 2025" or "2022". Leave out when there are no dates. */
  start?: string
  /** Shown as written, e.g. "Dec 2025" or "Present". */
  end?: string
  highlights: ExperiencePoint[]
}

export interface InterestGroup {
  /** Tab label, e.g. "Music". */
  group: string
  items: { title: string; /** Optional one-line comment. */ note?: string }[]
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
  experience?: ExperienceEntry[]
  interests?: InterestGroup[]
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
