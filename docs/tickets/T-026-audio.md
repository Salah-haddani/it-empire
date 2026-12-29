# T-026: Music and sound
Status: Todo
Suggested model: DeepSeek Flash

## Goal
The world should sound alive.

Read docs/ART.md first.

## Developer prepares
Download CC0 sounds (Kenney audio packs) and one CC0 music loop into `assets-src/`.

## Scope
- Audio manager using Web Audio: music, ambience, effects channels.
- Sounds: footsteps by surface, click, open/close, right, wrong, coin, place, remove, purchase, level complete.
- Vary pitch slightly for repeated sounds.
- Start audio only after the first user gesture; pause when the tab is hidden.
- Settings: volume sliders and mute, saved.

## Out of scope
Voice acting.

## Rules
- Pure logic stays in `src/game/` with tests.
- Do not break saves or existing features.

## Acceptance criteria
- [ ] No console errors before first tap
- [ ] Mute persists after reload
- [ ] CREDITS.md updated
- [ ] Works with mouse and touch
- [ ] `npm run build` and `npm test` pass
- [ ] Developer checked it on a phone and saved a screenshot in docs/screenshots/
