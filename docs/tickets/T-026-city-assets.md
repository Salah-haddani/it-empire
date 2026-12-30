# T-026: City theme and asset catalog
Status: Todo
Suggested model: DeepSeek V4.1 Flash

## Goal
Prepare the city packs.

Read docs/CITY.md and docs/GAMES.md (the parts for this ticket).

## Developer prepares
Download city-kit-commercial, car and train kits into assets-src/.

## Scope
- Read docs/CITY.md. Add one line to AGENTS.md: read docs/CITY.md for visuals and docs/GAMES.md for games.
- List assets-src/ and write docs/ASSETS.md: chosen files per use, size, triangle count.
- Typed manifest grouped by district; copy only chosen files to public/models/. Keep shared textures with them.
- Debug page `?catalog` showing each model with its name, to check scale and orientation.
- Update CREDITS.md.

## Rules
- Only this ticket. Pure logic in `src/game/` with tests. Never guess asset filenames.
- Old saves keep loading.

## Acceptance criteria
- [ ] Every chosen model shows correctly in ?catalog
- [ ] `npm run build` and `npm test` pass
- [ ] Checked on a phone
