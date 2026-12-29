export interface CoinCounter {
  setCoins(coins: number): void;
}

/** Plain DOM overlay showing the player's current coin balance. */
export function createCoinCounter(container: HTMLElement): CoinCounter {
  const counter = document.createElement('div');
  counter.className = 'coin-counter';
  counter.setAttribute('role', 'status');
  counter.setAttribute('aria-live', 'polite');
  counter.textContent = 'Coins: 0';
  container.append(counter);

  return {
    setCoins(coins: number): void {
      counter.textContent = `Coins: ${coins}`;
    },
  };
}
