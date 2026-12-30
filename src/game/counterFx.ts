import { MAX_FRAME_DELTA } from './movement';

/** Seconds a coin count animation takes, whatever the distance to cover. */
export const COIN_COUNT_SECONDS = 0.6;

export interface CoinCountState {
  /** Balance shown to the player right now. */
  readonly displayed: number;
  /** Balance the current count started from. */
  readonly from: number;
  /** Balance the display is easing toward. */
  readonly target: number;
  /** Seconds the current count was set up with; 0 when settled. */
  readonly duration: number;
  /** Seconds of easing left; 0 once the display shows the target. */
  readonly remaining: number;
}

export function createCoinCountState(coins: number): CoinCountState {
  return {
    displayed: coins,
    from: coins,
    target: coins,
    duration: 0,
    remaining: 0,
  };
}

/**
 * Points the counter at a new balance. A non-positive duration shows the
 * target at once (reduced motion); otherwise the display eases toward it,
 * starting over from the value currently shown.
 */
export function setCoinTarget(
  state: CoinCountState,
  target: number,
  durationSeconds: number = COIN_COUNT_SECONDS,
): CoinCountState {
  if (durationSeconds <= 0) {
    return createCoinCountState(target);
  }
  if (state.target === target && state.remaining === 0) {
    return state;
  }
  return {
    displayed: state.displayed,
    from: state.displayed,
    target,
    duration: durationSeconds,
    remaining: durationSeconds,
  };
}

/** Advances the eased count by one frame step, landing exactly on the target. */
export function stepCoinCount(
  state: CoinCountState,
  deltaSeconds: number,
): CoinCountState {
  if (state.remaining <= 0 || state.duration <= 0) {
    return state;
  }
  const dt = Math.min(Math.max(deltaSeconds, 0), MAX_FRAME_DELTA);
  if (dt === 0) {
    return state;
  }
  const remaining = state.remaining - dt;
  if (remaining <= 0) {
    return {
      displayed: state.target,
      from: state.target,
      target: state.target,
      duration: state.duration,
      remaining: 0,
    };
  }
  const progress = 1 - remaining / state.duration;
  // Ease-out cubic: quick start, gentle landing on the new balance.
  const eased = 1 - (1 - progress) ** 3;
  const value = state.from + (state.target - state.from) * eased;
  return { ...state, displayed: Math.round(value), remaining };
}
