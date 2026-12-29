import { describe, expect, it } from 'vitest';
import { createWallet } from './coins';
import { decodeWallet, encodeWallet, SAVE_VERSION } from './save';

describe('save', () => {
  it('round-trips a wallet', () => {
    const wallet = { coins: 30, rewardedStationIds: ['hardware', 'networks'] };
    expect(decodeWallet(encodeWallet(wallet))).toEqual(wallet);
  });

  it('saves and restores an empty wallet', () => {
    expect(decodeWallet(encodeWallet(createWallet()))).toEqual(createWallet());
  });

  it('removes duplicate station ids', () => {
    const raw = JSON.stringify({
      version: SAVE_VERSION,
      coins: 10,
      rewardedStationIds: ['hardware', 'hardware'],
    });
    expect(decodeWallet(raw)).toEqual({
      coins: 10,
      rewardedStationIds: ['hardware'],
    });
  });

  it('rejects malformed or invalid save data', () => {
    const invalid = [
      '{bad',
      'null',
      '[]',
      JSON.stringify({ version: SAVE_VERSION, coins: '10', rewardedStationIds: [] }),
      JSON.stringify({ version: SAVE_VERSION, coins: -10, rewardedStationIds: [] }),
      JSON.stringify({ version: SAVE_VERSION, coins: 1.5, rewardedStationIds: [] }),
      JSON.stringify({ version: SAVE_VERSION, coins: 10, rewardedStationIds: 'hardware' }),
      JSON.stringify({ version: SAVE_VERSION, coins: 10, rewardedStationIds: ['unknown'] }),
      JSON.stringify({ version: SAVE_VERSION, coins: 10, rewardedStationIds: [42] }),
    ];
    for (const raw of invalid) {
      expect(decodeWallet(raw)).toEqual(createWallet());
    }
  });

  it('falls back to an empty wallet for missing or unknown versions', () => {
    expect(
      decodeWallet(JSON.stringify({ coins: 10, rewardedStationIds: [] })),
    ).toEqual(createWallet());
    expect(
      decodeWallet(
        JSON.stringify({ version: SAVE_VERSION + 1, coins: 10, rewardedStationIds: [] }),
      ),
    ).toEqual(createWallet());
  });

  it('does not mutate the input wallet', () => {
    const wallet = { coins: 10, rewardedStationIds: ['hardware'] };
    encodeWallet(wallet);
    decodeWallet(encodeWallet(wallet));
    expect(wallet).toEqual({ coins: 10, rewardedStationIds: ['hardware'] });
  });
});
