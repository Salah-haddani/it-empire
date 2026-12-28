# T-003: Installable PWA with offline play
Status: Todo

## Goal
The game can be installed on a phone or desktop and still opens and runs
without a network connection after the first visit.

## Scope
- Web app manifest (name, short name, colors, icons) linked from `index.html`.
- App icons (192x192 and 512x512) as simple placeholder art.
- Service worker that caches the built app shell and assets on install.
- Register the service worker in the production build only, so local dev
  is not stuck on cached files.
- The page still works normally if the service worker fails to register.
- No new dependency: write the manifest and service worker by hand.

## Out of scope
- Push notifications, background sync, update prompts.
- App store packaging.
- Deploy setup (T-002), gameplay changes, accounts, multiplayer.

## Acceptance criteria
- [ ] Browser shows the app as installable and installs with the correct name and icon
- [ ] After one online visit, reloading with the network offline still loads the game
- [ ] Click/tap to move still works on the installed app on a phone
- [ ] `npm run build` and `npm test` pass
- [ ] README mentions the PWA/offline behavior and how to test it
