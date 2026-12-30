# T-019: Terrain and environment
Status: Done
Suggested model: GLM-5.3

## Goal
Turn the tiles into a living place.

Read docs/ART.md first.

## Developer prepares
Uses the nature pack from T-017.

## Scope
- Thick island sides (dirt then rock) tapering underneath.
- Animated water with a soft color wave; waterfalls at island edges.
- Instanced trees, rocks, grass tufts, flowers, placed from a fixed seed, never blocking paths or stations. Blocking props are part of the map data.
- Gentle wind sway, a few floating mini islands in the background.
- Grid lines visible only in build mode.

## Out of scope
Weather, animals.

## Rules
- Pure logic stays in `src/game/` with tests.
- Do not break saves or existing features.

## Acceptance criteria
- [x] No visible grid while walking
- [x] Under the draw call budget
- [x] Works with mouse and touch
- [x] `npm run build` and `npm test` pass
- [ ] Developer checked it on a phone and saved a screenshot in docs/screenshots/
