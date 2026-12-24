// When it is winter in the app: from 1 December to 15 January by the date of the device.
// Whoever switched the snow off has it again the next winter, so what is remembered is the winter
// that was switched off, not a switch.

/** The winter that this moment belongs to, named by the year in which it began. */
export function winterOf(ms: number): number | undefined {
  const date = new Date(ms);
  const year = date.getFullYear();
  if (date.getMonth() === 11) return year;
  return date.getMonth() === 0 && date.getDate() <= 15 ? year - 1 : undefined;
}

/** Whether it snows now. `winterOff` is the winter that the player switched off. */
export function snowsAt(ms: number, winterOff: number | null): boolean {
  const winter = winterOf(ms);
  return winter !== undefined && winter !== winterOff;
}
