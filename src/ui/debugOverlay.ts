export interface RenderStats {
  readonly calls: number;
  readonly triangles: number;
}

export interface DebugOverlay {
  update(deltaSeconds: number, stats: RenderStats): void;
}

const UPDATE_INTERVAL_SECONDS = 0.5;

/** Small stats overlay that only exists when the page is opened with `?debug`. */
export function createDebugOverlay(container: HTMLElement): DebugOverlay | null {
  if (!new URLSearchParams(window.location.search).has('debug')) {
    return null;
  }

  const overlay = document.createElement('div');
  overlay.className = 'debug-overlay';
  overlay.setAttribute('aria-hidden', 'true');
  overlay.textContent = '...';
  container.append(overlay);

  let elapsed = 0;
  let frames = 0;

  return {
    update(deltaSeconds: number, stats: RenderStats): void {
      elapsed += deltaSeconds;
      frames += 1;
      if (elapsed < UPDATE_INTERVAL_SECONDS) {
        return;
      }

      const fps = Math.round(frames / elapsed);
      overlay.textContent = `${fps} FPS · ${stats.calls} calls · ${stats.triangles} tris`;
      elapsed = 0;
      frames = 0;
    },
  };
}
