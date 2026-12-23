/**
 * Calls `resized` when an element has another size, also when only its real pixels are others: the
 * window went to a denser screen, or the page was zoomed. It ends with the signal.
 */
export function watchSize(element: HTMLElement, resized: () => void, signal: AbortSignal): void {
  const sizes = new ResizeObserver(resized);
  sizes.observe(element);
  signal.addEventListener('abort', () => sizes.disconnect());
  const watchDensity = (): void => {
    const now = window.matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`);
    const denser = (): void => {
      resized();
      watchDensity();
    };
    now.addEventListener('change', denser, { once: true, signal });
  };
  watchDensity();
}
