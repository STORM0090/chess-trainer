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
}

const LARGEST = 84;
/** On a phone eight or nine cells fit from edge to edge: a finger hits every one of them. */
export const FIRST_SIZE = 44;

/** The whole map fits, and nothing smaller than that is of any use. */
export const smallest = ({ width, height }: Room): number => Math.min(width / WIDTH, height / HEIGHT);

/** Keeps the map on the screen; along a side where all of it fits it stands in the middle. */
export function hold(camera: Camera, room: Room): Camera {
  const size = Math.min(LARGEST, Math.max(smallest(room), camera.size));
  const place = (at: number, cells: number, pixels: number) => {
    const seen = pixels / size;
    return seen >= cells ? (cells - seen) / 2 : Math.min(cells - seen, Math.max(0, at));
  };
  return { size, x: place(camera.x, WIDTH, room.width), y: place(camera.y, HEIGHT, room.height) };
}

/** Another size, with the same spot of the map under the same point of the screen. */
export function zoom(camera: Camera, room: Room, times: number, x: number, y: number): Camera {
  const size = Math.min(LARGEST, Math.max(smallest(room), camera.size * times));
  return hold({ size, x: camera.x + x / camera.size - x / size, y: camera.y + y / camera.size - y / size }, room);
}

/** Looks at a cell. */
export const centred = (camera: Camera, room: Room, cell: number): Camera =>
  hold(
    {
      size: camera.size,
      x: (cell % WIDTH) + 0.5 - room.width / camera.size / 2,
      y: Math.floor(cell / WIDTH) + 0.5 - room.height / camera.size / 2,
    },
    room,
  );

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
