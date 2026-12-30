# T-028: Big city generator
Status: Todo
Suggested model: GLM-5.3

## Goal
Create the 160 x 160 city as data.

Read docs/CITY.md and docs/GAMES.md (the parts for this ticket).

## Scope
- Seeded generator as described in docs/CITY.md: roads, blocks, river, bridges, districts, lots, 48 station slots.
- A* pathfinding replaces BFS; limit search work so a long click never freezes a frame.
- Debug top-down image of the map with `?map-debug`.
- Save migration: keep coins, skins and solved stations; refund old buildings.

## Rules
- Only this ticket. Pure logic in `src/game/` with tests. Never guess asset filenames.
- Old saves keep loading.

## Acceptance criteria
- [ ] Tests: every station reachable from spawn
- [ ] Generation under 500 ms
- [ ] Old saves lose nothing
- [ ] `npm run build` and `npm test` pass
- [ ] Checked on a phone
