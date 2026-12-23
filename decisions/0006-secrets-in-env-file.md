# 0006: Secrets live in an untracked .env file

- Date: 2026-12-22
- Status: Accepted. The committed `.env.example` is superseded by [0008](0008-docker-build-details.md).

## Context
The project needs an ngrok authtoken, optionally a GitHub token, and later database credentials. None of these may be committed.

## Decision
- Secrets go in `projects/.env`, which `.gitignore` excludes. `.env.example` lists the variable names with empty values and is committed.
- Docker Compose reads `.env` automatically.
- Claude Code is denied reading `.env` files (see `claude demo/.claude/settings.json`), so the user creates and fills in `.env` themselves.

## Consequences
- Tokens stay out of git and out of Claude's context.
- Setting up a new machine means copying `.env.example` to `.env` and filling it in by hand.
