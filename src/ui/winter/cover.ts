// Winter on one board. Everywhere it only snows; a game against the bot also has snow on the
// squares and on the pieces (core/snow.ts says how much and where).
//
// chessground owns the elements of the board. The ground is a canvas under them, the snow of a
// piece is a background of its element, the air is a canvas above them.

import { SQUARES, type Square } from 'chess.js';
import type { Ground, Snow } from '../../core/snow';
import { watchSize } from '../watch-size';
import { capNow, capReady, type CapTints } from './caps';
import { drawSnow, whiteBoard, whiteReady, type Rgb, type Tints } from './ground';
import { later } from './jobs';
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

/** The snow is drawn anew when the size of the board has been the same for so long: a window is pulled slowly. */
const STEADY_MS = 150;
/** More points than this on a piece cost more than anybody sees; the torn edges of a print in the snow need fewer. */
const DENSEST = 3;
const DENSEST_GROUND = 2;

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
  /** Pixels of the canvas for one square, and the snow that is drawn on each; nothing until all of it was drawn. */
  let size = 0;
  let drawn: Record<Square, Ground> | undefined;
  let turned = false;
  let tints: (Tints & CapTints) | undefined;
  /** The pictures of the pieces by kind, as the chosen set draws them. */
  let pictures = new Map<string, string>();
  /** The picture of the piece for which an element has its snow. */
  const dressed = new WeakMap<PieceNode, string>();

  /** Takes the colours and the pictures of the chosen style again. */
  const forget = () => {
    drawn = undefined;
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
    const wanted = Math.round((width / 8) * Math.min(window.devicePixelRatio, DENSEST_GROUND));
    if (wanted !== size || black !== turned) drawn = undefined;
    turned = black;
    if (wanted !== size) {
      size = wanted;
      ground.width = 8 * size;
      ground.height = 8 * size;
    }
  };

  const drawGround = () => {
    if (!snow || !paper || !tints || size === 0) return;
    const colours = tints;
    // Fresh snow is smooth: it needs half of the points, and a game begins sooner.
    const half = Math.ceil(size / 2);
    const white = whiteBoard(half, colours);
    if (!white) return;
    const first = !drawn;
    if (first) paper.drawImage(white, 0, 0, 8 * size, 8 * size);
    const now = (drawn ??= Object.fromEntries(SQUARES.map((square) => [square, 1])) as Record<Square, Ground>);
    for (const square of SQUARES) {
      const own = snow.ground[square];
      if (now[square] === own) continue;
      now[square] = own;
      const [column, row] = placeOf(square, turned);
      const drawSquare = () => {
        if (drawn === now && now[square] === own) drawSnow(paper, size, column, row, own, colours);
      };
      if (own === 1) paper.drawImage(white, column * half, row * half, half, half, column * size, row * size, size, size);
      // Where a piece has just trodden is seen at once; the square that it left may take a moment.
      else if (own === 'trodden' && !first) drawSquare();
      else later(drawSquare);
    }
  };

  let dressing = 0;
  /** Gives every piece its snow, after chessground has put the pieces in their places. */
  const dress = () => {
    cancelAnimationFrame(dressing);
    dressing = requestAnimationFrame(() => {
      const sharp = Math.round((wrap.clientWidth / 8) * Math.min(window.devicePixelRatio, DENSEST));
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
        if (cap && picture) {
          piece.style.setProperty('--snow', `url("${cap}")`);
          dressed.set(piece, picture);
          // While the next picture is drawn, the piece keeps the snow it has.
        } else if (amount === 0 || dressed.get(piece) !== picture) piece.style.removeProperty('--snow');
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
  const closing = new AbortController();
  let steady: ReturnType<typeof setTimeout> | undefined;
  watchSize(
    wrap,
    () => {
      weather.place();
      clearTimeout(steady);
      steady = setTimeout(draw, STEADY_MS);
    },
    closing.signal,
  );
  // The graphics chip may lose what is on the canvas while the app is put aside.
  ground.addEventListener('contextrestored', () => {
    drawn = undefined;
    draw();
  });
  capReady.add(dress);
  whiteReady.add(drawGround);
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
      whiteReady.delete(drawGround);
      weather.free();
      cancelAnimationFrame(dressing);
      restyled.disconnect();
      closing.abort();
      clearTimeout(steady);
      drawn = undefined;
      ground.remove();
      wrap.classList.remove('board-snowy');
      for (const piece of wrap.querySelectorAll<PieceNode>('cg-board piece')) piece.style.removeProperty('--snow');
    },
  };
}
