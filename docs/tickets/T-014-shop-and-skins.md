# T-014: Shop and character skins

Status: Done

## Goal
The player can open a small shop, spend earned coins on a character skin, and
switch between owned skins. The equipped skin is visible on the character and
survives a page reload together with owned skins and the updated coin balance.

## Scope
- Add a pure module `src/game/skins.ts` (no Three.js, no DOM, no storage) with:
  - a small fixed catalog of skins, each with a stable id, a display label, a
    coin cost, and simple color values for the character's body and accent
    parts (e.g. a free default skin plus two or three paid skins);
  - a `SkinState` record with the owned skin ids and the equipped skin id, with
    the free default skin always owned and equipped in the initial state;
  - a pure purchase function that takes the current skin state, wallet and a
    skin id, checks that the skin exists, is not already owned and that the
    wallet can afford its cost, then returns the new skin state (owned list plus
    the newly purchased skin equipped), the new wallet and the skin, or a clear
    failure reason (`unknown-skin`, `already-owned`, `not-enough-coins`) with
    state, wallet and coins unchanged; it never mutates inputs;
  - a pure equip function that takes the current skin state and a skin id,
    checks that the skin exists and is owned, and returns the new skin state
    with that skin equipped, or a failure reason (`unknown-skin`, `not-owned`)
    with state unchanged; it never mutates inputs;
  - pure helpers to look up a skin by id (returning the default/fallback skin
    for an unknown id) and validate skin ids.
- Update the character in `src/render/character.ts`:
  - expose a small way to apply a skin by setting the body and accent material
    colors from the catalog;
  - keep the existing capsule/visor/nose geometry and facing unchanged; no new
    models, animations or textures.
- Add a plain-DOM shop panel (no UI framework, phone-friendly):
  - a Shop toggle button separate from the build controls, showing the skin
    list when open without covering the map;
  - each skin row shows its label, cost or owned status, and one action:
    `Buy (N coins)` for unowned skins, `Equip` for owned but not equipped
    skins, and `Equipped` (not actionable) for the equipped skin;
  - buying deducts the cost once, updates the coin counter immediately, applies
    the skin to the character, marks it owned and equipped, and saves wallet,
    buildings and skins with the local save;
  - equipping an owned skin applies it immediately and saves, without changing
    coins;
  - show a short plain-text message on purchase/equip success and on failure
    (e.g. not enough coins or already owned), with no coins lost on failure;
  - opening the shop leaves build/rename mode, clears any current walk target
    and target marker, and while the shop is open clicks on the map do nothing
    (no movement, placement, removal, rename or station card);
  - closing the shop restores normal click/tap-to-move, station and build
    behavior;
  - panel button clicks and other form controls do not move the character or
    trigger map clicks.
- Extend the versioned save data from T-010/T-011/T-013 (`src/game/save.ts`):
  - bump the save version and persist owned skin ids and the equipped skin id
    alongside wallet and buildings;
  - start the game with the equipped skin applied from the loaded save;
  - still load version 1, 2 and 3 saves with default skins (only the free skin
    owned and equipped) while keeping their coins, rewarded stations, buildings
    and custom names;
  - validate saved skins (known ids, non-empty unique owned list containing the
    equipped skin, free default skin always owned) and reject/ignore malformed
    skin data safely without crashing;
  - if browser storage is unavailable or throws, keep playing in memory.
- Unit tests in `src/game/` for: initial skin state owns/equips only the free
  skin; buying a skin deducts its cost once, adds it to owned and equips it,
  without mutating inputs; buying an unknown, already-owned or unaffordable
  skin fails and changes nothing; equipping an owned skin works and saves no
  coins; equipping an unknown or unowned skin fails and changes nothing;
  unknown-id lookup falls back to the default skin; save round-trip keeps owned
  and equipped skins with wallet and buildings; loading version 1, 2 and 3
  saves uses default skins without losing their data; malformed skin data is
  rejected safely.

## Out of scope
- Building skins, placed-object colors, upgrades, limited-time offers, bundles
  or discounts.
- New ways to earn coins, changing quiz rewards, building costs, refunds,
  placement/removal/rename rules, or map movement.
- Character model/geometry changes, animations, particles, sound, or art
  models.
- Multiplayer, backend, accounts, server-side coins, anti-cheat.
- Changing existing save keys or the layout of the build panel beyond what is
  needed for the shop button/panel.

## Acceptance criteria
- [x] A Shop button opens a phone-friendly panel listing skins with cost or owned status
- [x] Buying a skin with enough coins deducts its cost once, updates the coin counter, applies it to the character and marks it owned/equipped
- [x] Buying with too few coins, or equipping an unowned skin, shows a short message and changes no coins or skin state
- [x] Equipping an owned skin changes the character immediately without changing coins
- [x] Opening the shop exits build/rename mode and clears the walk target; map clicks do nothing while the shop is open
- [x] Closing the shop restores normal movement, station and build behavior
- [x] Reloading keeps owned skins, the equipped skin and the updated coin balance; old version 1, 2 and 3 saves still load with default skins
- [x] Corrupted or unavailable storage does not crash the game
- [x] Works on touch and in the PWA build after one online visit
- [x] `npm run build` and `npm test` pass
