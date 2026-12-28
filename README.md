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

## Scripts

- `npm run dev` — local dev server
- `npm run build` — type check and build to `dist/`
- `npm run preview` — serve the production build locally
- `npm test` — unit tests (Vitest)

## Structure

- `src/game/` — pure game logic (no Three.js): movement math and tests
- `src/render/` — Three.js scene, world, character, camera, target marker
- `src/input/` — mouse and touch input (ground raycasting)
- `src/main.ts` — wires everything together and runs the game loop
- `docs/` — roadmap, workflow and tickets
