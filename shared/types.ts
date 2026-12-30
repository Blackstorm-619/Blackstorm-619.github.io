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
  /** Optional figure caption. Only written when the owner approves the text. */
  caption?: string
}

/**
 * Case study shown in a project's drawer (decisions/0020). Every text section is optional:
 * a missing one is hidden in the drawer (0026). Only facts the owner wrote (resume, README) go here.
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
  /** Demo video (.mp4) shown first in the drawer, with `preview` as its poster. Muted, looping, with controls;
   * it doesn't autoplay for visitors who prefer reduced motion. The hover card keeps the still `preview`. */
  demo?: MediaRef
  /** More screenshots for the drawer, after the demo and `preview`, picked from a thumbnail strip. */
  gallery?: MediaRef[]
  /** Architecture diagram, pre-rendered from web/diagrams/<name>.mmd. Without one, an empty slot is shown. */
  diagram?: MediaRef
}

/** An entry in the featured-repo list of portfolio.config.ts. */
export interface FeaturedRepo {
  /** Repo name on GitHub, exactly as in the URL. */
  name: string
  /** URL fragment for the project's link ("#feedrank"): lowercase letters, digits and hyphens. */
  slug: string
  /** One-line result shown in pencil on the project row (approved copy only). */
  result?: string
  /** Shown instead of the GitHub description, if set. */
  description?: string
  /** Display name, e.g. "FeedRank". Defaults to the repo name with _ and - as spaces. */
  title?: string
  /** Shown in the project's drawer. Every project has a drawer; without this, it has no case-study sections. */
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

/**
 * Interests (decisions/0020, 0022). Each group picks how it is shown with `layout`. Every media
 * field is optional: without it a styled placeholder is drawn. Image paths are site-root paths
 * to files in web/public/ ("/interests/..."); the base path is added when read (sitePath).
 */
export type InterestGroup =
  | { group: string; layout: 'music'; items: MusicItem[] }
  | { group: string; layout: 'posters'; items: PosterItem[] }
  | { group: string; layout: 'figurines'; items: FigurineItem[] }

/** A track on the vinyl shelf. */
export interface MusicItem {
  title: string
  /** Track link from Spotify's Share menu, e.g. https://open.spotify.com/track/<id>. Loads it in the player. */
  spotifyUrl?: string
  /** Album art (square), e.g. "/interests/music/water-fountain.webp". Shown uncropped. */
  cover?: string
}

/** A film, series or game in a looping poster frame. */
export interface PosterItem {
  title: string
  note?: string
  /** Poster (2:3), e.g. "/interests/movies/12th-fail.webp". Without one, a typographic poster is drawn. */
  poster?: string
}

/**
 * A stylised kit for the figurine placeholder: a cut and colours only, never logos or wordmarks.
 * Colours are CSS colours (data, like GitHub's language colours).
 */
export interface JerseyKit {
  /** tee: short sleeves (cricket, football); tank: sleeveless basketball top. */
  cut: 'tee' | 'tank'
  /** Tee neckline: round crew (default) or V-neck. The tank always has its own scoop neck. */
  collar?: 'crew' | 'v'
  body: string
  /** Sleeves and shoulders (raglan), if different from the body. */
  shoulders?: string
  /** Collar, cuffs, armholes and side stripes. */
  trim: string
  /** Number colour, and an optional outline around it. */
  number: string
  numberOutline?: string
}

/** A sports personality on the figurine shelf. */
export interface FigurineItem {
  title: string
  /** e.g. "King Kohli". */
  nickname?: string
  /** Jersey number, shown on the placeholder jersey, e.g. "18". */
  number?: string
  /** Colours and cut of the placeholder jersey (no logos or crests). Without it, a plain dark jersey. */
  jersey?: JerseyKit
  note?: string
  /** Transparent PNG or WebP, e.g. "/interests/sports/virat-kohli.webp". Shown uncropped. */
  avatar?: string
}

export interface PortfolioConfig {
  githubUser: string
  name: string
  title: string
  tagline: string
  /** The hero's two supporting lines (approved copy). Without it the hero shows `title` and `tagline`. */
  heroLines?: string[]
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
