# T-015: Visual foundation
Status: Todo
Suggested model: DeepSeek Flash

## Goal
Prepare the renderer so all later visuals look good and stay fast.

Read docs/ART.md first.

## Scope
- Create `src/render/theme.ts` with every color from docs/ART.md; remove hard-coded colors in `src/render/`.
- Renderer: antialias, SRGB output, ACESFilmic tone mapping, pixel ratio min(devicePixelRatio, 2).
- Add quality levels `low` / `high` (shadows, particles, pixel ratio), auto-picked, stored separately from the game save.
- Add a debug overlay with FPS, draw calls and triangles, shown only with `?debug`.
- Fix old `Status: Todo` lines in tickets T-001 to T-011.

## Out of scope
New models or gameplay.

## Rules
- Pure logic stays in `src/game/` with tests.
- Do not break saves or existing features.

## Acceptance criteria
- [ ] Overlay works with `?debug` and is hidden otherwise
- [ ] No hex colors in `src/render/` outside theme.ts
- [ ] Works with mouse and touch
- [ ] `npm run build` and `npm test` pass
- [ ] Developer checked it on a phone and saved a screenshot in docs/screenshots/
