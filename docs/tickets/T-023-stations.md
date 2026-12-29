# T-023: Station landmarks
Status: Todo
Suggested model: GLM-5.3

## Goal
Each station is a place you want to visit, not a flat ring.

Read docs/ART.md first.

## Scope
- Hardware: workshop with giant chip and spinning fan. Software: tower with floating screens. Networks: antenna with pulses travelling between nodes.
- Build them from pack models and simple primitives, in their accent colors.
- Floating label and icon above each; glowing ring on the ground.
- Show state: unsolved (bouncing marker) or completed (gold flag).
- Celebrate with an animation on completion.

## Out of scope
New stations or questions.

## Rules
- Pure logic stays in `src/game/` with tests.
- Do not break saves or existing features.

## Acceptance criteria
- [ ] Each station is recognisable from across the map
- [ ] Clicking the building walks to the station
- [ ] Works with mouse and touch
- [ ] `npm run build` and `npm test` pass
- [ ] Developer checked it on a phone and saved a screenshot in docs/screenshots/
