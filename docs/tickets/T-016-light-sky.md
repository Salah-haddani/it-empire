# T-016: Lighting, sky and atmosphere
Status: Todo
Suggested model: GLM-5.3

## Goal
The first screenshot should feel warm and deep.

Read docs/ART.md first.

## Scope
- Gradient sky dome (small shader) with the three sky colors.
- Warm directional sun with soft shadows (PCFSoft, shadow box fitted to the map) plus cool hemisphere fill.
- Light distance fog matching the horizon color.
- Slowly drifting low-poly clouds below and around the map (instanced).
- Shadows off on `low` quality.

## Out of scope
Post-processing bloom, day/night cycle.

## Rules
- Pure logic stays in `src/game/` with tests.
- Do not break saves or existing features.

## Acceptance criteria
- [ ] Character and objects cast clean shadows with no flicker or stripes
- [ ] Clouds move slowly; disabled motion if reduced motion
- [ ] Works with mouse and touch
- [ ] `npm run build` and `npm test` pass
- [ ] Developer checked it on a phone and saved a screenshot in docs/screenshots/
