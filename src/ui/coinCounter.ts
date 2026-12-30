import {
  COIN_COUNT_SECONDS,
  createCoinCountState,
  setCoinTarget,
  stepCoinCount,
  type CoinCountState,
} from '../game/counterFx';

export interface CoinCounterOptions {
  /** False under prefers-reduced-motion: balances appear without counting. */
  readonly motion: boolean;
}

export interface CoinCounter {
  /** Points the counter at a new balance; the display eases toward it. */
  setCoins(coins: number): void;
  /** Advances the count animation; call once per frame. */
  update(deltaSeconds: number): void;
}

const COIN_ICON = `<svg viewBox="0 0 24 24" aria-hidden="true">
  <circle cx="12" cy="12" r="9.5" fill="#ffcc33" stroke="#c98f1b" stroke-width="1.5"/>
  <circle cx="12" cy="12" r="5.5" fill="none" stroke="#c98f1b" stroke-width="1.5" opacity="0.7"/>
  <path d="M7.2 8.4a7.2 7.2 0 0 1 3.4-3" fill="none" stroke="#fff2c2" stroke-width="2" stroke-linecap="round"/>
</svg>`;

/** Top bar chip: gold coin icon and an eased count to the real balance. */
export function createCoinCounter(
  container: HTMLElement,
  options: CoinCounterOptions,
): CoinCounter {
  const chip = document.createElement('div');
  chip.className = 'coin-chip';

  const icon = document.createElement('span');
  icon.className = 'coin-icon';
  icon.innerHTML = COIN_ICON;

  const value = document.createElement('span');
  value.className = 'coin-value';
  value.setAttribute('aria-hidden', 'true');
  value.textContent = '0';

  // One polite announcement per settled balance instead of per frame.
  const live = document.createElement('span');
  live.className = 'sr-only';
  live.setAttribute('role', 'status');
  live.textContent = 'Coins: 0';

  chip.append(icon, value, live);
  container.append(chip);

  let state: CoinCountState = createCoinCountState(0);
  let announced = 0;

  function writeDisplayed(coins: number): void {
    value.textContent = String(coins);
  }

  function announceSettled(): void {
    if (announced !== state.target) {
      announced = state.target;
      live.textContent = `Coins: ${state.target}`;
    }
  }

  return {
    setCoins(coins: number): void {
      state = setCoinTarget(
        state,
        coins,
        options.motion ? COIN_COUNT_SECONDS : 0,
      );
      if (!options.motion) {
        writeDisplayed(coins);
      }
    },
    update(deltaSeconds: number): void {
      const before = state.displayed;
      state = stepCoinCount(state, deltaSeconds);
      if (state.displayed !== before) {
        writeDisplayed(state.displayed);
      }
      if (state.remaining === 0) {
        announceSettled();
      }
    },
  };
}
