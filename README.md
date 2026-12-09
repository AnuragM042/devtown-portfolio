# Dev Town: Anurag Mishra's portfolio as a game

**▶ Play it: https://anuragm042.github.io/devtown-portfolio/**

![Walking through Dev Town: fast-travel to the Project Lab, a wild bug in the tall grass, then Quick view](docs/demo.gif)

A small top-down pixel-art town. Every building is a section of the portfolio:

| Building     | Opens                          | Deep link       |
|--------------|--------------------------------|-----------------|
| Home         | About me + résumé              | `/#about`       |
| Career Tower | Experience timeline + résumé   | `/#experience`  |
| Project Lab  | Projects with live/code links  | `/#projects`    |
| Skill Dojo   | Skills                         | `/#skills`      |
| Post Office  | Email, LinkedIn, GitHub        | `/#contact`     |
| (anywhere)   | Everything on one page         | `/#all`         |

Visitors who don't want to play have **Quick view** (top right, or `Q`), the
**Map** (`M`), which walks you to any building, and a "skip the game" link for
keyboard users. Recruiters can be sent straight to `/#experience`.

Controls: arrow keys / WASD to move, Space / Enter / E to talk, click or tap
anywhere to walk there. Phones get a d-pad and an A button.

**Day and night.** The town follows the browser's light/dark preference, live,
until a visitor presses the ☾/☀ button (or `T`); that choice is saved on the
device. At night the town darkens, windows light up and lamps glow by every
door, and the panels switch to a dark palette. `src/theme.js` holds the logic;
`index.html` applies the theme before first paint so it never flashes.

Wild critters (Bytebun, Pixfox, Sproutle) run around the square, the meadow
and the garden. Get close and they bolt; click one, or face it and press Space,
to meet it. With `prefers-reduced-motion` they stay still.

## Content

Every word a visitor reads lives in **`src/content.js`**, filled from the
13 Nov 2026 résumé (`public/resume.pdf`). Any string starting with `TODO` is
drawn with a dashed orange outline, so nothing unfinished slips through.

**Confidentiality:** the site describes client work without naming clients.
The résumé PDF in `public/` *does* name them, so check with your employer
before making this repo or the deployed site public.

## Run

```bash
npm install
npm run dev        # dev server
npm run build      # production build → dist/
npm run preview    # serve dist/ on :4174
npm test           # Playwright suite against the preview server
URL=https://anuragm042.github.io/devtown-portfolio/ npm test   # …or against the live site
```

First time running tests: `npx playwright install chromium`.

## Search engines and link previews

The game is a `<canvas>`, which search engines can't read. So at build time a
small Vite plugin (`vite.config.js` + `src/render-static.js`) writes the whole
portfolio into `index.html` as plain HTML from the same `content.js`, plus:

- Open Graph / Twitter tags with a 1200×630 preview image (`public/og.png`), so
  links shared on LinkedIn, WhatsApp or Slack show a card
- a canonical URL and schema.org `Person` structured data (name, title, links)

With JavaScript on, that page version is visually hidden (still read by screen
readers). With JavaScript off, it *is* the site.

Regenerate the images after changing content (with `npm run preview` running):

```bash
npm run og-image   # public/og.png
npm run demo-gif   # docs/demo.gif (needs Python + Pillow)
```

## Why it's fast

- **No images for the world.** Tiles, buildings and characters are drawn in
  code (`src/art.js`) into one offscreen canvas at startup. The only images
  are your photo (10 KB, loaded only when About opens) and the résumé (only on
  download).
- **No framework.** Plain JS modules: about 11 KB of gzipped JS.
- **Redraws only when something changes** (movement, water ripple), so it
  idles at near-zero CPU.
- No web fonts, no third-party scripts.

## Files

- `src/content.js`: all text, links and experience (edit this)
- `src/world.js`: town layout, buildings, signs, NPCs, collision, pathfinding
- `src/art.js`: pixel art drawn in code
- `src/ui.js`: dialog box, panels, map (real HTML, so it's accessible and crawlable)
- `src/main.js`: input, movement, camera, render loop
- `src/theme.js`: day/night: browser preference, the toggle, saved choice
- `tests/smoke.mjs`: Playwright suite: keyboard, mouse, touch, all panels, deep links, load timing

## Art and IP

All art here is original and drawn in code. The game borrows the *genre* of
classic top-down monster-trainer RPGs, but none of their characters, names or
assets, so unlike the 2024 portfolio it carries no Pokémon/Nintendo artwork.
