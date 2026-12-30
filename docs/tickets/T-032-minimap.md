# T-032: Minimap and fast travel
Status: Todo
Suggested model: DeepSeek V4.1 Flash

## Goal
Never get lost.

Read docs/CITY.md and docs/GAMES.md (the parts for this ticket).

## Scope
- Corner minimap and full map panel with districts, stations (solved, open, locked), player.
- Fast travel to any discovered district hub.
- Guide arrow to a selected station.

## Rules
- Only this ticket. Pure logic in `src/game/` with tests. Never guess asset filenames.
- Old saves keep loading.

## Acceptance criteria
- [ ] Works at 360 px
- [ ] Locked districts cannot be travelled to
- [ ] `npm run build` and `npm test` pass
- [ ] Checked on a phone
