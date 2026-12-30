# T-048: Performance, quality and launch
Status: Todo
Suggested model: GLM-5.3

## Goal
Ready to show recruiters.

Read docs/CITY.md and docs/GAMES.md (the parts for this ticket).

## Scope
- Profile on a real phone; fix the worst problems; keep first load under 8 MB.
- Check offline, update after deploy, portrait and landscape.
- `?demo` link that unlocks all districts and games without touching the real save.
- README: GIF, live link, architecture, AI workflow, credits.

## Rules
- Only this ticket. Pure logic in `src/game/` with tests. Never guess asset filenames.
- Old saves keep loading.

## Acceptance criteria
- [ ] Numbers written in README
- [ ] Live link tested on phone and computer
- [ ] `npm run build` and `npm test` pass
- [ ] Checked on a phone
