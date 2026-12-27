// Where the eye stands over a map in 3D. Only numbers, so the tests can ask where a cell is on
// the screen. A cell is 1 wide, x goes to the right, z towards the player, the middle of the map is 0.
// Places on the screen are parts of the picture, from its top left corner.

import { groundOf, project, rayAt, SLOPE, within, type View } from '../../ui/board3d/camera.ts';
import type { Vec } from '../../ui/piece3d/shape.ts';
import { RIM } from '../world/picture.ts';
import { HEIGHT, WIDTH, cellOf, distance, topOf, xOf, yOf, type Size } from '../sea/map.ts';

export interface Eye {
  /** The place on the ground in the middle of the picture. */
  x: number;
  z: number;
  /** Turned around the map, and how steeply it looks down, in radians. */
  yaw: number;
  pitch: number;
  /** How far away the eye is, in cells. */
  far: number;
}

export const LIMITS = { lowest: 0.55, highest: Math.PI / 2, nearest: 14 };
/** How the map stands before anybody has turned it. */
export const SLANT = 0.98;
/** So high things may stand at the edge of the map: mountains, clouds, towers. */
const TALL = 1.1;

const dot = (a: Vec, b: Vec): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

export function viewOf({ x, z, yaw, pitch, far }: Eye, aspect: number): View {
  const [cy, sy, cp, sp] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch)];
  const right: Vec = [cy, 0, -sy];
  const up: Vec = [-sp * sy, cp, -sp * cy];
  const back: Vec = [cp * sy, sp, cp * cy];
  const eye: Vec = [x + back[0] * far, back[1] * far, z + back[2] * far];
  const [first, last] = [Math.max(1, far - 34), far + 40];
  const [across, down] = [1 / SLOPE / aspect, 1 / SLOPE];
  const [deep, start] = [(last + first) / (last - first), (-2 * last * first) / (last - first)];
  const column = (r: number, u: number, b: number, more = 0): number[] => [across * r, down * u, -deep * b + more, -b];
  const matrix = [0, 1, 2].flatMap((k) => column(right[k] ?? 0, up[k] ?? 0, back[k] ?? 0));
  return { matrix: [...matrix, ...column(-dot(eye, right), -dot(eye, up), -dot(eye, back), start)], eye, right, up, back, aspect, shift: [0, 0] };
}

/** From so far away all these places are in the picture, and in its middle. */
export function fitted(places: readonly Vec[], yaw: number, pitch: number, aspect: number, margin = 0.02): Eye {
  const eye: Eye = { x: 0, z: 0, yaw, pitch, far: 60 };
  for (let round = 0; round < 12; round++) {
    const view = viewOf(eye, aspect);
    let [left, right, low, high] = [Infinity, -Infinity, Infinity, -Infinity];
    for (const place of places) {
      const [across, down] = project(view, place);
      const [px, py] = [2 * across - 1, 1 - 2 * down];
      [left, right, low, high] = [Math.min(left, px), Math.max(right, px), Math.min(low, py), Math.max(high, py)];
    }
    const [dx, dy] = [((left + right) / 2) * eye.far * SLOPE * aspect, (((low + high) / 2) * eye.far * SLOPE) / Math.sin(pitch)];
    eye.x += Math.cos(yaw) * dx - Math.sin(yaw) * dy;
    eye.z += -Math.sin(yaw) * dx - Math.cos(yaw) * dy;
    eye.far *= Math.max(right - left, high - low) / 2 / (1 - margin);
  }
  return eye;
}

/** Between two places of the eye, `share` from 0 to 1; it turns the shorter way round. */
export function between(a: Eye, b: Eye, share: number): Eye {
  const part = (from: number, to: number): number => from + (to - from) * share;
  const turn = b.yaw - a.yaw - 2 * Math.PI * Math.round((b.yaw - a.yaw) / (2 * Math.PI));
  return { x: part(a.x, b.x), z: part(a.z, b.z), yaw: a.yaw + turn * share, pitch: part(a.pitch, b.pitch), far: Math.exp(part(Math.log(a.far), Math.log(b.far))) };
}

type Place = readonly [across: number, down: number];

/** Everything that depends on how large the map is. */
export function cameraFor(size: Size) {
  const { width, height } = size;
  const top = topOf(size);

  const middleOf = (cell: number): [x: number, z: number] => [xOf(cell) + 0.5 - width / 2, yOf(cell) - top + 0.5 - height / 2];

  /** The cell at a place on the ground, or -1 beside the map. */
  function cellAt(x: number, z: number): number {
    const [column, row] = [Math.floor(x + width / 2), Math.floor(z + height / 2)];
    return column < 0 || row < 0 || column >= width || row >= height ? -1 : cellOf(column, top + row);
  }

  const [EDGE_X, EDGE_Z] = [width / 2 + RIM, height / 2 + RIM];
  const CORNERS: Vec[] = [-1, 1].flatMap((x) =>
    [-1, 1].flatMap((z): Vec[] => [
      [x * EDGE_X, 0, z * EDGE_Z],
      [(x * width) / 2, TALL, (z * height) / 2],
    ]),
  );

  /** The whole map with its frame. */
  const whole = (aspect: number, yaw = 0, pitch = SLANT): Eye => fitted(CORNERS, yaw, pitch, aspect);

  /** All these cells, with room for the pieces that stand there, low in the picture: before an army there is more to see than behind it. */
  function around(cells: readonly number[], aspect: number): Eye {
    const places = cells.flatMap((cell): Vec[] => {
      const [x, z] = middleOf(cell);
      return [-0.6, 0.6].flatMap((dx): Vec[] => [[x + dx, 0, z - 0.7], [x + dx, 0, z + 0.7], [x + dx * 0.5, 1.4, z]]);
    });
    const middle = kept(fitted(places, 0, SLANT, aspect), aspect);
    let eye = middle;
    for (let up = 0.25; up <= 4; up += 0.25) {
      const next = kept({ ...middle, z: middle.z - up }, aspect);
      const view = viewOf(next, aspect);
      if (places.some((place) => project(view, place)[1] > 0.84)) break;
      eye = next;
    }
    return eye;
  }

  /**
   * The first look: the own army, so near that one knows a bishop from a pawn. It is never farther away than the
   * eight files of an army need, or `room` times that; whoever has gone farther from the king is left out.
   */
  function beginning(own: readonly number[], king: number, aspect: number, room = 1.02): Eye {
    const files = Array.from({ length: 8 }, (_, i) => king - 4 + i);
    const { far } = around([...files, ...files.map((cell) => cell - WIDTH)], aspect);
    const near = [...own].sort((a, b) => distance(a, king) - distance(b, king));
    for (; near.length > 1; near.pop()) {
      const eye = around(near, aspect);
      if (eye.far <= far * room) return kept({ ...eye, far: Math.max(eye.far, far * 0.8) }, aspect);
    }
    return kept({ ...around([king], aspect), far: far * 0.8 }, aspect);
  }

  /** Keeps the eye above the map. Any cell can be brought into the middle, but from far away the whole map stays in the picture. */
  function kept({ x, z, yaw, pitch, far }: Eye, aspect: number): Eye {
    const turned = yaw - 2 * Math.PI * Math.round(yaw / (2 * Math.PI));
    const steep = within(pitch, LIMITS.lowest, LIMITS.highest);
    const all = whole(aspect, turned, steep);
    const near = within(far, Math.min(LIMITS.nearest, all.far), all.far);
    const free = within((1 - near / all.far) / 0.3, 0, 1);
    const hold = (value: number, middle: number, half: number): number => within(value, middle + (-half - middle) * free, middle + (half - middle) * free);
    return { yaw: turned, pitch: steep, far: near, x: hold(x, all.x, width / 2), z: hold(z, all.z, height / 2) };
  }

  /** The map goes with the fingers: what was at the first place comes to the second one. */
  function dragged(before: Eye, after: Eye, aspect: number, from: Place, to: Place): Eye {
    const [was, is] = [groundOf(rayAt(viewOf(before, aspect), ...from)), groundOf(rayAt(viewOf(after, aspect), ...to))];
    if (!was || !is) return kept(after, aspect);
    return kept({ ...after, x: after.x + was[0] - is[0], z: after.z + was[1] - is[1] }, aspect);
  }

  /** One finger. */
  const pushed = (eye: Eye, aspect: number, from: Place, to: Place): Eye => dragged(eye, eye, aspect, from, to);

  /** Two fingers: `ratio` is how much farther apart they are, `spin` by how much the line between them has turned, clockwise. */
  function pinched(eye: Eye, aspect: number, ratio: number, spin: number, from: Place, to: Place): Eye {
    const next = kept({ ...eye, far: eye.far / ratio, yaw: eye.yaw + spin }, aspect);
    return dragged(eye, next, aspect, from, to);
  }

  /** Two fingers up or down together, in parts of the height of the picture. */
  const leaned = (eye: Eye, aspect: number, by: number): Eye => kept({ ...eye, pitch: eye.pitch + by * 1.6 }, aspect);

  /** The same distance and direction, but this cell in the middle. */
  function towards(eye: Eye, aspect: number, cell: number): Eye {
    const [x, z] = middleOf(cell);
    return kept({ ...eye, x, z }, aspect);
  }

  /** Where the middle of a cell is seen. */
  function placeOf(eye: Eye, aspect: number, cell: number): [across: number, down: number] {
    const [x, z] = middleOf(cell);
    return project(viewOf(eye, aspect), [x, 0, z]);
  }

  function isInSight(eye: Eye, aspect: number, cell: number): boolean {
    return placeOf(eye, aspect, cell).every((part) => part > 0.07 && part < 0.93);
  }

  /** The cell under a place of the picture, -1 beside the map. */
  function cellUnder(eye: Eye, aspect: number, across: number, down: number): number {
    const ground = groundOf(rayAt(viewOf(eye, aspect), across, down));
    return ground ? cellAt(...ground) : -1;
  }

  /** The part of the ground that is in the picture, corner after corner, in cells from the far left one. */
  function outlineOf(eye: Eye, aspect: number): [x: number, y: number][] {
    const view = viewOf(eye, aspect);
    return ([[0, 0], [1, 0], [1, 1], [0, 1]] as const).map(([across, down]) => {
      const [x, z] = groundOf(rayAt(view, across, down)) ?? [0, 0];
      return [x + width / 2, z + height / 2];
    });
  }

  return { middleOf, cellAt, whole, beginning, kept, pushed, pinched, leaned, towards, placeOf, isInSight, cellUnder, outlineOf };
}
export type Camera = ReturnType<typeof cameraFor>;

/** Over the big map. */
export const { middleOf, cellAt, whole, beginning, kept, pushed, pinched, leaned, towards, placeOf, isInSight, cellUnder, outlineOf } = cameraFor({ width: WIDTH, height: HEIGHT });
