# T-043: Robot companion and its home
Status: Todo
Suggested model: GLM-5.3

## Goal
Adopt a robot friend.

Read docs/CITY.md and docs/GAMES.md (the parts for this ticket).

## Scope
- 3 robot designs built from primitives (no new assets). Buy one (80 coins), name it (max 24 characters).
- Buy a robot home (60 coins) and place it on a lot.
- Follows with smooth pathing, waits outside station panels, teleports if too far.
- Reacts: cheers on 3 stars, encourages on failure, sleeps at home.

## Rules
- Only this ticket. Pure logic in `src/game/` with tests. Never guess asset filenames.
- Old saves keep loading.

## Acceptance criteria
- [ ] Never blocks the player
- [ ] Persists after reload
- [ ] `npm run build` and `npm test` pass
- [ ] Checked on a phone
