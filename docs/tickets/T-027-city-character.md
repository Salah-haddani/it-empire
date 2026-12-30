# T-027: Modern character with KayKit animations
Status: Todo
Suggested model: GLM-5.3

## Goal
Animate the player with the animation pack.

Read docs/CITY.md and docs/GAMES.md (the parts for this ticket).

## Scope
- Inspect the bone names of the adventurer models and the Rig_Medium clips; report if they do not match before coding.
- Load idle, walk, run, interact, cheer, wave and sit clips; crossfade 0.15 s.
- Pick the least fantasy-looking adventurer, hide weapons, capes and helmets where they are separate meshes, apply modern colors.
- Keep owned skins working.

## Rules
- Only this ticket. Pure logic in `src/game/` with tests. Never guess asset filenames.
- Old saves keep loading.

## Acceptance criteria
- [ ] No foot sliding or T-pose
- [ ] Old saves keep their skin
- [ ] `npm run build` and `npm test` pass
- [ ] Checked on a phone
