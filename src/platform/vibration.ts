// Short vibrations. Android only: Safari has no `navigator.vibrate`, and a desktop browser
// has the function but nothing to vibrate, so a touch screen is asked for as well. The
// installed app needs the VIBRATE permission in the Android manifest.

export function canVibrate(): boolean {
  return typeof navigator.vibrate === 'function' && navigator.maxTouchPoints > 0;
}

export function vibrate(pattern: number | number[]): void {
  if (canVibrate()) navigator.vibrate(pattern);
}
