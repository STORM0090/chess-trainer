// Which board the player looks at: the one in 3D, or the flat one. It is only a wish of this device, so it
// does not matter when it is lost.

const KEY = 'chess2-sea-flat';

export function isFlat(): boolean {
  try {
    return localStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
}

export function keepFlat(flat: boolean): void {
  try {
    if (flat) localStorage.setItem(KEY, '1');
    else localStorage.removeItem(KEY);
  } catch {
    // Without a storage the next visit begins in 3D.
  }
}
