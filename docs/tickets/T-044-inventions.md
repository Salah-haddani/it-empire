# T-044: Giant inventions
Status: Todo
Suggested model: GLM-5.3

## Goal
Buy parts, assemble, watch it move.

Read docs/CITY.md and docs/GAMES.md (the parts for this ticket).

## Scope
- Invention workshop with 3 projects: walking robot (5 parts, 250 total), futuristic train (5 parts, 300), spaceship (6 parts, 400). Some parts need district stars.
- Partial assembly is visible part by part; assembly animation when complete.
- Robot walks a route on pavements, train runs a rail loop (train kit), ship flies over the city (space kit).
- Camera button to watch your invention.

## Rules
- Only this ticket. Pure logic in `src/game/` with tests. Never guess asset filenames.
- Old saves keep loading.

## Acceptance criteria
- [ ] No double charge for a part
- [ ] Moving inventions never trap the player
- [ ] `npm run build` and `npm test` pass
- [ ] Checked on a phone
