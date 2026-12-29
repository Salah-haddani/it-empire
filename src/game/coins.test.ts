import { describe, expect, it } from 'vitest';
import {
  awardCoinsForStation,
  COINS_PER_CORRECT_ANSWER,
  createWallet,
} from './coins';

describe('coins', () => {
  it('starts at zero with no rewarded stations', () => {
    const wallet = createWallet();
    expect(wallet.coins).toBe(0);
    expect(wallet.rewardedStationIds).toEqual([]);
  });

  it('awards coins the first time a station is answered correctly', () => {
    const wallet = createWallet();
    const result = awardCoinsForStation(wallet, 'hardware');

    expect(result.awarded).toBe(COINS_PER_CORRECT_ANSWER);
    expect(result.wallet.coins).toBe(COINS_PER_CORRECT_ANSWER);
    expect(result.wallet.rewardedStationIds).toEqual(['hardware']);
  });

  it('does not award coins twice for the same station', () => {
    const first = awardCoinsForStation(createWallet(), 'hardware');
    const second = awardCoinsForStation(first.wallet, 'hardware');

    expect(second.awarded).toBe(0);
    expect(second.wallet.coins).toBe(COINS_PER_CORRECT_ANSWER);
    expect(second.wallet.rewardedStationIds).toEqual(['hardware']);
  });

  it('awards coins for a different station', () => {
    const first = awardCoinsForStation(createWallet(), 'hardware');
    const second = awardCoinsForStation(first.wallet, 'software');

    expect(second.awarded).toBe(COINS_PER_CORRECT_ANSWER);
    expect(second.wallet.coins).toBe(COINS_PER_CORRECT_ANSWER * 2);
    expect(second.wallet.rewardedStationIds).toEqual(['hardware', 'software']);
  });

  it('does not mutate the previous wallet', () => {
    const wallet = createWallet();
    const result = awardCoinsForStation(wallet, 'hardware');

    expect(wallet.coins).toBe(0);
    expect(wallet.rewardedStationIds).toEqual([]);
    expect(result.wallet).not.toBe(wallet);
  });
});
