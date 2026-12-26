// The lever under the king of the usual board. The king is the piece of chessground itself, turned over by
// a style that chessground does not use; the hatch and the lever are drawn above the board.

import type { Square } from 'chess.js';
import { spotOf } from '../../ui/board3d/men.ts';
import type { Body, Point } from './king.ts';
import { ballAt, LONG, leverPicture, platePicture, VIEW } from './picture.ts';
import { hopOf, tilted } from './times.ts';

/** The shaft in squares. */
const TALL = 1.75;

export function flatBody(box: HTMLElement, square: Square, black: boolean): Body | undefined {
  const board = box.querySelector<HTMLElement>('cg-board');
  const own = (): HTMLElement | null => box.querySelector(`cg-board piece.king.${black ? 'black' : 'white'}:not(.ghost)`);
  if (!board || !own()) return undefined;
  const [x, z] = spotOf(square, black);
  const [column, row] = [x + 3.5, z + 3.5];

  const stage = document.createElement('div');
  stage.className = 'lever-stage';
  stage.innerHTML = '<div class="lever-pit"><i class="lever-lid"></i></div>';
  const [pit, lid] = [stage.firstElementChild as HTMLElement, stage.querySelector('i') as HTMLElement];
  pit.prepend(platePicture());
  const { element, pose } = leverPicture(false, 0.72);
  stage.append(element);
  // The square itself is on top of the lid.
  const under = (column + row) % 2 === 0 ? 'light' : 'dark';
  pit.dataset.square = under;

  const sizes = (): { left: number; top: number; size: number } => {
    const [area, frame] = [board.getBoundingClientRect(), box.getBoundingClientRect()];
    return { left: area.left - frame.left, top: area.top - frame.top, size: area.width / 8 };
  };
  /** From places of the board to places of the page. */
  const onPage = (across: number, down: number): Point => {
    const frame = box.getBoundingClientRect();
    const { left, top, size } = sizes();
    return { x: frame.left + left + across * size, y: frame.top + top + down * size };
  };

  return {
    king: () => ({ foot: onPage(column + 0.5, row + 0.8), head: onPage(column + 0.5, row + 0.2), size: sizes().size }),
    ready: Promise.resolve(),
    over: stage,
    knob: (lever) => onPage(column + 0.5, row + 0.5 + (ballAt(lever).y / LONG) * TALL),
    joint: () => onPage(column + 0.5, row + 0.5),
    room: (side) => column + side >= 0 && column + side <= 7,
    show(next) {
      const { fallen, side, hatch, rise, lever, hop } = next;
      const { left, top, size } = sizes();
      const king = own();
      if (king) {
        const turned = tilted(next, Math.PI / 2);
        // He turns over the edge of his foot, on the side to which he goes.
        const edge = turned === 0 ? 0 : Math.sign(turned) * 0.3;
        king.style.transformOrigin = `${(column + 0.5 + edge) * size}px ${(row + 0.9) * size}px`;
        king.style.rotate = turned === 0 ? '' : `${turned}rad`;
        king.style.translate = fallen === 0 ? '' : `${side * fallen * 0.22 * size}px ${-fallen * 0.06 * size}px`;
        king.style.zIndex = turned === 0 ? '' : '9';
        king.classList.toggle('lever-king', fallen > 0);
      }
      pit.hidden = hatch === 0;
      element.style.display = rise === 0 ? 'none' : '';
      if (hatch > 0) {
        pit.style.cssText = `left:${left + column * size}px;top:${top + row * size}px;width:${size}px;height:${size}px;--open:${hatch}`;
        lid.style.transform = `perspective(${size * 6}px) rotateX(${hatch * 118}deg)`;
        lid.classList.toggle('lever-lid-over', hatch > 0.76);
      }
      if (rise > 0) {
        const unit = (TALL * size) / LONG;
        element.style.cssText = `left:${left + (column + 0.5) * size + VIEW.left * unit}px;top:${top + (row + 0.5) * size + VIEW.top * unit}px;width:${VIEW.width * unit}px`;
        pose(lever, rise);
      }
      // Who stands where he falls hops aside, to the player; in the last move all of them hop.
      const share = Math.min(1, fallen * 1.5);
      for (const piece of board.querySelectorAll<HTMLElement & { cgKey?: Square }>('piece:not(.ghost)')) {
        if (!piece.cgKey || piece === king) continue;
        const [px, pz] = spotOf(piece.cgKey, black);
        const isNext = px === x + side && pz === z;
        const down = (isNext ? 0.58 * share - 0.3 * Math.sin(Math.PI * share) : 0) - (hop === undefined ? 0 : hopOf(hop, Math.hypot(px - x, pz - z)));
        piece.style.translate = down === 0 ? '' : `0 ${down * size}px`;
      }
    },
    free() {
      const king = own();
      for (const piece of board.querySelectorAll<HTMLElement>('piece')) piece.style.translate = '';
      if (king) {
        for (const name of ['transform-origin', 'rotate', 'translate', 'z-index']) king.style.removeProperty(name);
        king.classList.remove('lever-king');
      }
      stage.remove();
    },
  };
}
