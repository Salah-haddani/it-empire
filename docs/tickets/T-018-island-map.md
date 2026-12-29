# T-018: New island map
Status: Todo
Suggested model: GLM-5.3

## Goal
Replace the flat square with a world worth exploring.

Read docs/ART.md first.

## Scope
- Map defined as data in `src/game/mapData.ts`: cell types grass, path, water, bridge, rock, void.
- 32x32, irregular island with three zones (Hardware, Software, Networks) around a central plaza, joined by paths and bridges. Start in the plaza.
- Pathfinding and building rules use the cell types (no building on path, bridge, water, void or station).
- Move the three stations into their zones.
- Save migration: keep coins, skins, rewards; refund the full cost of buildings that are now on invalid cells.
- Simple colored tiles for now.

## Out of scope
Decorations, new stations.

## Rules
- Pure logic stays in `src/game/` with tests.
- Do not break saves or existing features.

## Acceptance criteria
- [ ] Every station is reachable (unit test)
- [ ] Old saves load without losing value (unit test)
- [ ] Works with mouse and touch
- [ ] `npm run build` and `npm test` pass
- [ ] Developer checked it on a phone and saved a screenshot in docs/screenshots/
