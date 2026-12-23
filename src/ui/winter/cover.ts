// Winter on one board. Everywhere it only snows; a game against the bot also has snow on the
// squares and on the pieces (core/snow.ts says how much and where).
//
// chessground owns the elements of the board. The ground is a canvas under them, the snow of a
// piece is a background of its element, the air is a canvas above them.

import type { Square } from 'chess.js';
import type { Snow } from '../../core/snow';
import { capNow, capReady, type CapTints } from './caps';
import { drawSnow, type Rgb, type Tints } from './ground';
import { openWeather } from './weather';

/** chessground's names for the square of a piece and for the kind of the piece. */
interface PieceNode extends HTMLElement {
  cgKey: Square;
  cgPiece: string;
}

export interface Cover {
  /**
   * Shows the snow of the position on the board; `undefined`: it only falls. `moved`: a move led
   * here, so what fell off the piece is seen, and its step into the snow is heard.
   */
  show(snow: Snow | undefined, moved: boolean): void;
  free(): void;
}

/** Column and row of a square as the board is turned now. */
function placeOf(square: Square, black: boolean): [number, number] {
  const file = square.charCodeAt(0) - 97;
  const rank = Number(square[1]) - 1;
  return black ? [7 - file, rank] : [file, 7 - rank];
}

/** "#c6d2e0" as three numbers. */
const rgb = (hex: string): Rgb => {
  const number = parseInt(hex.slice(1), 16);
  return [number >> 16, (number >> 8) & 255, number & 255];
};

export function coverBoard(wrap: HTMLElement): Cover {
  const containerOf = () => wrap.querySelector<HTMLElement>('cg-container');
  const weather = openWeather(wrap, containerOf);
  const ground = document.createElement('canvas');
  ground.className = 'snow-ground';
  const paper = ground.getContext('2d');
  let snow: Snow | undefined;
  /** Pixels of the canvas for one square, and the snow that is drawn on each. */
  let size = 0;
  let drawn: Partial<Record<Square, number>> = {};
  let turned = false;
  let tints: (Tints & CapTints) | undefined;
  /** The pictures of the pieces by kind, as the chosen set draws them. */
  let pictures = new Map<string, string>();

  /** Takes the colours and the pictures of the chosen style again. */
  const forget = () => {
    drawn = {};
    pictures = new Map();
    const style = getComputedStyle(wrap);
    const colour = (name: string) => rgb(style.getPropertyValue(`--snow-${name}`).trim());
    tints = {
      light: colour('light'),
      dark: colour('dark'),
      shade: colour('shade'),
      snow: colour('cap'),
      line: colour('line'),
      block: Number(style.getPropertyValue('--snow-block')),
    };
  };

  /** Puts the canvases back after chessground made its elements anew, and fits them to the board. */
  const place = () => {
    weather.place();
    const container = containerOf();
    if (!container) return;
    const width = container.clientWidth;
    wrap.classList.toggle('board-snowy', snow !== undefined);
    if (!snow) {
      ground.remove();
      return;
    }
    if (ground.parentNode !== container) container.prepend(ground);
    const black = wrap.classList.contains('orientation-black');
    const wanted = Math.round((width / 8) * Math.min(window.devicePixelRatio, 1.5));
    if (wanted !== size || black !== turned) drawn = {};
    turned = black;
    if (wanted !== size) {
      size = wanted;
      ground.width = 8 * size;
      ground.height = 8 * size;
    }
  };

  const drawGround = () => {
    if (!snow || !paper || !tints || size === 0) return;
    for (const [name, amount] of Object.entries(snow.ground)) {
      const square = name as Square;
      if (drawn[square] === amount) continue;
      drawn[square] = amount;
      drawSnow(paper, size, ...placeOf(square, turned), amount, tints);
    }
  };

  let dressing = 0;
  /** Gives every piece its snow, after chessground has put the pieces in their places. */
  const dress = () => {
    cancelAnimationFrame(dressing);
    dressing = requestAnimationFrame(() => {
      const sharp = Math.round((wrap.clientWidth / 8) * window.devicePixelRatio);
      for (const piece of wrap.querySelectorAll<PieceNode>('cg-board piece')) {
        const amount = snow?.pieces[piece.cgKey] ?? 0;
        // Snow under a piece means that it never moved: it stands in the snow.
        const [column, row] = placeOf(piece.cgKey, false);
        const stands = snow && snow.ground[piece.cgKey] === 1 ? tints?.[(column + row) % 2 === 0 ? 'light' : 'dark'] : undefined;
        let picture = pictures.get(piece.cgPiece);
        if (amount > 0 && picture === undefined) {
          picture = /url\("(.*)"\)/.exec(getComputedStyle(piece).backgroundImage)?.[1] ?? '';
          pictures.set(piece.cgPiece, picture);
        }
        const cap = amount > 0 && picture && tints ? capNow(picture, sharp, amount, tints, stands) : undefined;
        if (cap) piece.style.setProperty('--snow', `url("${cap}")`);
        else piece.style.removeProperty('--snow');
      }
    });
  };

  const draw = () => {
    place();
    drawGround();
    dress();
  };

  const restyled = new MutationObserver(() => {
    forget();
    draw();
  });
  restyled.observe(document.documentElement, { attributeFilter: ['data-pieces', 'data-board'] });
  const resized = new ResizeObserver(draw);
  resized.observe(wrap);
  capReady.add(dress);
  forget();

  return {
    show(next, moved) {
      snow = next;
      draw();
      if (!moved || !snow) return;
      weather.step(snow, (square) => {
        const [column, row] = placeOf(square, turned);
        return [(column + 0.5) / 8, (row + 0.45) / 8];
      });
    },
    free() {
      capReady.delete(dress);
      weather.free();
      cancelAnimationFrame(dressing);
      restyled.disconnect();
      resized.disconnect();
      ground.remove();
      wrap.classList.remove('board-snowy');
      for (const piece of wrap.querySelectorAll<PieceNode>('cg-board piece')) piece.style.removeProperty('--snow');
    },
  };
}
