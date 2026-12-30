# 0024: Project content from the READMEs, and Chatbots removed

- Date: 2026-12-30
- Status: Accepted. Supersedes in part 0020 (where case-study text comes from, and the Motiverse and Chatbots rows).

## Context
The user upgraded the five featured repos on GitHub (pushed 2026-12-26 to 27). Each now has a full README with screenshots, results and design notes, and the profile README lists four featured projects in a new order. Some resume-based case-study text no longer matched: the FeedRank README calls it "a portfolio and demo project, not a production social network" and gives no throughput figure, and the e-commerce app is now "AP Market", with a React frontend instead of a Bootstrap 4 one. The user also asked to drop the Chatbots repo from the site.

## Decision
- **Source of case-study text:** each project's own README (and the profile README for titles and order). The resume no longer counts as a source. Claims the README doesn't support are dropped: FeedRank's "production-grade" and "10× throughput", and the e-commerce app's Bootstrap 4 and Amazon-style purchase flow. A section the README doesn't cover stays unset and shows "Coming soon" (Pathfinding's hard part and trade-off, AP Market's outcome).
- **Order and titles:** follow the profile README's Featured Projects: Motiverse Video Query, GPT-2 from Scratch, FeedRank, Pathfinding Visualizer, then AP Market (`flask-ecommerce-app`).
- **Motiverse** gets a full case study, so every featured project now has one.
- **Chatbots-** is removed from `featuredRepos`, and so from the snapshot `repos.json` on the next fetch.
- **Previews:** one screenshot per project, taken from the README's images, cropped to the 16:10 frame the row preview and drawer use, and saved as WebP (1280×800 max, quality 82) in `web/public/projects/<slug>.webp`. Dark-theme shots are preferred, to match the site. Browser chrome (tabs, address bar) is cropped out. The originals are not committed.

## Alternatives rejected
- **Keeping the resume metrics alongside the README:** the two disagree in places, and the README is what a visitor reaches from the GitHub link.
- **Animated GIF/WebP previews from the READMEs' demo GIFs:** larger files for a hover card, and the drawer shows one image anyway.
- **Hotlinking the README images from raw.githubusercontent.com:** a rename in a repo would break the site, and the sizes don't fit the 16:10 slot.

## Consequences
- When a README changes, the config text has to be updated by hand; nothing checks they agree.
- Architecture diagrams are still unset. The READMEs have Mermaid sources that could be copied into `web/diagrams/` later.

## Note, 2026-12-30: diagrams and demo GIFs
- **Diagrams:** each project's architecture flowchart (the first Mermaid block in its README) is in `web/diagrams/<slug>.mmd`, rendered to `public/diagrams/<slug>.svg`. The sequence and ER diagrams are left out: the drawer has one diagram slot, under Architecture. The text is unchanged, but FeedRank, Pathfinding and AP Market are drawn top-to-bottom (`flowchart TB`, was `LR`). Left-to-right, they were about 1,500px wide and shrank to roughly 6px text in the ~590px drawer.
- **Theme:** `web/diagrams/mermaid.config.json` uses the site's colours (dark surface, cyan borders) and a system font stack, since an SVG shown with `<img>` can't load the page's Inter. `useMaxWidth: false` gives each SVG its real width and height, and the drawer shows it at natural size (`width: auto; max-width: 100%`), so tall diagrams aren't enlarged.
- **Rendering** needs a browser: the Mermaid CLI's own Chromium download is skipped (`PUPPETEER_SKIP_DOWNLOAD=1`), and `-p` points it at a puppeteer config file such as `{"executablePath": "C:/Program Files/Google/Chrome/Application/chrome.exe"}`.
- **Demo GIFs** (replaced by MP4 videos in 0025): Pathfinding Visualizer and Motiverse Video Query have demo GIFs in their READMEs, converted to animated WebP (quality 72, same size and timing: 0.9 and 1.6 MB, from 1.2 and 3.7 MB) as `public/projects/<slug>-demo.webp`. A new optional `caseStudy.demo` field puts the animation in the drawer's media slot. The hover card keeps the still `preview`, and so does the drawer under `prefers-reduced-motion` (a `<picture>` source). FeedRank's demo is a video whose user names no longer match the app (its README says so), so it isn't used.
