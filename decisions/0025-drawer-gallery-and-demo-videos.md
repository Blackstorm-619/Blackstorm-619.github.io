# 0025: Drawer gallery and demo videos

- Date: 2026-12-30
- Status: Accepted. Extends 0020 and 0024 (the drawer's media slot); replaces 0024's animated WebP demos.

## Context
The project repos have more screenshots than the one `preview` per project, and three demos: GIFs for Pathfinding and Motiverse (Motiverse also has the same demo as an MP4), and a 30-second WebM for FeedRank. The drawer had one media slot. The two demos shipped in 0024 as animated WebP were 0.9 and 1.6 MB.

## Decision
- **`caseStudy.gallery`:** an optional list of extra `{ src, alt }` screenshots. The drawer (`MediaGallery.tsx`) shows one large item and, when there's more than one, a sideways-scrolling strip of 16:10 thumbnails below it. Clicking a thumbnail shows it in the large slot. Order: demo, `preview`, then the gallery. The hover card still shows only `preview`.
- **`caseStudy.demo` is a video:** MP4 (H.264, at most 960px wide, 30 fps, no audio, `+faststart`), encoded with ffmpeg from the README's GIF or video. Each is 170–300 KB, against 0.9–1.6 MB as animated WebP. The `<video>` is muted, loops, has controls, and uses `preview` as its poster and thumbnail. It autoplays unless the visitor prefers reduced motion; then it doesn't preload either, and shows the poster until played.
- **Which screenshots:** dark-theme ones where a repo has both themes. FeedRank's rank-change and score-drawer shots exist only in the light theme and are used anyway, because they show the ranking at work. Near-duplicates (FeedRank's dark feed, the light copies of the GPT-2 shots) and FeedRank's tall mobile shot are left out. FeedRank's demo is used even though its README notes the user names in it predate the screenshots.
- **Image processing:** as in 0024: 16:10 crops, WebP at quality 82, at most 1280px wide, browser chrome cropped out. Pathfinding's desktop-app shot is a window narrower than 16:10, so it's centred on a `#050507` background instead of being cropped.

## Alternatives rejected
- **Keeping animated WebP:** 3–5× larger than the MP4s, no pause control, and the reduced-motion fallback needed a `<picture>` source per item.
- **A lightbox or full-screen viewer:** more code and focus handling inside an already modal drawer; the drawer's slot is already about 590px wide.
- **Stacking every screenshot in the drawer:** pushes the case-study text far down.
- **Hotlinking media from raw.githubusercontent.com:** same reasons as 0024.

## Consequences
- Adding a screenshot is a config entry plus a file in `web/public/projects/`; nothing else changes.
- Safari and iOS play H.264 MP4 inline only when it's muted and has `playsInline`, which these do.
- A light-theme screenshot stands out on the dark site; replace FeedRank's if the repo gets dark versions.
