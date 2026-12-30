# T-030: Buildings, roads and district identity
Status: Todo
Suggested model: GLM-5.3

## Goal
Turn the data into a city.

Read docs/CITY.md and docs/GAMES.md (the parts for this ticket).

## Scope
- Correct road pieces for straights, corners, junctions and crossings.
- District building sets, lamps, benches, fences, small parks; seeded placement, never on roads or station entrances.
- Each district has a ground tint and one tall landmark visible from far.
- Remove the old island, trees-everywhere and checkerboard ground.

## Rules
- Only this ticket. Pure logic in `src/game/` with tests. Never guess asset filenames.
- Old saves keep loading.

## Acceptance criteria
- [ ] Each district is recognisable from a screenshot
- [ ] No overlapping or floating models
- [ ] `npm run build` and `npm test` pass
- [ ] Checked on a phone
