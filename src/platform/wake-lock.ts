// Keeps the screen on while the app works for minutes without a touch. With the screen off a
// phone freezes the page, and the engine with it. Where the browser cannot do it, nothing
// happens: the work can be continued by hand.

export async function withScreenOn<T>(work: () => Promise<T>): Promise<T> {
  let lock: WakeLockSentinel | undefined;
  let finished = false;
  const hold = async () => {
    try {
      const next = await navigator.wakeLock.request('screen');
      if (finished) await next.release();
      else lock = next;
    } catch {
      // Not supported, or refused (battery saver).
    }
  };
  // The browser lets the lock go whenever the page is hidden.
  const onVisible = () => {
    if (document.visibilityState === 'visible') void hold();
  };
  document.addEventListener('visibilitychange', onVisible);
  void hold();
  try {
    return await work();
  } finally {
    finished = true;
    document.removeEventListener('visibilitychange', onVisible);
    void lock?.release().catch(() => undefined);
  }
}
