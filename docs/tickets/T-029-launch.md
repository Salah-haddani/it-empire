# T-029: Title screen, tutorial and launch polish
Status: Todo
Suggested model: GLM-5.3

## Goal
A recruiter understands and enjoys it in 60 seconds.

Read docs/ART.md first.

## Scope
- Title screen with the island slowly rotating, Play button.
- Short skippable tutorial: move, visit station, answer, build.
- Performance pass against docs/ART.md budget on a real phone.
- Check PWA caching and update behaviour, social preview image and meta tags.
- README with GIF, live link, architecture, AI workflow and credits.

## Out of scope
New features.

## Rules
- Pure logic stays in `src/game/` with tests.
- Do not break saves or existing features.

## Acceptance criteria
- [ ] First-time player finishes the loop without help
- [ ] Budget met; numbers written in README
- [ ] Works with mouse and touch
- [ ] `npm run build` and `npm test` pass
- [ ] Developer checked it on a phone and saved a screenshot in docs/screenshots/
