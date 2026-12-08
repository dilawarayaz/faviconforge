# FaviconForge — Favicon Generator & Icon Studio

Design a favicon for your website in seconds — draw it pixel by pixel, stamp a letter or emoji, or import any image. Preview it in a real browser tab, then export a proper multi-size `.ico` file and PNGs. Free, no sign-up, 100% client-side.

**Live demo:** https://faviconforge-dilawars-projects-825d5766.vercel.app/

## What it does

- **Pixel editor** — draw on a 16×16 or 32×32 grid with pencil, eraser, flood fill and eyedropper tools, plus undo, clear, mirror and rotate. Right-click erases. Your design autosaves in the browser.
- **One-click quick start** — 6 built-in presets (Heart, Star, Bolt, Rocket, Smiley, Check), a letter-icon maker (any A–Z / 0–9 glyph on a custom background, from a built-in 5×7 pixel font), and an emoji stamp that rasterizes any emoji onto the grid.
- **Import any image** — upload a logo or photo and it is shrunk onto the grid so you can refine it pixel by pixel.
- **Live previews that tell the truth** — a fake browser-tab mockup, every size from 16 to 64 px, light and dark backgrounds, and a bookmark-bar row, so you can see whether the icon still reads at 16 px.
- **Real exports** — download a genuine multi-size `favicon.ico` (16 + 32 + 48 px PNGs embedded in one ICO file, built byte-by-byte in the browser), PNGs at 16/32/48/180/512 px, and a copyable HTML snippet for your site's `<head>`.
- **Design stats** — pixels filled, colours used, and a per-colour breakdown.
- **Private by design** — everything runs in the browser; your icon is never uploaded.

## How developers use it

- **Ship a favicon with a new site** — design it here in a minute instead of opening Figma or Photoshop.
- **Fix a blurry tab icon** — the 16 px tab preview shows immediately whether a logo is too detailed to read.
- **Match a brand colour** — pick the exact hex, stamp a letter, export the ICO and drop it in the site root.

## How to use a favicon

1. Design it here — keep it simple: at 16×16 px, bold shapes read best.
2. Download `favicon.ico` and place it in your website's root folder, plus the PNGs if you want an Apple touch icon.
3. Paste the HTML snippet into the `<head>` of your pages, then hard-refresh (Ctrl+Shift+R) — browsers cache favicons aggressively.

## Tech stack

- **Next.js 14** (App Router) + **React 18**
- **TypeScript**
- **Tailwind CSS**
- Fully client-side — no API keys, no backend, no database

## Run it locally

```bash
npm install
npm run build
npm start
```

Then open http://localhost:3000.

## Tests

The core library (`lib/favicon.ts` — pixel font, presets, flood fill, ICO builder) has unit tests in `test-lib.mts`:

```bash
npx tsc test-lib.mts --module nodenext --target es2020 --outDir /tmp/ff-test
node /tmp/ff-test/test-lib.mjs
```
