import { describe, expect, it } from 'vitest';
import {
  BUILDING_COSTS,
  BUILDING_REFUNDS,
  buildingAtCell,
  buildingLabel,
  IT_BOX_COST,
  mapWithBuildings,
  MAX_BUILDING_NAME_LENGTH,
  placeBuilding,
  previewFailure,
  refundForKind,
  removeBuilding,
  renameBuilding,
  WALL_COST,
  type Building,
} from './buildings';
import { isBlocked } from './grid';
import { DECORATION_LAYOUT } from './decorations';
import { decodeSave, encodeSave } from './save';
import { createSkinState } from './skins';
import {
  CHARACTER_RADIUS,
  createMovement,
  setTarget,
  stepMovement,
  WALK_SPEED,
} from './movement';
import { findPath } from './pathfinding';

const CHARACTER_CELL = { col: 9, row: 9 };

function walletWith(coins: number) {
  return { coins, rewardedStationIds: ['hardware'] };
}

describe('placeBuilding', () => {
  it('places a box on a free cell and deducts its cost once', () => {
    const buildings: Building[] = [];
    const wallet = walletWith(30);
    const result = placeBuilding(
      buildings,
      wallet,
      'box',
      { col: 6, row: 8 },
      CHARACTER_CELL,
    );

    expect(result.ok).toBe(true);
    if (!result.ok) {
      return;
    }
    expect(result.building).toEqual({
      id: 'building-1',
      kind: 'box',
      cell: { col: 6, row: 8 },
    });
    expect(result.buildings).toEqual([result.building]);
    expect(result.wallet).toEqual({
      coins: 30 - IT_BOX_COST,
      rewardedStationIds: ['hardware'],
    });
  });

  it('places walls at a lower cost and gives each building a unique id', () => {
    const first = placeBuilding(
      [],
      walletWith(20),
      'wall',
      { col: 7, row: 8 },
      CHARACTER_CELL,
    );
    expect(first.ok).toBe(true);
    if (!first.ok) {
      return;
    }

    const second = placeBuilding(
      first.buildings,
      first.wallet,
      'wall',
      { col: 6, row: 8 },
      CHARACTER_CELL,
    );
    expect(second.ok).toBe(true);
    if (!second.ok) {
      return;
    }

    expect(second.building.id).not.toBe(first.building.id);
    expect(second.wallet.coins).toBe(20 - WALL_COST * 2);
    expect(second.buildings).toHaveLength(2);
  });

  it('allows spending the exact remaining balance', () => {
    const result = placeBuilding(
      [],
      walletWith(WALL_COST),
      'wall',
      { col: 6, row: 8 },
      CHARACTER_CELL,
    );

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.wallet.coins).toBe(0);
    }
  });

  it('rejects cells that cannot be built on without spending coins', () => {
    const buildings: Building[] = [
      { id: 'building-1', kind: 'box', cell: { col: 4, row: 9 } },
    ];
    const wallet = walletWith(100);

    const cases = [
      [{ col: -1, row: 0 }, 'out-of-bounds'],
      [{ col: 32, row: 0 }, 'out-of-bounds'],
      [{ col: 16, row: 16 }, 'blocked'], // plaza path
      [{ col: 10, row: 15 }, 'blocked'], // bridge
      [{ col: 16, row: 16 }, 'blocked'], // water
      [{ col: 4, row: 10 }, 'blocked'], // rock
      [{ col: 0, row: 0 }, 'blocked'], // void
      [{ col: 4, row: 15 }, 'station'],
      [CHARACTER_CELL, 'character'],
      [{ col: 4, row: 9 }, 'occupied'],
    ] as const;

    for (const [cell, reason] of cases) {
      const result = placeBuilding(
        buildings,
        wallet,
        'box',
        cell,
        CHARACTER_CELL,
      );
      expect(result).toEqual({ ok: false, reason });
    }

    expect(buildings).toHaveLength(1);
    expect(wallet).toEqual(walletWith(100));
  });

  it('rejects a purchase when coins are insufficient', () => {
    const wallet = walletWith(IT_BOX_COST - 1);
    expect(
      placeBuilding(
        [],
        wallet,
        'box',
        { col: 6, row: 8 },
        CHARACTER_CELL,
      ),
    ).toEqual({ ok: false, reason: 'not-enough-coins' });

    expect(
      placeBuilding(
        [],
        walletWith(WALL_COST - 1),
        'wall',
        { col: 6, row: 8 },
        CHARACTER_CELL,
      ),
    ).toEqual({ ok: false, reason: 'not-enough-coins' });
  });

  it('does not mutate the input buildings or wallet', () => {
    const buildings: Building[] = [];
    const wallet = walletWith(30);

    placeBuilding(
      buildings,
      wallet,
      'box',
      { col: 6, row: 8 },
      CHARACTER_CELL,
    );

    expect(buildings).toEqual([]);
    expect(wallet).toEqual({ coins: 30, rewardedStationIds: ['hardware'] });
  });

  it('uses the configured costs', () => {
    expect(BUILDING_COSTS.box).toBe(IT_BOX_COST);
    expect(BUILDING_COSTS.wall).toBe(WALL_COST);
  });
});

describe('previewFailure', () => {
  it('returns the same placement failures as placeBuilding', () => {
    const buildings: Building[] = [
      { id: 'building-1', kind: 'box', cell: { col: 4, row: 9 } },
    ];
    expect(
      previewFailure(
        buildings,
        walletWith(100),
        'wall',
        { col: 4, row: 9 },
        CHARACTER_CELL,
      ),
    ).toBe('occupied');
    expect(
      previewFailure(
        buildings,
        walletWith(100),
        'box',
        { col: 4, row: 10 },
        CHARACTER_CELL,
      ),
    ).toBe('blocked');
    expect(
      previewFailure(
        buildings,
        walletWith(100),
        'box',
        CHARACTER_CELL,
        CHARACTER_CELL,
      ),
    ).toBe('character');
  });

  it('reports not-enough-coins based on the selected kind', () => {
    expect(
      previewFailure([], walletWith(WALL_COST), 'box', { col: 6, row: 8 }, CHARACTER_CELL),
    ).toBe('not-enough-coins');
    expect(
      previewFailure([], walletWith(IT_BOX_COST), 'box', { col: 6, row: 8 }, CHARACTER_CELL),
    ).toBeNull();
    expect(
      previewFailure([], walletWith(WALL_COST), 'wall', { col: 6, row: 8 }, CHARACTER_CELL),
    ).toBeNull();
  });
});

describe('buildings on the map', () => {
  const building: Building = {
    id: 'building-1',
    kind: 'wall',
    cell: { col: 7, row: 8 },
  };

  it('blocks the building cell for pathfinding and routes around it', () => {
    const map = mapWithBuildings([building]);
    expect(isBlocked(map, building.cell)).toBe(true);

    const path = findPath(map, { col: 6, row: 8 }, { col: 8, row: 8 });
    expect(path).not.toBeNull();
    expect(path).not.toContainEqual(building.cell);
    expect(path!.length).toBeGreaterThan(3);
  });

  it('stops movement at the building edge', () => {
    const map = mapWithBuildings([
      { id: 'building-1', kind: 'wall', cell: { col: 16, row: 16 } },
    ]);
    let state = setTarget(createMovement(-2, 0.5), { x: 3, z: 0.5 });
    for (let i = 0; i < 100 && state.target; i++) {
      state = stepMovement(state, 0.05, WALK_SPEED, map);
    }

    expect(state.target).toBeNull();
    expect(state.position.x).toBeCloseTo(-CHARACTER_RADIUS, 2);
    expect(state.position.z).toBeCloseTo(0.5, 5);
  });
});

describe('decorated cells', () => {
  it('refuses to build on trees and waterfall pools', () => {
    for (const cell of DECORATION_LAYOUT.blockedCells) {
      const result = placeBuilding(
        [],
        walletWith(100),
        'box',
        cell,
        CHARACTER_CELL,
      );
      expect(result).toEqual({ ok: false, reason: 'blocked' });
    }
  });

  it('blocks tree and waterfall cells for pathfinding', () => {
    const map = mapWithBuildings([]);
    for (const cell of DECORATION_LAYOUT.blockedCells) {
      expect(isBlocked(map, cell)).toBe(true);
    }
  });
});

describe('renameBuilding', () => {
  const box: Building = {
    id: 'building-1',
    kind: 'box',
    cell: { col: 6, row: 8 },
  };
  const wall: Building = {
    id: 'building-2',
    kind: 'wall',
    cell: { col: 7, row: 8 },
  };

  it('renames a building with a trimmed name without mutating inputs', () => {
    const buildings = [box, wall];
    const copy = structuredClone(buildings);

    const result = renameBuilding(buildings, box.id, '  My server  ');

    expect(result).toEqual({
      ok: true,
      buildings: [
        { ...box, name: 'My server' },
        wall,
      ],
      building: { ...box, name: 'My server' },
    });
    expect(buildings).toEqual(copy);
  });

  it('clears the custom name when the trimmed name is empty', () => {
    const named: Building = { ...box, name: 'Old name' };
    const result = renameBuilding([named, wall], box.id, '   ');

    expect(result.ok).toBe(true);
    if (!result.ok) {
      return;
    }
    expect(result.building).toEqual(box);
    expect('name' in result.building).toBe(false);
    expect(result.buildings).toEqual([box, wall]);
  });

  it('accepts names up to the maximum length', () => {
    const name = 'x'.repeat(MAX_BUILDING_NAME_LENGTH);
    const result = renameBuilding([box], box.id, name);

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.building.name).toBe(name);
    }
  });

  it('rejects names over the limit and leaves buildings unchanged', () => {
    const buildings = [{ ...box, name: 'Keep me' }, wall];
    const copy = structuredClone(buildings);

    expect(
      renameBuilding(
        buildings,
        box.id,
        'x'.repeat(MAX_BUILDING_NAME_LENGTH + 1),
      ),
    ).toEqual({ ok: false, reason: 'invalid-name' });
    expect(buildings).toEqual(copy);
  });

  it('fails on an unknown id and changes nothing', () => {
    const buildings = [box];
    expect(renameBuilding(buildings, 'missing', 'New name')).toEqual({
      ok: false,
      reason: 'not-found',
    });
    expect(buildings).toEqual([box]);
  });

  it('uses the custom name or the kind default as display label', () => {
    expect(buildingLabel(box)).toBe('IT box');
    expect(buildingLabel(wall)).toBe('Wall');
    expect(buildingLabel({ ...box, name: 'Backend' })).toBe('Backend');
  });

  it('places new buildings without a name and keeps existing names', () => {
    const named: Building = { ...box, name: 'Backend' };
    const result = placeBuilding(
      [named],
      walletWith(30),
      'wall',
      { col: 8, row: 8 },
      CHARACTER_CELL,
    );

    expect(result.ok).toBe(true);
    if (!result.ok) {
      return;
    }
    expect(result.buildings[0]).toEqual(named);
    expect(result.buildings[1]).toEqual({
      id: 'building-2',
      kind: 'wall',
      cell: { col: 8, row: 8 },
    });
    expect('name' in result.buildings[1]).toBe(false);
  });

  it('removes a named building by id and refunds it', () => {
    const named: Building = { ...box, name: 'Backend' };
    const result = removeBuilding([named, wall], walletWith(0), named.id);

    expect(result.ok).toBe(true);
    if (!result.ok) {
      return;
    }
    expect(result.building).toEqual(named);
    expect(result.buildings).toEqual([wall]);
    expect(result.wallet.coins).toBe(BUILDING_REFUNDS.box);
  });
});

describe('removeBuilding', () => {
  const box: Building = {
    id: 'building-1',
    kind: 'box',
    cell: { col: 6, row: 8 },
  };
  const wall: Building = {
    id: 'building-2',
    kind: 'wall',
    cell: { col: 7, row: 8 },
  };

  it('refunds half the cost rounded down per kind', () => {
    expect(BUILDING_REFUNDS.box).toBe(10);
    expect(BUILDING_REFUNDS.wall).toBe(2);
    expect(refundForKind('box')).toBe(10);
    expect(refundForKind('wall')).toBe(2);
  });

  it('removes a box and adds its refund once without mutating inputs', () => {
    const buildings = [box, wall];
    const wallet = walletWith(15);

    const result = removeBuilding(buildings, wallet, box.id);

    expect(result).toEqual({
      ok: true,
      buildings: [wall],
      wallet: { coins: 15 + BUILDING_REFUNDS.box, rewardedStationIds: ['hardware'] },
      building: box,
    });
    expect(buildings).toEqual([box, wall]);
    expect(wallet).toEqual(walletWith(15));
  });

  it('removes a wall and adds the wall refund', () => {
    const result = removeBuilding([box, wall], walletWith(0), wall.id);

    expect(result.ok).toBe(true);
    if (!result.ok) {
      return;
    }
    expect(result.buildings).toEqual([box]);
    expect(result.wallet.coins).toBe(BUILDING_REFUNDS.wall);
    expect(result.building).toBe(wall);
  });

  it('fails on an unknown id and refunds nothing', () => {
    const buildings = [box];
    const wallet = walletWith(15);

    expect(removeBuilding(buildings, wallet, 'missing')).toEqual({
      ok: false,
      reason: 'not-found',
    });
    expect(buildings).toEqual([box]);
    expect(wallet).toEqual(walletWith(15));
  });

  it('does not refund the same building twice', () => {
    const wallet = walletWith(0);
    const first = removeBuilding([box, wall], wallet, box.id);
    expect(first.ok).toBe(true);
    if (!first.ok) {
      return;
    }

    const second = removeBuilding(first.buildings, first.wallet, box.id);
    expect(second).toEqual({ ok: false, reason: 'not-found' });
    expect(first.wallet.coins).toBe(BUILDING_REFUNDS.box);
    expect(first.buildings).toEqual([wall]);
  });

  it('frees the cell for pathfinding and movement after removal', () => {
    const placed: Building = {
      id: 'building-1',
      kind: 'wall',
      cell: { col: 16, row: 16 },
    };

    expect(isBlocked(mapWithBuildings([placed]), placed.cell)).toBe(true);

    const result = removeBuilding([placed], walletWith(0), placed.id);
    expect(result.ok).toBe(true);
    if (!result.ok) {
      return;
    }
    const map = mapWithBuildings(result.buildings);
    expect(isBlocked(map, placed.cell)).toBe(false);

    const path = findPath(map, { col: 15, row: 16 }, { col: 17, row: 16 });
    expect(path).toContainEqual(placed.cell);

    let state = setTarget(createMovement(-2, 0.5), { x: 0.5, z: 0.5 });
    for (let i = 0; i < 200 && state.target; i++) {
      state = stepMovement(state, 0.05, WALK_SPEED, map);
    }
    expect(state.target).toBeNull();
    expect(state.position.x).toBeCloseTo(0.5, 2);
  });

  it('finds buildings by cell', () => {
    expect(buildingAtCell([box, wall], { col: 7, row: 8 })).toBe(wall);
    expect(buildingAtCell([box, wall], { col: 8, row: 8 })).toBeNull();
  });

  it('saves the remaining buildings and updated wallet after removal', () => {
    const result = removeBuilding([box, wall], walletWith(15), box.id);
    expect(result.ok).toBe(true);
    if (!result.ok) {
      return;
    }

    const decoded = decodeSave(
      encodeSave({
        wallet: result.wallet,
        buildings: result.buildings,
        skins: createSkinState(),
      }),
    );
    expect(decoded).toEqual({
      wallet: {
        coins: 15 + BUILDING_REFUNDS.box,
        rewardedStationIds: ['hardware'],
      },
      buildings: [wall],
      skins: createSkinState(),
    });
  });
});
