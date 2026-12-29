# T-025: Game HUD and panels
Status: Todo
Suggested model: GLM-5.3

## Goal
UI that looks like a game, not a web form.

Read docs/ART.md first.

## Developer prepares
Choose one free font (OFL) and put it in `public/fonts/`.

## Scope
- Top bar: coins with icon and count-up. Bottom dock: Build, Shop, Map, Settings with SVG icons.
- Restyled station card: lesson, then quiz, big answer buttons, clear right/wrong states.
- Shop with 3D or image previews of skins.
- Only one panel open at a time. Fix the current bug where Build and Shop can both be open.
- Keyboard support, focus states, safe-area insets, portrait and landscape.

## Out of scope
UI framework.

## Rules
- Pure logic stays in `src/game/` with tests.
- Do not break saves or existing features.

## Acceptance criteria
- [ ] Usable at 360 px width
- [ ] Opening any panel closes the others (test)
- [ ] Works with mouse and touch
- [ ] `npm run build` and `npm test` pass
- [ ] Developer checked it on a phone and saved a screenshot in docs/screenshots/
