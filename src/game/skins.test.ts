import { describe, expect, it } from 'vitest';
import {
  buySkin,
  createSkinState,
  DEFAULT_SKIN_ID,
  equipSkin,
  isKnownSkinId,
  SKINS,
  skinById,
} from './skins';

function walletWith(coins: number) {
  return { coins, rewardedStationIds: ['hardware'] };
}

describe('skins', () => {
  it('starts with only the free default skin owned and equipped', () => {
    expect(createSkinState()).toEqual({
      ownedSkinIds: [DEFAULT_SKIN_ID],
      equippedSkinId: DEFAULT_SKIN_ID,
    });
  });

  it('looks up known skins and falls back to the default for unknown ids', () => {
    const paid = SKINS.find((skin) => skin.id !== DEFAULT_SKIN_ID)!;
    expect(skinById(paid.id)).toEqual(paid);
    expect(skinById('missing')).toEqual(skinById(DEFAULT_SKIN_ID));
    expect(isKnownSkinId(paid.id)).toBe(true);
    expect(isKnownSkinId('missing')).toBe(false);
  });

  it('gives every skin its own character', () => {
    const characters = SKINS.map((skin) => skin.character);
    expect(new Set(characters).size).toBe(SKINS.length);
  });

  it('buys a skin once, deducts its cost and equips it without mutating inputs', () => {
    const paid = SKINS.find((skin) => skin.id !== DEFAULT_SKIN_ID)!;
    const skins = createSkinState();
    const wallet = walletWith(paid.cost + 5);
    const skinsCopy = structuredClone(skins);
    const walletCopy = structuredClone(wallet);

    const result = buySkin(skins, wallet, paid.id);

    expect(result.ok).toBe(true);
    if (!result.ok) {
      return;
    }
    expect(result.skin).toEqual(paid);
    expect(result.wallet).toEqual({
      coins: 5,
      rewardedStationIds: ['hardware'],
    });
    expect(result.skins).toEqual({
      ownedSkinIds: [DEFAULT_SKIN_ID, paid.id],
      equippedSkinId: paid.id,
    });
    expect(skins).toEqual(skinsCopy);
    expect(wallet).toEqual(walletCopy);
  });

  it('rejects buying an unknown, owned or unaffordable skin without changes', () => {
    const paid = SKINS.find((skin) => skin.id !== DEFAULT_SKIN_ID)!;
    const skins = createSkinState();

    expect(buySkin(skins, walletWith(100), 'missing')).toEqual({
      ok: false,
      reason: 'unknown-skin',
    });
    expect(buySkin(skins, walletWith(100), DEFAULT_SKIN_ID)).toEqual({
      ok: false,
      reason: 'already-owned',
    });
    expect(buySkin(skins, walletWith(paid.cost - 1), paid.id)).toEqual({
      ok: false,
      reason: 'not-enough-coins',
    });
  });

  it('equips an owned skin without changing coins or mutating inputs', () => {
    const paid = SKINS.find((skin) => skin.id !== DEFAULT_SKIN_ID)!;
    const skins = {
      ownedSkinIds: [DEFAULT_SKIN_ID, paid.id],
      equippedSkinId: paid.id,
    };
    const copy = structuredClone(skins);

    const result = equipSkin(skins, DEFAULT_SKIN_ID);

    expect(result.ok).toBe(true);
    if (!result.ok) {
      return;
    }
    expect(result.skin).toEqual(skinById(DEFAULT_SKIN_ID));
    expect(result.skins).toEqual({
      ownedSkinIds: [DEFAULT_SKIN_ID, paid.id],
      equippedSkinId: DEFAULT_SKIN_ID,
    });
    expect(skins).toEqual(copy);
  });

  it('rejects equipping an unknown or unowned skin without changes', () => {
    const paid = SKINS.find((skin) => skin.id !== DEFAULT_SKIN_ID)!;
    const skins = createSkinState();

    expect(equipSkin(skins, 'missing')).toEqual({
      ok: false,
      reason: 'unknown-skin',
    });
    expect(equipSkin(skins, paid.id)).toEqual({
      ok: false,
      reason: 'not-owned',
    });
  });
});
