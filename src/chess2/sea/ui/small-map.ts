// The small map beside the big one: where the armies are, what is in the fog, and what the picture shows.

import { CELLS, UNKNOWN, WIDTH, xOf, yOf } from '../map';
import type { State } from '../state';

/** The colours of the two sides. */
const TEAM = ['#2f6fe0', '#d0402c'] as const;

/** The small map: a pixel or four for a cell. `outline` is the part that is on the screen. */
export function drawSmallMap(canvas: HTMLCanvasElement, view: State, outline: readonly (readonly [number, number])[]): void {
  const pen = canvas.getContext('2d');
  if (!pen) return;
  const size = canvas.width / WIDTH;
  const colors = ['#343f54', '#1d6f97', '#3a9aab', '#b7d18b', '#4c8f40', '#80869a', '#d9d2c3', '#a97a45', '#c9a24a', '#8d8577'];
  for (let cell = 0; cell < CELLS; cell++) {
    pen.fillStyle = colors[view.terrain[cell] as number] ?? '#000';
    pen.fillRect(xOf(cell) * size, yOf(cell) * size, size, size);
    if (view.terrain[cell] !== UNKNOWN && !view.seen[0][cell]) {
      pen.fillStyle = 'rgb(35 45 65 / 0.45)';
      pen.fillRect(xOf(cell) * size, yOf(cell) * size, size, size);
    }
  }
  // Both castles are known from the start: everybody knows where the enemy lives.
  for (const side of [0, 1] as const) {
    const at = view.map.castles[side][4] as number;
    pen.strokeStyle = TEAM[side];
    pen.lineWidth = size * 0.6;
    pen.strokeRect((xOf(at) - 1) * size, (yOf(at) - 1) * size, 3 * size, 3 * size);
  }
  for (const piece of view.pieces) {
    if (!piece || piece.ship !== 0) continue;
    pen.fillStyle = piece.owner === 0 ? '#5aa0ff' : piece.owner === 1 ? '#ff4a35' : '#1a0508';
    pen.beginPath();
    pen.arc((xOf(piece.at) + 0.5) * size, (yOf(piece.at) + 0.5) * size, size * 0.72, 0, 7);
    pen.fill();
  }
  pen.strokeStyle = '#fff';
  pen.lineWidth = Math.max(1.5, size * 0.3);
  pen.beginPath();
  for (const [x, y] of outline) pen.lineTo(x * size, y * size);
  pen.closePath();
  pen.stroke();
}
