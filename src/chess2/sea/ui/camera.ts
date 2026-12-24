// Which part of the map is on the screen. Everything is in cells; `size` is the pixels of one cell.

import { HEIGHT, WIDTH } from '../map';

export interface Camera {
  /** The cell in the upper left corner, with fractions. */
  x: number;
  y: number;
  size: number;
}
export interface Room {
  width: number;
  height: number;
  /** Pixels along the right edge that lie under the small map and the buttons. */
  covered: number;
}

const LARGEST = 84;
/** On a phone eight or nine cells fit from edge to edge: a finger hits every one of them. */
export const FIRST_SIZE = 44;

/** The whole map fits, and nothing smaller than that is of any use. */
export const smallest = ({ width, height }: Room): number => Math.min(width / WIDTH, height / HEIGHT);

const held = (size: number, room: Room): number => Math.min(LARGEST, Math.max(smallest(room), size));

/** Where the map ends at the edge of the screen; along a side where all of it fits it stands in the middle. */
function ends(cells: number, pixels: number, size: number): [first: number, last: number] {
  const spare = cells - pixels / size;
  return spare > 0 ? [0, spare] : [spare / 2, spare / 2];
}

/**
 * Keeps the map on the screen. To the right the camera may go `past` the edge of the map, by so many pixels, but never farther
 * than it takes to bring the last column out from under the small map and the buttons.
 */
export function hold(camera: Camera, room: Room, past = Infinity): Camera {
  const size = held(camera.size, room);
  const [left, right] = ends(WIDTH, room.width, size);
  const [top, bottom] = ends(HEIGHT, room.height, size);
  const farthest = Math.max(right, Math.min(right + past / size, WIDTH - (room.width - room.covered) / size));
  return { size, x: Math.min(farthest, Math.max(left, camera.x)), y: Math.min(bottom, Math.max(top, camera.y)) };
}

/**
 * Another size, with the same spot of the map under the same point of the screen. A map pushed past its edge stays there, but
 * going away from it ends with the whole map on the screen.
 */
export function zoom(camera: Camera, room: Room, times: number, x: number, y: number): Camera {
  const size = held(camera.size * times, room);
  const past = Math.max(0, camera.x - ends(WIDTH, room.width, camera.size)[1]) * camera.size;
  const hidden = Math.max(0, WIDTH * size - room.width);
  return hold(
    { size, x: camera.x + x / camera.size - x / size, y: camera.y + y / camera.size - y / size },
    room,
    size > camera.size ? past : Math.min(past, hidden),
  );
}

/** Looks at a cell, past the edge of the map only if the small map or the buttons would hide it. */
export function centred({ size }: Camera, room: Room, cell: number): Camera {
  const column = cell % WIDTH;
  const camera = hold({ size, x: column + 0.5 - room.width / size / 2, y: Math.floor(cell / WIDTH) + 0.5 - room.height / size / 2 }, room, 0);
  return { ...camera, x: Math.max(camera.x, column + 1 - (room.width - room.covered) / camera.size) };
}

/** The cell under a point of the screen, -1 beside the map. */
export function cellUnder({ x, y, size }: Camera, left: number, top: number): number {
  const column = Math.floor(x + left / size);
  const row = Math.floor(y + top / size);
  return column < 0 || row < 0 || column >= WIDTH || row >= HEIGHT ? -1 : row * WIDTH + column;
}

/** Is a cell far enough from the edges to be looked at without moving the map? */
export function isInSight({ x, y, size }: Camera, { width, height }: Room, cell: number): boolean {
  const column = (cell % WIDTH) - x;
  const row = Math.floor(cell / WIDTH) - y;
  return column >= 0.5 && row >= 0.5 && column <= width / size - 1.5 && row <= height / size - 1.5;
}
