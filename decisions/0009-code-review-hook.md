# 0009: Automatic code review when a file changes

- Date: 2026-12-23
- Status: Accepted

## Context
The user wants every changed code file reviewed by a subagent with good review practices. This applies to both Claude's edits and the user's own saves. The pieces live in the Claude Code workspace (`claude demo/.claude/`), not in this repo.

Constraints from the Claude Code hooks docs:
- `FileChanged` watches only exact file paths (no globs or folders).
- It can run only `command`, `http` or `mcp_tool` hooks, not `agent`.
- No hook can launch a subagent inside the running session.

## Decision
- **Reviewer:** `.claude/agents/code-reviewer.md` (Sonnet). It has read-only tools (Read, Grep, Glob) and no shell, and its instructions encode this project's conventions. Every finding must name a concrete failure scenario. Severities are `blocker`, `should-fix` and `nit`.
- **Hook script:** `.claude/hooks/review-on-change.mjs`
  - `watch` mode runs on SessionStart, CwdChanged and FileChanged. It returns `watchPaths` listing the code files under `projects/` (skipping `.env*`, lockfiles, `repos.json`, docs, `node_modules` and `dist`). The list is rebuilt on each event so new files get picked up.
  - `review` mode runs on FileChanged as an async `asyncRewake` hook. It waits 15 s for saves to settle and allows one review per file at a time. It passes the git diff, oxlint and `tsc -b` output into the prompt, then runs `claude -p --agent code-reviewer` headless with `--allowedTools Read,Grep,Glob`.
  - The report is saved to `.claude/reviews/<path>.md`. The hook exits 2, waking the main session with the findings, only when there's a `blocker` or `should-fix` finding.

## Consequences
- Each review costs one Sonnet run of about 30 s. Rapid saves are batched by the debounce.
- A new file is only watched after some other watched file changes, the working directory changes, or a new session starts.
- Fixing findings changes the file, which triggers another review. Reviews with only nits, or no findings, stay silent, so this loop settles.
- First real catch (2026-12-23): `homepage` from GitHub went into an `href` without a scheme check. It's now validated in `fetch-repos.ts`.
