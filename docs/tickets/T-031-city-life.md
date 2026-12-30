# T-031: Traffic and city life
Status: Todo
Suggested model: DeepSeek V4.1 Flash

## Goal
Make the city move.

Read docs/CITY.md and docs/GAMES.md (the parts for this ticket).

## Scope
- Cars follow road lanes near the player; they stop for the player.
- A few pedestrians using the animation clips; blinking signs; birds or drones.
- Pooled objects; fewer on low quality; none moving under reduced motion.

## Rules
- Only this ticket. Pure logic in `src/game/` with tests. Never guess asset filenames.
- Old saves keep loading.

## Acceptance criteria
- [ ] No car passes through the player
- [ ] Stays in budget
- [ ] `npm run build` and `npm test` pass
- [ ] Checked on a phone
