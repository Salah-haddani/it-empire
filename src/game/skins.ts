import type { Wallet } from './coins';

export interface Skin {
  readonly id: string;
  readonly label: string;
  readonly cost: number;
  readonly bodyColor: number;
  readonly accentColor: number;
}

export interface SkinState {
  readonly ownedSkinIds: readonly string[];
  readonly equippedSkinId: string;
}

export const DEFAULT_SKIN_ID = 'classic';

export const SKINS: readonly Skin[] = [
  {
    id: 'classic',
    label: 'Classic',
    cost: 0,
    bodyColor: 0x2f6fed,
    accentColor: 0xffd166,
  },
  {
    id: 'sunset',
    label: 'Sunset',
    cost: 10,
    bodyColor: 0xe4572e,
    accentColor: 0xffe4a3,
  },
  {
    id: 'mint',
    label: 'Mint',
    cost: 20,
    bodyColor: 0x10b981,
    accentColor: 0xfef3c7,
  },
  {
    id: 'midnight',
    label: 'Midnight',
    cost: 30,
    bodyColor: 0x1e293b,
    accentColor: 0x38bdf8,
  },
];

const DEFAULT_SKIN = SKINS[0];

export function createSkinState(): SkinState {
  return { ownedSkinIds: [DEFAULT_SKIN_ID], equippedSkinId: DEFAULT_SKIN_ID };
}

export function findSkin(id: string): Skin | null {
  return SKINS.find((skin) => skin.id === id) ?? null;
}

export function isKnownSkinId(id: string): boolean {
  return findSkin(id) !== null;
}

export function skinById(id: string): Skin {
  return findSkin(id) ?? DEFAULT_SKIN;
}

export type BuySkinFailure = 'unknown-skin' | 'already-owned' | 'not-enough-coins';

export type BuySkinResult =
  | {
      readonly ok: true;
      readonly skins: SkinState;
      readonly wallet: Wallet;
      readonly skin: Skin;
    }
  | {
      readonly ok: false;
      readonly reason: BuySkinFailure;
    };

export function buySkin(
  skins: SkinState,
  wallet: Wallet,
  skinId: string,
): BuySkinResult {
  const skin = findSkin(skinId);
  if (!skin) {
    return { ok: false, reason: 'unknown-skin' };
  }
  if (skins.ownedSkinIds.includes(skin.id)) {
    return { ok: false, reason: 'already-owned' };
  }
  if (wallet.coins < skin.cost) {
    return { ok: false, reason: 'not-enough-coins' };
  }

  return {
    ok: true,
    skins: {
      ownedSkinIds: [...skins.ownedSkinIds, skin.id],
      equippedSkinId: skin.id,
    },
    wallet: {
      coins: wallet.coins - skin.cost,
      rewardedStationIds: [...wallet.rewardedStationIds],
    },
    skin,
  };
}

export type EquipSkinFailure = 'unknown-skin' | 'not-owned';

export type EquipSkinResult =
  | {
      readonly ok: true;
      readonly skins: SkinState;
      readonly skin: Skin;
    }
  | {
      readonly ok: false;
      readonly reason: EquipSkinFailure;
    };

export function equipSkin(
  skins: SkinState,
  skinId: string,
): EquipSkinResult {
  const skin = findSkin(skinId);
  if (!skin) {
    return { ok: false, reason: 'unknown-skin' };
  }
  if (!skins.ownedSkinIds.includes(skin.id)) {
    return { ok: false, reason: 'not-owned' };
  }

  return {
    ok: true,
    skins: {
      ownedSkinIds: [...skins.ownedSkinIds],
      equippedSkinId: skin.id,
    },
    skin,
  };
}
