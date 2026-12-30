# Project: IT Empire (working title)
Gamified EdTech PWA. A player moves a character on a map, learns at stations,
earns coins, and spends them on buildings ("IT boxes") and skins.

## Stack
Vite, TypeScript (strict), Three.js. No UI framework, no backend yet.

## Commands
- `npm run dev` : local server
- `npm run build` : type check + production build into `dist/`
- `npm test` : unit tests (Vitest)

## Structure
- `src/game/` : pure logic (map, movement, state). No Three.js imports here.
- `src/render/` : Three.js scene, camera, meshes.
- `src/input/` : mouse and touch.
- `docs/tickets/` : one file per ticket.

## Rules
- Work on ONE ticket at a time. Do not add features outside it.
- Keep it simple. Ask before adding a dependency.
- Small files, clear names, no dead code.
- Before saying done: run `npm run build` and `npm test`.
- Finish with a short list of changed files and how to test by hand.
- Never commit secrets. The developer reviews and commits.

## Creating tickets
When asked for a ticket: follow docs/PLAN.md and the format in docs/tickets/.
One small testable feature, next free number. No code.

## Working on a ticket
When asked to plan a ticket: give a short plan (files, dependencies,
how to test) and wait. Implement only after I approve. Stay in scope.

## Branches
- `main` is the old version. Never commit or merge into it unless I ask.
- The city version lives on `city`. Create ticket branches from `city`
  and merge them back into `city`.
- Before changing files, run `git branch --show-current` and tell me
  if it is wrong.