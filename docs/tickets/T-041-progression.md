# T-041: Progression and daily challenge
Status: Todo
Suggested model: DeepSeek V4.1 Flash

## Goal
A reason to return.

Read docs/CITY.md and docs/GAMES.md (the parts for this ticket).

## Scope
- District unlocking, XP and player level, star totals.
- Daily challenge seeded by date with timer and streak.
- Progress panel showing what is next.

## Rules
- Only this ticket. Pure logic in `src/game/` with tests. Never guess asset filenames.
- Old saves keep loading.

## Acceptance criteria
- [ ] Unlock, XP and streak tests
- [ ] Changing the clock cannot pay the same day twice on one device
- [ ] `npm run build` and `npm test` pass
- [ ] Checked on a phone
