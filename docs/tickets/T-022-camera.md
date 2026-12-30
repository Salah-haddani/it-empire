# T-022: Cinematic camera
Status: Done
Suggested model: DeepSeek Flash

## Goal
A camera that frames the world well.

Read docs/ART.md first.

## Scope
- Damped follow with slight look-ahead; eased zoom and rotation.
- Intro flyover on load, skippable by tap.
- Gentle push-in when a station opens, then return.
- Fade or hide objects that block the view of the character.

## Out of scope
Free-fly camera.

## Rules
- Pure logic stays in `src/game/` with tests.
- Do not break saves or existing features.

## Acceptance criteria
- [x] No jitter at any frame rate
- [x] Reduced motion disables flyover
- [x] Works with mouse and touch
- [x] `npm run build` and `npm test` pass
- [ ] Developer checked it on a phone and saved a screenshot in docs/screenshots/
