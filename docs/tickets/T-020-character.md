# T-020: Animated character
Status: Done
Suggested model: GLM-5.3

## Goal
A character the player likes.

Read docs/ART.md first.

## Developer prepares
KayKit Adventurers from T-017.

## Scope
- Replace the capsule with a rigged character.
- Animation state machine: idle, walk, run, cheer, interact, with 0.15 s crossfades.
- Match animation speed to movement to avoid foot sliding.
- Keep the four skins working: tint materials or use different characters, without sharing materials between clones.
- Soft blob shadow on `low` quality.

## Out of scope
Equipment, character creator.

## Rules
- Pure logic stays in `src/game/` with tests.
- Do not break saves or existing features.

## Acceptance criteria
- [x] Faces the movement direction
- [x] All owned skins still load and apply
- [x] Works with mouse and touch
- [x] `npm run build` and `npm test` pass
- [ ] Developer checked it on a phone and saved a screenshot in docs/screenshots/
