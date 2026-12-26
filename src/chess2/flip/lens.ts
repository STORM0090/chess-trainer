// How the turned board is seen: the view of the 3D board of the trainer (board3d/camera.ts), put anywhere
// on a larger canvas, and moved there without a jump.

import { project, rayAt, viewOf } from '../../ui/board3d/camera.ts';
import type { Vec } from '../../ui/piece3d/shape.ts';

/** How the camera looks, and the square of the canvas in which the whole board just fits: its middle and its width. */
export type Look = [yaw: number, pitch: number, zoom: number, x: number, z: number, cx: number, cy: number, size: number];

export interface Lens {
  /** What is seen now, and where that is going. */
  readonly now: Look;
  readonly goal: Look;
  /** How fast it goes there. */
  quickness: number;
  /** Width by height of the board in the game: the same view needs the same shape. */
  shape: number;
  /** For the shaders: from a place of the room to the canvas. */
  readonly matrix: number[];
  readonly eye: Vec;
  /** The line of sight in the middle of the canvas, and how it changes to the right and upwards. */
  readonly sights: number[];
  steer(seconds: number): void;
  /** It is there at once. */
  jump(): void;
  /** Computes the picture of now, moved by so many points of the page. */
  focus(right?: number, down?: number): void;
  /** Where a place of the room is on the canvas. */
  onPage(at: Vec): [number, number];
}

export function createLens(canvas: HTMLCanvasElement, first: Look): Lens {
  const speed: Look = [0, 0, 0, 0, 0, 0, 0, 0];
  let [matrix, eye, sights]: [number[], Vec, number[]] = [[], [0, 1, 0], []];
  const lens: Lens = {
    now: [...first],
    goal: [...first],
    quickness: 5,
    shape: 1,
    get matrix() {
      return matrix;
    },
    get eye() {
      return eye;
    },
    get sights() {
      return sights;
    },
    steer(seconds) {
      const { now, goal, quickness } = lens;
      for (let i = 0; i < 8; i++) {
        // The way of a door closer: as fast as it goes without swinging.
        const [off, turn] = [(now[i] ?? 0) - (goal[i] ?? 0), Math.exp(-quickness * seconds)];
        const push = (speed[i] ?? 0) + off * quickness;
        now[i] = (goal[i] ?? 0) + (off + push * seconds) * turn;
        speed[i] = ((speed[i] ?? 0) - push * quickness * seconds) * turn;
      }
    },
    jump() {
      lens.goal.forEach((value, i) => (lens.now[i] = value));
      speed.fill(0);
    },
    focus(right = 0, down = 0) {
      const [yaw, pitch, zoom, x, z, cx, cy, size] = lens.now;
      const view = viewOf({ yaw, pitch, zoom, x, z }, lens.shape);
      const [wide, high, tall] = [canvas.clientWidth, canvas.clientHeight, size / lens.shape];
      const [sx, sy] = [size / wide, tall / high];
      const [dx, dy] = [(2 * (cx + right)) / wide - 1, 1 - (2 * (cy + down)) / high];
      const away = Math.hypot(view.eye[0], view.eye[1], view.eye[2]);
      const [near, far] = [Math.max(0.5, away - 17), away + 30];
      const [deep, start] = [(far + near) / (far - near), (-2 * far * near) / (far - near)];
      matrix = [0, 1, 2, 3].flatMap((column) => {
        const [a = 0, b = 0, , w = 0] = view.matrix.slice(column * 4, column * 4 + 4);
        return [a * sx + w * dx, b * sy + w * dy, deep * w + (column === 3 ? start : 0), w];
      });
      eye = view.eye;
      const ray = (px: number, py: number): Vec => rayAt(view, (px - cx) / size + 0.5, (py - cy) / tall + 0.5).way;
      const [middle, side, top] = [ray(wide / 2, high / 2), ray(wide, high / 2), ray(wide / 2, 0)];
      sights = [...middle, ...side.map((value, k) => value - (middle[k] ?? 0)), ...top.map((value, k) => value - (middle[k] ?? 0))];
    },
    onPage([x, y, z]) {
      const row = (k: number): number => (matrix[k] ?? 0) * x + (matrix[k + 4] ?? 0) * y + (matrix[k + 8] ?? 0) * z + (matrix[k + 12] ?? 0);
      return [(row(0) / row(3) / 2 + 0.5) * canvas.clientWidth, (0.5 - row(1) / row(3) / 2) * canvas.clientHeight];
    },
  };
  return lens;
}

/** A tablet has so many points that the picture would take hundreds of megabytes: from here on it is coarser. */
const MOST_POINTS = 4_000_000;

/** Gives the canvas its points: `dense` for one of the page, or fewer. Says whether that changed anything. */
export function fit(canvas: HTMLCanvasElement, dense: number): boolean {
  const [wide, high] = [canvas.clientWidth, canvas.clientHeight];
  if (wide === 0 || high === 0) return false;
  const fine = Math.min(dense, Math.sqrt(MOST_POINTS / (wide * high)));
  const [across, down] = [Math.round(wide * fine), Math.round(high * fine)];
  if (across === canvas.width && down === canvas.height) return false;
  [canvas.width, canvas.height] = [across, down];
  return true;
}

/** Straight from above. */
export const ABOVE = Math.PI / 2;

/**
 * So much wider than the picture the board must be seen from above, for its 64 squares to fill the picture
 * from edge to edge: there the flat board has no frame.
 */
export function flatShare(): number {
  const view = viewOf({ yaw: 0, pitch: ABOVE, zoom: 1, x: 0, z: 0 }, 1);
  return 1 / (project(view, [4, 0, 0])[0] - project(view, [-4, 0, 0])[0]);
}
