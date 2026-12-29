# T-017: Asset pipeline and loading screen
Status: Todo
Suggested model: DeepSeek Flash

## Goal
Load real 3D models reliably, online and offline.

Read docs/ART.md first.

## Developer prepares
Download KayKit Adventurers and KayKit Forest Nature (free versions) into `assets-src/` (add it to .gitignore).

## Scope
- `src/render/assets.ts`: GLTFLoader with a typed manifest, each model loaded once, cloned for reuse (SkeletonUtils for rigged ones).
- Copy only the used files to `public/models/`.
- Loading screen with progress bar and a retry button on failure.
- A failed model falls back to a simple shape; the game never crashes.
- Add models to the service worker precache. Create CREDITS.md.

## Out of scope
Replacing the character or map (later tickets).

## Rules
- Pure logic stays in `src/game/` with tests.
- Do not break saves or existing features.

## Acceptance criteria
- [ ] One test model appears, then is removed after verification
- [ ] Works offline after first visit
- [ ] CREDITS.md lists each pack
- [ ] Works with mouse and touch
- [ ] `npm run build` and `npm test` pass
- [ ] Developer checked it on a phone and saved a screenshot in docs/screenshots/
