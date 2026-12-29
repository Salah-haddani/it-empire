export const COINS_PER_CORRECT_ANSWER = 10;

export interface Wallet {
  readonly coins: number;
  readonly rewardedStationIds: readonly string[];
}

export interface CoinAward {
  readonly wallet: Wallet;
  readonly awarded: number;
}

export function createWallet(): Wallet {
  return { coins: 0, rewardedStationIds: [] };
}

export function awardCoinsForStation(
  wallet: Wallet,
  stationId: string,
): CoinAward {
  if (wallet.rewardedStationIds.includes(stationId)) {
    return { wallet, awarded: 0 };
  }

  return {
    wallet: {
      coins: wallet.coins + COINS_PER_CORRECT_ANSWER,
      rewardedStationIds: [...wallet.rewardedStationIds, stationId],
    },
    awarded: COINS_PER_CORRECT_ANSWER,
  };
}
