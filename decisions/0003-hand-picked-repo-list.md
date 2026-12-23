# 0003: Featured repos are a hand-picked list in config

- Date: 2026-12-22
- Status: Accepted

## Context
The GitHub account has 9 public repos, including a profile README repo, a fork and an empty duplicate. Showing all of them would include ones that aren't portfolio pieces.

## Decision
`web/portfolio.config.ts` lists the repos to feature, in display order. Each entry can override the description shown on the site. The first list is: feedrank, pathfinding-visualizer, Motiverse_video_query, LLM_from_scratch_solo, flask-ecommerce-app, Chatbots-.

Left out: `Blackstorm-619` (profile README), `Vehicle_Ai_agents` (fork), `LLM_from_scratch` (no language or description).

## Consequences
- Full control over order and wording.
- A new repo only appears after it's added to the config and the site is rebuilt.
