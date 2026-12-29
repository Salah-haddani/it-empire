import { describe, expect, it } from 'vitest';
import { createSaveState, decodeSave, encodeSave, SAVE_VERSION } from './save';
import { createSkinState } from './skins';

const DEFAULT_SKINS = createSkinState();

describe('save', () => {
  it('round-trips a wallet, buildings with optional names and skins', () => {
    const state = {
      wallet: { coins: 30, rewardedStationIds: ['hardware', 'networks'] },
      buildings: [
        {
          id: 'building-1',
          kind: 'box' as const,
          cell: { col: 1, row: 2 },
          name: 'Backend',
        },
        { id: 'building-2', kind: 'wall' as const, cell: { col: 4, row: 4 } },
      ],
      skins: {
        ownedSkinIds: ['classic', 'sunset'],
        equippedSkinId: 'sunset',
      },
    };
    expect(decodeSave(encodeSave(state))).toEqual(state);
  });

  it('omits the name field for unnamed buildings', () => {
    const raw = encodeSave({
      wallet: { coins: 10, rewardedStationIds: [] },
      buildings: [
        { id: 'building-1', kind: 'box', cell: { col: 1, row: 2 } },
      ],
      skins: DEFAULT_SKINS,
    });
    expect(raw).not.toContain('"name"');
  });

  it('loads version 2 building saves with no custom names', () => {
    const raw = JSON.stringify({
      version: 2,
      coins: 20,
      rewardedStationIds: ['software'],
      buildings: [
        {
          id: 'building-1',
          kind: 'box',
          cell: { col: 1, row: 2 },
          name: 'Ignored',
        },
      ],
    });
    expect(decodeSave(raw)).toEqual({
      wallet: { coins: 20, rewardedStationIds: ['software'] },
      buildings: [
        { id: 'building-1', kind: 'box', cell: { col: 1, row: 2 } },
      ],
      skins: DEFAULT_SKINS,
    });
  });

  it('loads version 3 named building saves with default skins', () => {
    const raw = JSON.stringify({
      version: 3,
      coins: 15,
      rewardedStationIds: ['hardware'],
      buildings: [
        {
          id: 'building-1',
          kind: 'box',
          cell: { col: 1, row: 2 },
          name: 'Backend',
        },
      ],
    });
    expect(decodeSave(raw)).toEqual({
      wallet: { coins: 15, rewardedStationIds: ['hardware'] },
      buildings: [
        {
          id: 'building-1',
          kind: 'box',
          cell: { col: 1, row: 2 },
          name: 'Backend',
        },
      ],
      skins: DEFAULT_SKINS,
    });
  });

  it('saves and restores an empty state', () => {
    expect(decodeSave(encodeSave(createSaveState()))).toEqual(
      createSaveState(),
    );
  });

  it('removes duplicate station ids', () => {
    const raw = JSON.stringify({
      version: SAVE_VERSION,
      coins: 10,
      rewardedStationIds: ['hardware', 'hardware'],
      buildings: [],
      skins: DEFAULT_SKINS,
    });
    expect(decodeSave(raw)).toEqual({
      wallet: { coins: 10, rewardedStationIds: ['hardware'] },
      buildings: [],
      skins: DEFAULT_SKINS,
    });
  });

  it('loads version 1 wallet saves with no buildings and default skins', () => {
    const raw = JSON.stringify({
      version: 1,
      coins: 20,
      rewardedStationIds: ['software'],
    });
    expect(decodeSave(raw)).toEqual({
      wallet: { coins: 20, rewardedStationIds: ['software'] },
      buildings: [],
      skins: DEFAULT_SKINS,
    });
  });

  it('rejects malformed or invalid save data', () => {
    const invalid = [
      '{bad',
      'null',
      '[]',
      JSON.stringify({
        version: SAVE_VERSION,
        coins: '10',
        rewardedStationIds: [],
        buildings: [],
        skins: DEFAULT_SKINS,
      }),
      JSON.stringify({
        version: SAVE_VERSION,
        coins: -10,
        rewardedStationIds: [],
        buildings: [],
        skins: DEFAULT_SKINS,
      }),
      JSON.stringify({
        version: SAVE_VERSION,
        coins: 1.5,
        rewardedStationIds: [],
        buildings: [],
        skins: DEFAULT_SKINS,
      }),
      JSON.stringify({
        version: SAVE_VERSION,
        coins: 10,
        rewardedStationIds: 'hardware',
        buildings: [],
        skins: DEFAULT_SKINS,
      }),
      JSON.stringify({
        version: SAVE_VERSION,
        coins: 10,
        rewardedStationIds: ['unknown'],
        buildings: [],
        skins: DEFAULT_SKINS,
      }),
      JSON.stringify({
        version: SAVE_VERSION,
        coins: 10,
        rewardedStationIds: [42],
        buildings: [],
        skins: DEFAULT_SKINS,
      }),
      JSON.stringify({
        version: SAVE_VERSION,
        coins: 10,
        rewardedStationIds: [],
        skins: DEFAULT_SKINS,
      }),
      JSON.stringify({
        version: SAVE_VERSION,
        coins: 10,
        rewardedStationIds: [],
        buildings: 'none',
        skins: DEFAULT_SKINS,
      }),
    ];

    for (const raw of invalid) {
      expect(decodeSave(raw)).toEqual(createSaveState());
    }
  });

  it('rejects malformed building entries', () => {
    const base = {
      version: SAVE_VERSION,
      coins: 10,
      rewardedStationIds: [],
      skins: DEFAULT_SKINS,
    };
    const buildingCases = [
      [null],
      [{ id: '', kind: 'box', cell: { col: 1, row: 1 } }],
      [
        { id: 'building-1', kind: 'box', cell: { col: 1, row: 1 } },
        { id: 'building-1', kind: 'wall', cell: { col: 2, row: 1 } },
      ],
      [{ id: 'building-1', kind: 'tower', cell: { col: 1, row: 1 } }],
      [{ id: 'building-1', kind: 'box', cell: { col: 1.5, row: 1 } }],
      [{ id: 'building-1', kind: 'box', cell: { col: -1, row: 1 } }],
      [{ id: 'building-1', kind: 'box', cell: { col: 5, row: 5 } }],
      [{ id: 'building-1', kind: 'box', cell: { col: 3, row: 3 } }],
      [
        { id: 'building-1', kind: 'box', cell: { col: 1, row: 1 } },
        { id: 'building-2', kind: 'wall', cell: { col: 1, row: 1 } },
      ],
      [
        {
          id: 'building-1',
          kind: 'box',
          cell: { col: 1, row: 1 },
          name: 42,
        },
      ],
      [
        {
          id: 'building-1',
          kind: 'box',
          cell: { col: 1, row: 1 },
          name: '',
        },
      ],
      [
        {
          id: 'building-1',
          kind: 'box',
          cell: { col: 1, row: 1 },
          name: '   ',
        },
      ],
      [
        {
          id: 'building-1',
          kind: 'box',
          cell: { col: 1, row: 1 },
          name: ' padded ',
        },
      ],
      [
        {
          id: 'building-1',
          kind: 'box',
          cell: { col: 1, row: 1 },
          name: 'x'.repeat(25),
        },
      ],
    ];

    for (const buildings of buildingCases) {
      expect(decodeSave(JSON.stringify({ ...base, buildings }))).toEqual(
        createSaveState(),
      );
    }
  });

  it('rejects malformed skin data', () => {
    const base = {
      version: SAVE_VERSION,
      coins: 10,
      rewardedStationIds: [],
      buildings: [],
    };
    const skinCases = [
      undefined,
      null,
      [],
      { ownedSkinIds: 'classic', equippedSkinId: 'classic' },
      { ownedSkinIds: ['classic', 'missing'], equippedSkinId: 'classic' },
      { ownedSkinIds: ['classic', 'classic'], equippedSkinId: 'classic' },
      { ownedSkinIds: ['sunset'], equippedSkinId: 'sunset' },
      { ownedSkinIds: ['classic'], equippedSkinId: 'missing' },
      { ownedSkinIds: ['classic'], equippedSkinId: 'sunset' },
      { ownedSkinIds: ['classic'], equippedSkinId: 42 },
      { ownedSkinIds: ['classic', 42], equippedSkinId: 'classic' },
    ];

    for (const skins of skinCases) {
      expect(
        decodeSave(JSON.stringify({ ...base, ...(skins ? { skins } : {}) })),
      ).toEqual(createSaveState());
    }
  });

  it('falls back to an empty state for missing or unknown versions', () => {
    expect(
      decodeSave(
        JSON.stringify({
          coins: 10,
          rewardedStationIds: [],
          buildings: [],
        }),
      ),
    ).toEqual(createSaveState());
    expect(
      decodeSave(
        JSON.stringify({
          version: SAVE_VERSION + 1,
          coins: 10,
          rewardedStationIds: [],
          buildings: [],
          skins: DEFAULT_SKINS,
        }),
      ),
    ).toEqual(createSaveState());
  });

  it('does not mutate the input state', () => {
    const state = {
      wallet: { coins: 10, rewardedStationIds: ['hardware'] },
      buildings: [
        { id: 'building-1', kind: 'wall' as const, cell: { col: 1, row: 2 } },
      ],
      skins: {
        ownedSkinIds: ['classic', 'mint'],
        equippedSkinId: 'mint',
      },
    };
    const copy = structuredClone(state);
    encodeSave(state);
    decodeSave(encodeSave(state));
    expect(state).toEqual(copy);
  });
});
