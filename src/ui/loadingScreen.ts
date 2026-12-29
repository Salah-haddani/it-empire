import type { AssetLoadProgress } from '../render/assets';

export interface LoadingScreenOptions {
  onRetry(): void;
  onContinue(): void;
}

export interface LoadingScreen {
  setProgress(progress: AssetLoadProgress): void;
  showFailure(failedCount: number): void;
  startRetry(): void;
  hide(): void;
}

/** Full-screen loading overlay with progress, retry and fallback continue. */
export function createLoadingScreen(
  container: HTMLElement,
  options: LoadingScreenOptions,
): LoadingScreen {
  const overlay = document.createElement('div');
  overlay.className = 'loading-screen';

  const card = document.createElement('div');
  card.className = 'loading-card';
  card.setAttribute('role', 'dialog');
  card.setAttribute('aria-modal', 'true');
  card.setAttribute('aria-labelledby', 'loading-title');

  const title = document.createElement('h1');
  title.id = 'loading-title';
  title.className = 'loading-title';
  title.textContent = 'IT Empire';

  const status = document.createElement('p');
  status.className = 'loading-status';
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');

  const bar = document.createElement('div');
  bar.className = 'loading-progress';
  bar.setAttribute('role', 'progressbar');
  bar.setAttribute('aria-label', 'Model loading progress');
  bar.setAttribute('aria-valuemin', '0');
  bar.setAttribute('aria-valuemax', '100');
  bar.setAttribute('aria-valuenow', '0');

  const fill = document.createElement('div');
  fill.className = 'loading-progress-fill';
  bar.append(fill);

  const failure = document.createElement('div');
  failure.className = 'loading-failure';
  failure.hidden = true;

  const error = document.createElement('p');
  error.className = 'loading-error';
  error.setAttribute('role', 'alert');

  const actions = document.createElement('div');
  actions.className = 'loading-actions';

  const retryButton = document.createElement('button');
  retryButton.type = 'button';
  retryButton.className = 'loading-button primary';
  retryButton.textContent = 'Retry';

  const continueButton = document.createElement('button');
  continueButton.type = 'button';
  continueButton.className = 'loading-button';
  continueButton.textContent = 'Continue with simple shapes';

  actions.append(retryButton, continueButton);
  failure.append(error, actions);
  card.append(title, status, bar, failure);
  overlay.append(card);
  container.append(overlay);

  let lastFinished = -1;

  retryButton.addEventListener('click', () => {
    options.onRetry();
  });

  continueButton.addEventListener('click', () => {
    options.onContinue();
  });

  return {
    setProgress(progress: AssetLoadProgress): void {
      const percent = Math.round(
        Math.min(1, Math.max(0, progress.fraction)) * 100,
      );
      fill.style.width = `${percent}%`;
      bar.setAttribute('aria-valuenow', String(percent));

      if (progress.finished !== lastFinished) {
        lastFinished = progress.finished;
        status.textContent =
          progress.total > 0
            ? `Loading models… ${progress.finished} / ${progress.total}`
            : 'Loading models…';
      }
    },

    showFailure(failedCount: number): void {
      status.textContent = `${failedCount} ${
        failedCount === 1 ? 'model' : 'models'
      } could not be loaded.`;
      error.textContent = 'Check your connection and try again.';
      retryButton.disabled = false;
      continueButton.disabled = false;
      failure.hidden = false;
      retryButton.focus({ preventScroll: true });
    },

    startRetry(): void {
      failure.hidden = true;
      retryButton.disabled = true;
      continueButton.disabled = true;
      lastFinished = -1;
      status.textContent = 'Retrying models…';
    },

    hide(): void {
      overlay.remove();
    },
  };
}
