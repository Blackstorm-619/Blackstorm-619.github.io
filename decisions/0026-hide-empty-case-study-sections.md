# 0026: Hide empty case-study sections

- Date: 2026-12-30
- Status: Accepted. Supersedes in part 0020 (the "Coming soon" placeholders).

## Context
0020 had every drawer show all five sections, with a "Coming soon" tag where the config had no text, and an empty "Architecture diagram: coming soon" box. After 0024 and 0025, only three placeholders were left (Pathfinding's Hard Part and Trade-off, AP Market's Outcome), and the user asked for them to be hidden.

## Decision
- The drawer shows a section only if the config has its text. Architecture also shows when it has only a diagram.
- Visible sections are numbered without gaps (Pathfinding: 01 Hook, 02 Architecture, 03 Outcome).
- No diagram means no diagram box.
- The `.soon` and `.diagramEmpty` styles are removed.
- Adding text to the config later brings the section back with no other change.

## Alternatives rejected
- **Keeping fixed numbers (01–05) with gaps:** the numbers read as a sequence, and a gap looks like an error.

## Consequences
- A project with no case study at all shows only its header, stack, links and media. All five featured projects have one today.
- The music player still has its own "Spotify link coming soon" hint for a track without a link. Every track has one today, so it never shows.
