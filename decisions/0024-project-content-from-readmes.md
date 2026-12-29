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
