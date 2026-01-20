# X Photo Page - Force Original Image Quality

A lightweight userscript that forces original-quality images (name=orig) on X / Twitter single-photo pages only, without impacting timeline performance.

---

## Features
- Automatically rewrites `pbs.twimg.com/media/*` URLs to use `name=orig`.
- Works on single-photo pages only:

  `https://x.com/<user>/status/<tweet_id>/photo/<index>`

- Automatically redirects direct media links:

  `https://pbs.twimg.com/media/XXXX?...` -> `name=orig`

- Rewrites:
  - `<img src>`
  - `<img srcset>`
  - `<a href>`
- Preserves existing format parameter (`jpg` / `png` / `webp`).
- Designed to avoid timeline slowdown by limiting scope.

---

## Why This Script Exists

On X (Twitter), image previews often use URLs such as:

```
https://pbs.twimg.com/media/XXXX?format=jpg&name=small
```

Even on photo pages, the platform frequently serves downscaled variants (small, medium, large, 4096x4096) instead of the original upload.

This script ensures that only on single-photo pages, all media requests are normalized to:

`name=orig`

while leaving timelines, lists, and search pages untouched.

---

## Scope and Performance

What it runs on:
- `/status/<id>/photo/<index>` pages
- Direct `pbs.twimg.com/media/*` links

What it does NOT touch:
- Home timeline
- User timelines
- Lists
- Search results
- Media grids

This strict scoping prevents unnecessary DOM scanning and avoids degrading infinite-scroll performance.

---

## Installation
1. Install a userscript manager:
   - Tampermonkey (Chrome, Edge)
   - Violentmonkey (Firefox, Chrome)
2. Create a new userscript and paste the script code.
3. Save and reload X / Twitter.

---

## How It Works (Technical Overview)
1. Direct media access:
   - If the current page is `pbs.twimg.com/media/*`, the script redirects to `name=orig`.
2. Photo page detection:
   - DOM rewriting logic runs only when the URL matches:

     `/status/<digits>/photo/<digits>`

3. Targeted DOM rewriting:
   - Rewrites `src`, `srcset`, and `href` attributes pointing to `pbs.twimg.com/media/*`.
   - Keeps existing format parameters intact.
4. MutationObserver (scoped):
   - Observes only incremental DOM changes on the photo page.
   - No global observers on timelines.

---

## Known Limitations
- Some protected, deleted, or restricted media may still return 403 or 404 even with `name=orig`.
- X may briefly reassign preview URLs before the observer normalizes them.
- This script does not add UI buttons (download / copy link).

These behaviors are server-side or platform-controlled and not script defects.

---

## License

MIT License

---

## Disclaimer

This script does not bypass access controls or authentication.
It only modifies client-side request parameters for publicly accessible media.

Use at your own discretion.
