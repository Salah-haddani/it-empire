# T-021: Movement that feels good
Status: Todo
Suggested model: DeepSeek Flash

## Goal
Walking should be a pleasure.

Read docs/ART.md first.

## Scope
- Smooth paths: 8 directions without cutting corners, then remove unneeded waypoints with line of sight.
- Acceleration, deceleration and smooth turning; run on long distances.
- Animated click marker (pulsing ring) and dotted path preview.
- Small dust puffs at the feet (pooled).
- WASD / arrow keys as an alternative.

## Out of scope
Jumping, physics engine.

## Rules
- Pure logic stays in `src/game/` with tests.
- Do not break saves or existing features.

## Acceptance criteria
- [ ] Never passes through blocked cells (unit tests)
- [ ] Stops exactly on target
- [ ] Works with mouse and touch
- [ ] `npm run build` and `npm test` pass
- [ ] Developer checked it on a phone and saved a screenshot in docs/screenshots/
