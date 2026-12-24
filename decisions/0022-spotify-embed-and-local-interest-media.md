# 0022: Spotify iFrame API for music, local files for interest media

- Date: 2026-12-24
- Status: Accepted. Supersedes the "text only, no posters" rule for `interests` in 0020; the rest of 0020 stands.

## Context
Milestone 8 turns Interests into an interactive showcase: a music player with a vinyl shelf, looping poster frames for Movies, Anime and Games, and a figurine shelf for sports personalities. It needs a way to play the owner's songs and somewhere to keep album art, posters and figurine images. It must work on GitHub Pages (no backend, no secrets) and must never show a broken frame before the media is added.

## Decision
- **Music player:** Spotify's official iFrame API (`https://open.spotify.com/embed/iframe-api/v1`), one compact player (152px tall, at least 280px wide). No Web API key and no backend. Switching tracks calls `EmbedController.loadEntity()`. `playback_started` and `playback_update` (`isPaused`) drive the spinning record. The controller is destroyed on unmount.
- **Loaded lazily, and only when needed:** the script is added only when the player is within 300px of the viewport and at least one track has a `spotifyUrl`. Until then no request goes to Spotify. If the script fails to load, a message replaces the player.
- **Links in the config:** each track has an optional `spotifyUrl` (from Spotify's Share menu). The page turns it into a `spotify:track:<id>` URI. A track without one shows a placeholder panel ("Spotify link coming soon") instead of the player.
- **Images are local files** in `web/public/interests/` (`music/`, `movies/`, `anime/`, `games/`, `sports/`), written in the config as site-root paths and given the base path by `getInterests()` (like `resumeUrl`). Every image field is optional: until it is set, a styled placeholder is drawn (typographic sleeve, typographic poster, jersey standee with the number and a sport icon; no drawn faces).
- **Config shape:** `InterestGroup` is a union picked by `layout` (`music`, `posters`, `figurines`), each with its own item type (`MusicItem`, `PosterItem`, `FigurineItem`). Nothing is hard-coded in components.

## Alternatives rejected
- **Spotify Web API (search, previews):** needs a client id and a token exchange, so a backend or an exposed secret.
- **Plain `<iframe>` embeds per track:** three iframes, three loads, and no playback events for the record.
- **Hot-linking posters or covers from other sites:** can break or change at any time, and sends visitors' requests to those sites.

## Consequences
- Once a Spotify link is set, visitors who scroll near Interests load Spotify's script and iframe (a third-party request, with Spotify's own cookies). Nothing loads before that.
- The iFrame API has no documented theme option. The compact player takes its colours from the album art, so it may not be fully dark.
- The owner adds images by hand (folder paths and sizes are in the config comments). Image rights are the owner's responsibility; using official artwork on a personal site is common, but the files should be resized and compressed.

## Update (2026-12-24, user request): dark player and stylised jerseys
- **Dark theme:** `createController` is called with `theme: 'dark'`. Spotify's iFrame API reference doesn't list `theme` for `createController` (only `uri`/`url`, `width`, `height`); it documents `theme` (value `dark`) only on the older `loadUri(uri, preferVideo, startAt, theme)`. So every track is also loaded with `loadUri(uri, false, 0, 'dark')`, falling back to `loadEntity` if `loadUri` is missing. The player is 152px tall and at most 520px wide, centred.
- **Jerseys:** until a figurine `avatar` is added, each placeholder is a stylised jersey drawn from a new optional `jersey` kit in the config (`cut`: tee or tank; `collar`: crew, v or scoop; `body`, `shoulders`, `trim`, `number`, `numberOutline` colours). Colourways and cuts only: no team logos, crests or sponsor wordmarks, and no athlete names in the component.

## Update (2026-12-24, user request): matching widths, track label, number-only jerseys
- The Spotify player (152px) and the thumbnail tray are the same width: one centred column, `min(100%, 420px)`, at least 280px for Spotify. The "Spotify link coming soon" panel has the same size as the player.
- A label under the cover shows the selected song's title and its status: "Now playing" (Spotify reports playback), "Paused" (played before, now paused) or "Selected".
- Jerseys show only the colourway, cut and number: the sport icons were removed, along with the `sport` field. `JerseyKit.collar` is now `crew` or `v` (the tank always has its own scoop neck).

## Update (2026-12-25, user request): tray and jersey proportions
- The thumbnail tray is 80px tall with 64px thumbnails tucked under its bottom rail, and the featured cover sits on its top rail; the "Now playing" label moved below the tray. Still `min(100%, 420px)` wide like the player; dark theme and spin-only-while-playing unchanged.
- Jersey numbers are about 23% smaller (`clamp(1.55rem, 3.9vw, 2.5rem)`), centred on the torso.
- Later the same day: the shared column (player and tray) widened to `min(100%, 640px)`, so the player reads as a wide, short strip and the tray is wider. The player stays 152px tall: Spotify's embed has fixed layouts (152px with cover art and buttons, 80px minimal), and in-between heights clip it.
- Later the same day: five more songs (8 in all), which fill the 640px tray at the full 64px thumbnail size. Covers converted like the first three (square 3000px originals scaled to 480×480 WebP, no cropping).
- Later the same day: both tray rails doubled to 10px (`--rail`); the lower rail sits about 7px lower (at 74% of the thumbnail height instead of 69%), and the tray is 84px tall so the selected thumbnail still clears the thicker top rail.
- Later the same day: the player switched to Spotify's 80px slim embed (the only height shorter than 152px; in-between heights clip) and the column widened to `min(100%, 760px)`, so the player is a long, low bar. The "link coming soon" panel follows at 80px. The lower rail is 13px thick (top rail stays 10px), and the thumbnails spread across the whole tray (`space-between`, 12px minimum gap).
- Later the same day: two more songs (10 in all). At 760px the thumbnails shrink slightly to about 62px to keep one row.

## Update (2026-12-25, user request): label under the tray removed
- The title + "Now playing / Paused / Selected" label under the tray is gone: the player and the lifted thumbnail already show which song is selected and whether it plays. The spin still runs only while playing. `MusicItem.note` is removed from `shared/types.ts` (it was only shown in that label, and no song had one); the config comment now says notes are for posters and Sports items.
- Jersey numbers sit higher, centred at about 51% of the shirt's height instead of 60%.
