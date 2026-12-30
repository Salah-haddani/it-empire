# T-024: Beautiful building
Status: Done
Suggested model: DeepSeek Flash

## Goal
Building should feel like growing an empire.

Read docs/ART.md first.

## Scope
- Replace boxes and walls with stylized models: IT box as a small server house with blinking lights; walls that connect to their neighbours.
- Ghost preview on hover or first tap, green if valid, red if not; second tap confirms on touch.
- Drop-in squash animation with dust; shrink on removal.
- Name labels floating above named buildings.

## Out of scope
New building types or prices.

## Rules
- Pure logic stays in `src/game/` with tests.
- Do not break saves or existing features.

## Acceptance criteria
- [x] Invalid reasons are shown
- [x] Old saved buildings render with the new models
- [x] Works with mouse and touch
- [x] `npm run build` and `npm test` pass
- [ ] Developer checked it on a phone and saved a screenshot in docs/screenshots/
