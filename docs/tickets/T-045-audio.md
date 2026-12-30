# T-045: Music and sound
Status: Todo
Suggested model: DeepSeek V4.1 Flash

## Goal
The city should sound alive.

Read docs/CITY.md and docs/GAMES.md (the parts for this ticket).

## Developer prepares
Download CC0 sounds and music into assets-src/audio/.

## Scope
- Web Audio manager: music, city ambience, effects. Sounds for steps, UI, right, wrong, coin, build, companion, inventions.
- Starts after first gesture, pauses when tab hidden, volume and mute saved in Settings.

## Rules
- Only this ticket. Pure logic in `src/game/` with tests. Never guess asset filenames.
- Old saves keep loading.

## Acceptance criteria
- [ ] Mute persists
- [ ] CREDITS.md updated
- [ ] `npm run build` and `npm test` pass
- [ ] Checked on a phone
