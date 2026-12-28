# T-001: Map, character, click to move
Status: Todo

## Goal
The player clicks or taps the ground and the character walks there.

## Scope
- Set up Vite + TypeScript (strict) + Three.js + Vitest in this folder.
  Keep the existing AGENTS.md and docs/.
- Flat 20x20 ground with a visible grid.
- Character made of simple shapes (capsule or box) with a visible front.
- Fixed angled camera that follows the character.
- Click or tap the ground (raycast): character turns and walks there at a
  constant speed, independent of frame rate. A new click changes the target.
- A small marker shows the target.
- Canvas fills the window and handles resize.
- Movement math in `src/game/movement.ts` (no Three.js), with unit tests.
- Add a `.gitignore`.

## Out of scope
Obstacles, pathfinding, building, stations, coins, models, PWA, backend.

## Acceptance criteria
- [ ] Works with mouse and with touch
- [ ] Character stops exactly on the target, no jitter
- [ ] Clicks outside the ground do nothing
- [ ] `npm run build` and `npm test` pass
- [ ] README explains how to run it
