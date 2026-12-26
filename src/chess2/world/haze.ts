// How much haze lies on every spot of the map, and how it goes and comes: it opens as a round front around
// whoever walks into it, and creeps back when they have left. Only numbers: what they look like is up to the
// shaders, and the tests can look at them.

/** Spots along one cell. */
export const SPOTS = 8;
/** The byte of the thickest haze at rest. The front piles up a little more than that. */
export const FULL = 200;

/**
 * Haze begins at the border of its cell, or a little behind it where it is frayed, and gets thicker so fast: nothing of it
 * lies on a cell that is seen, and the middle of every other cell has some.
 */
const [STEEP, FRAYED] = [2.1, 0.3];
const [GOES_MS, COMES_MS] = [950, 2100];
/** The front runs one cell in so many milliseconds. */
const FRONT_MS = 105;

/** Somebody of the own side on the way: where they are, and when. */
export interface Walk {
  places: readonly { x: number; z: number; at: number }[];
  /** How fast the haze opens around them, in milliseconds for a cell. */
  pace?: number;
}
/** Somebody of the own side who is gone: nobody looks around there any more. */
export interface Gone {
  x: number;
  z: number;
  at: number;
}

export interface Haze {
  /**
   * Four bytes for every spot: how thick the haze is (FULL at rest), how much it is torn up just now, and how far it has
   * been pushed to the right and down (128 is not at all).
   */
  readonly data: Uint8Array;
  /** It should lie like this from now on, one number from 0 to 1 for every cell. */
  settle(goal: Float32Array, now: number, walks?: readonly Walk[], gone?: readonly Gone[]): void;
  /** Time goes by. Tells whether anything has changed. */
  blow(now: number): boolean;
  /** Everything is at its goal at once. */
  jump(): void;
  readonly moves: boolean;
  /** In the middle of a cell, 0 to 1. */
  at(cell: number): number;
}

const ease = (share: number): number => share * share * (3 - 2 * share);

/** Smooth lots from 0 to 1, the same every time: neither the front nor the border at rest is a clean line. */
function lots(wide: number, count: number): Float32Array {
  const lot = (x: number, y: number): number => {
    const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
    return n - Math.floor(n);
  };
  const out = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const smooth = (fine: number): number => {
      const [x, y] = [((i % wide) / SPOTS) * fine, (Math.floor(i / wide) / SPOTS) * fine];
      const [cx, cy] = [Math.floor(x), Math.floor(y)];
      const [px, py] = [ease(x - cx), ease(y - cy)];
      const row = (y_: number): number => lot(cx, y_) * (1 - px) + lot(cx + 1, y_) * px;
      return row(cy) * (1 - py) + row(cy + 1) * py;
    };
    out[i] = 0.65 * smooth(1.3) + 0.35 * smooth(2.9);
  }
  return out;
}

/** For a map of so many cells, whose middle is the middle of the world. */
export function createHaze(width: number, height: number): Haze {
  const [cellCount, wide, count] = [width * height, width * SPOTS, width * height * SPOTS * SPOTS];
  const data = new Uint8Array(count * 4);
  const [is, from, goal] = [new Float32Array(count), new Float32Array(count), new Float32Array(count)];
  /** When the haze of a spot begins to change. */
  const start = new Float64Array(count);
  /** Which way it is pushed. */
  const [right, down] = [new Float32Array(count), new Float32Array(count)];
  const rough = lots(wide, count);
  const cells = new Float32Array(cellCount).fill(-1);
  let moving: number[] = [];
  const onMove = new Uint8Array(count);

  const write = (spot: number, thick: number, torn: number, push: number): void => {
    data[spot * 4] = Math.round(Math.min(255, thick * FULL));
    data[spot * 4 + 1] = Math.round(255 * torn);
    data[spot * 4 + 2] = Math.round(128 + 127 * push * (right[spot] ?? 0));
    data[spot * 4 + 3] = Math.round(128 + 127 * push * (down[spot] ?? 0));
  };
  const rest = (spot: number): void => {
    is[spot] = goal[spot] ?? 0;
    onMove[spot] = 0;
    write(spot, is[spot] ?? 0, 0, 0);
  };

  /** When the front gets there, and from where it comes. */
  const opens = (x: number, z: number, now: number, walks: readonly Walk[]): [at: number, dx: number, dz: number] => {
    let [first, dx, dz] = [Infinity, 0, 0];
    for (const { places, pace = FRONT_MS } of walks) {
      for (const place of places) {
        const far = Math.hypot(x - place.x, z - place.z);
        const at = place.at + Math.max(0, far - 0.6) * pace;
        if (at < first) [first, dx, dz] = [at, (x - place.x) / (far || 1), (z - place.z) / (far || 1)];
      }
    }
    return first === Infinity ? [now, 0, 0] : [first, dx, dz];
  };
  /** When it comes back: from the far side first, after those who looked around there have gone. */
  const closes = (x: number, z: number, now: number, walks: readonly Walk[], gone: readonly Gone[]): [at: number, dx: number, dz: number] => {
    for (const lost of gone) {
      const far = Math.hypot(x - lost.x, z - lost.z);
      if (far < 6) return [lost.at + 250 + Math.max(0, 5 - far) * 130, (x - lost.x) / (far || 1), (z - lost.z) / (far || 1)];
    }
    let [last, dx, dz] = [now, 0, 0];
    for (const { places } of walks) {
      let [near, passed] = [6, -1];
      for (const place of places) {
        const far = Math.hypot(x - place.x, z - place.z);
        if (far < near) [near, passed] = [far, place.at + 200];
      }
      const end = places.at(-1);
      if (!end || passed <= last) continue;
      const far = Math.hypot(x - end.x, z - end.z) || 1;
      [last, dx, dz] = [passed, (x - end.x) / far, (z - end.z) / far];
    }
    return [last, dx, dz];
  };

  return {
    data,
    settle(next, now, walks = [], gone = []) {
      const at = (column: number, row: number): number =>
        next[Math.min(height - 1, Math.max(0, row)) * width + Math.min(width - 1, Math.max(0, column))] ?? 0;
      const was = (column: number, row: number): number =>
        cells[Math.min(height - 1, Math.max(0, row)) * width + Math.min(width - 1, Math.max(0, column))] ?? 0;
      for (let cell = 0; cell < cellCount; cell++) {
        const [column, row] = [cell % width, Math.floor(cell / width)];
        const around: [number, number, number][] = [];
        let [isEven, isNew] = [true, false];
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const value = at(column + dx, row + dy);
            around.push([dx, dy, value]);
            if (value !== next[cell]) isEven = false;
            if (value !== was(column + dx, row + dy)) isNew = true;
          }
        }
        if (!isNew) continue;
        for (let i = 0; i < SPOTS * SPOTS; i++) {
          const [px, py] = [((i % SPOTS) + 0.5) / SPOTS, (Math.floor(i / SPOTS) + 0.5) / SPOTS];
          let value = next[cell] ?? 0;
          const spot = (row * SPOTS + Math.floor(i / SPOTS)) * wide + column * SPOTS + (i % SPOTS);
          if (!isEven) for (const [dx, dy, other] of around) value = Math.min(value, other + STEEP * Math.max(0, Math.hypot(Math.max(dx - px, 0, px - dx - 1), Math.max(dy - py, 0, py - dy - 1)) - FRAYED * (rough[spot] ?? 0)));
          value = Math.fround(value);
          if (goal[spot] === value) continue;
          goal[spot] = value;
          from[spot] = is[spot] ?? 0;
          const [x, z] = [column + px - width / 2, row + py - height / 2];
          const isGoing = value < (is[spot] ?? 0);
          const [begins, dx, dz] = isGoing ? opens(x, z, now, walks) : closes(x, z, now, walks, gone);
          start[spot] = begins + (rough[spot] ?? 0) * (isGoing ? 170 : 420);
          right[spot] = dx;
          down[spot] = dz;
          if (!onMove[spot]) moving.push(spot);
          onMove[spot] = 1;
        }
      }
      cells.set(next);
    },
    blow(now) {
      if (moving.length === 0) return false;
      let changed = false;
      moving = moving.filter((spot) => {
        const [old, end] = [from[spot] ?? 0, goal[spot] ?? 0];
        const isGoing = end < old;
        const share = (now - (start[spot] ?? 0)) / (isGoing ? GOES_MS : COMES_MS);
        if (share <= 0) return true;
        changed = true;
        if (share >= 1) {
          rest(spot);
          return false;
        }
        const torn = 4 * share * (1 - share) * Math.sqrt(Math.abs(end - old)) * (isGoing ? 1 : 0.6);
        const thick = old + (end - old) * ease(share);
        // The front pushes it together before it tears, and carries it away. What stays, or comes back, ends where it belongs.
        const pile = isGoing ? 0.26 * old * ease(Math.min(1, share * 5)) * (1 - ease(Math.min(1, share * 2))) : 0;
        const push = isGoing ? (end > 0.05 ? 4 * share * (1 - share) : 1 - (1 - share) * (1 - share)) : 1 - ease(share);
        is[spot] = thick + pile;
        write(spot, thick + pile, torn, push);
        return true;
      });
      return changed;
    },
    jump() {
      for (const spot of moving) rest(spot);
      moving = [];
    },
    get moves() {
      return moving.length > 0;
    },
    at: (cell) => {
      const spot = (Math.floor(cell / width) * SPOTS + SPOTS / 2) * wide + (cell % width) * SPOTS + SPOTS / 2;
      return is[spot] ?? 0;
    },
  };
}
