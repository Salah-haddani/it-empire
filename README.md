# IT Empire (working title)

Gamified EdTech PWA. A player moves a character on a map, learns at stations,
earns coins, and spends them on buildings ("IT boxes") and skins.

## Requirements

- Node.js 20 or newer
- npm

## Run locally

```bash
npm install
npm run dev
```

Open the printed URL in a browser.

## Controls

- Click the ground with the mouse, or tap it on a touch screen, to move the character.
- Clicking or tapping elsewhere changes the destination.
- Clicks outside the ground are ignored.
- Camera: right-drag rotates, mouse wheel zooms, `Q`/`E` rotate, `+`/`-` zoom.
  On touch, drag with two fingers to rotate and pinch to zoom.
- Dragging on the ground does not move the character.

## Offline and install

The production build is an installable PWA. The build generates `dist/sw.js`,
which precaches the app shell and assets so the game opens offline after the
first online visit. The service worker is registered only in production builds.

To test it by hand:

1. Run `npm run build` and `npm run preview`.
2. Open the preview URL in Chrome, then check DevTools → Application → Manifest
   and Service Workers.
3. In DevTools → Network, switch to Offline and reload. The game should load and
   the character should still move on click/tap.
4. To install on a phone, the site must be served over HTTPS (after deploy). Use
   the browser's "Install app" option and confirm it works offline.

## Scripts

- `npm run dev` — local dev server
- `npm run build` — type check and build to `dist/`
- `npm run preview` — serve the production build locally
- `npm test` — unit tests (Vitest)

## Deploy

The game is served as Cloudflare Workers static assets from `dist/`
(configured in `wrangler.jsonc`).

First-time setup:

1. Push this repository to GitHub.
2. In the Cloudflare dashboard, go to **Workers & Pages** and choose
   **Create** → **Connect to Git** (Workers Builds).
3. Pick this repository and the `main` branch.
4. Set the build command to `npm run build` and the output directory to `dist`.
5. Save and deploy.

Every push to `main` triggers a new build and deploy automatically.

Live link: https://it-empire.web-site-test.workers.dev/

## Structure

- `src/game/` — pure game logic (no Three.js): movement math and tests
- `src/render/` — Three.js scene, world, character, camera, target marker
- `src/input/` — mouse and touch input (ground raycasting)
- `src/main.ts` — wires everything together and runs the game loop
- `src/pwa.ts` — registers the production service worker
- `public/` — web app manifest and app icons
- `docs/` — roadmap, workflow and tickets

