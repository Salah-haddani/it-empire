# T-007: Learning stations and info cards
Status: Todo

## Goal
There are a few learning stations on the map; when the character reaches one,
a simple info card opens with a short lesson text and can be closed.

## Scope
- Add a pure module `src/game/stations.ts` (no Three.js) with a fixed list of
  stations: id, title, short info text, and a free map cell for each (at least
  three, spread over open ground away from the obstacles).
- Render each station in `src/render/` as a simple marker aligned to its cell
  (distinct from obstacles and the target marker), e.g. a colored pillar or pad.
- Clicking or tapping a station works like clicking open ground: the character
  walks to it with normal pathfinding and the target marker shows.
- When the character reaches the station (stops within a small distance of its
  cell center), open an info card overlay with the station title and text.
- The card opens once per visit; it does not reopen every frame while the
  character stands there. Walking away and coming back opens it again.
- Close the card with a button, `Escape`, or tapping outside it. A plain DOM
  overlay (no UI framework); mobile-friendly and readable on a phone.
- Input on the card does not move the character.
- Unit tests in `src/game/` for: station cells are in bounds and not blocked,
  arrival detection near a station, and triggering only once per visit.

## Out of scope
- Quiz questions, answering, rewards, coins, marking a station completed.
- Player-placed stations, editing station text, external content or backend.
- Saving progress (later ticket), animations, sound, art models.
- Changing movement, pathfinding, camera controls or obstacles.

## Acceptance criteria
- [ ] At least three stations are visible on the map on free cells, distinct from obstacles
- [ ] Clicking or tapping a station walks the character to it
- [ ] Reaching it opens an info card with the correct title and text
- [ ] The card closes via button, `Escape`, or tapping outside; it can be reopened by leaving and returning
- [ ] Card interaction does not move the character, and click/tap to move still works after closing
- [ ] Works on touch and in the PWA build after one online visit
- [ ] `npm run build` and `npm test` pass
