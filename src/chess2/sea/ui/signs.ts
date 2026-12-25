// The signs of the big map: those of the duel for the classic pieces, and a few new ones drawn by hand for
// this project. A variation keeps the shape of the officer it moves like and carries a bright emblem.
// A sign must be known at 30 pixels.

import { SHAPES, type Colors } from '../../ui/icons';
import * as duel from '../../rules';
import {
  BASTION,
  BISHOP,
  FRIGATE,
  FROST,
  KING,
  KNIGHT,
  KRAKEN,
  MOCKINGBIRD,
  PAWN,
  PETREL,
  PIRATE,
  PIRATE_SHIP,
  QUEEN,
  ROOK,
  SIREN,
  THUNDERER,
} from '../kinds';
import type { Owner } from '../state';

const COLORS: readonly Colors[] = [
  { fill: '#fffaf0', line: '#1c2b4a', bright: '#f2a516' },
  { fill: '#39303f', line: '#f7e9d2', bright: '#ff8a3d' },
  { fill: '#7a1420', line: '#ffe9c9', bright: '#ffd23d' },
];

const HULL = '<path d="M5 41h54c-3 9-8 15-14 16H19C13 56 8 50 5 41z"/>';
const old = (kind: number) => (colors: Colors) => SHAPES[kind]?.(colors) ?? '';

const SIGNS: Record<number, (colors: Colors) => string> = {
  [KING]: old(duel.KING),
  [KNIGHT]: old(duel.KNIGHT),
  [BISHOP]: old(duel.BISHOP),
  [ROOK]: old(duel.ROOK),
  [QUEEN]: old(duel.QUEEN),
  [PAWN]: old(duel.PAWN),
  // A shield before the tower.
  [BASTION]: (colors) => `${old(duel.ROOK)(colors)}<path d="M32 20c5 4 11 6 17 6 0 16-5 25-17 32-12-7-17-16-17-32 6 0 12-2 17-6z" fill="${colors.bright}"/><path d="M32 29v20M24 37h16" fill="none" stroke-width="4"/>`,
  // Lightning in the tower.
  [THUNDERER]: (colors) => `${old(duel.ROOK)(colors)}<path d="M39 14 20 39h10l-5 21 20-28H34l9-18z" fill="${colors.bright}"/>`,
  // A wing on the back of the horse.
  [PETREL]: (colors) => `${old(duel.KNIGHT)(colors)}<path d="M29 42c0-15 10-27 32-33-1 7-3 11-7 14 3 0 5 0 7-1-2 7-6 10-11 11 2 1 4 1 6 1-5 9-15 14-27 8z" fill="${colors.bright}"/>`,
  // The horse sings.
  [SIREN]: (colors) =>
    `${old(duel.KNIGHT)(colors)}<path d="M9 9c-6 8-6 18 0 26M18 4C15 7 13 10 12 14" fill="none" stroke="${colors.line}" stroke-width="8"/><path d="M9 9c-6 8-6 18 0 26M18 4C15 7 13 10 12 14" fill="none" stroke="${colors.bright}" stroke-width="4.5"/>` +
    `<path d="M34 24c7 5 9 13 6 24M42 20c8 7 10 17 7 28" fill="none" stroke="${colors.bright}" stroke-width="4"/>`,
  // A small bird on the mitre.
  [MOCKINGBIRD]: (colors) =>
    `${old(duel.BISHOP)(colors)}<path d="M13 37c5-13 17-17 26-13 3-6 9-7 14-3l7 2-7 4c2 14-8 23-21 21l-14 6 4-9c-5-1-8-4-9-8z" fill="${colors.bright}"/><path d="M48 25h0" stroke-width="5"/><path d="M24 38c5 3 11 2 15-3" fill="none"/>`,
  // A flake of snow on the mitre.
  [FROST]: (colors) =>
    `${old(duel.BISHOP)(colors)}<circle cx="32" cy="34" r="16.5" fill="#2a7fc4"/><path d="M32 22v24M21.6 28l20.8 12M42.4 28 21.6 40M28 24.5l4 3.5 4-3.5M28 43.5l4-3.5 4 3.5" fill="none" stroke="#eaf8ff" stroke-width="3.2"/>`,
  [FRIGATE]: ({ bright }) =>
    `${HULL}<path d="M31 41V5" fill="none" stroke-width="3.5"/><path d="M34 8c11 4 16 14 17 27H34z"/><path d="M28 12c-9 5-14 13-15 23h15z"/><path d="M31 3h13l-4 4 4 4H31z" fill="${bright}"/>`,
  [PIRATE]: ({ bright, line }) =>
    `<path d="M32 9c13 0 20 9 20 20 0 8-3 12-7 15v10H19V44c-4-3-7-7-7-15C12 18 19 9 32 9z"/><path d="M4 25c5-14 14-19 28-19s23 5 28 19c-9-5-18-7-28-7S13 20 4 25z" fill="${bright}"/><circle cx="24" cy="33" r="5" fill="${line}"/><circle cx="40" cy="33" r="5" fill="${line}"/><path d="M27 54v-6M32 54v-6M37 54v-6" fill="none"/>`,
  [PIRATE_SHIP]: ({ bright, line }) =>
    `${HULL}<path d="M32 41V4" fill="none" stroke-width="3.5"/><path d="M12 9c13 3 27 3 40 0-3 10-3 18 0 27-13-3-27-3-40 0 3-9 3-17 0-27z"/><circle cx="32" cy="20" r="7" fill="${line}"/><path d="M23 32l18-6M23 26l18 6" fill="none" stroke="${bright}" stroke-width="3.5"/>`,
  [KRAKEN]: ({ bright }) =>
    `<path d="M14 40c-8 1-11 9-6 15M50 40c8 1 11 9 6 15M22 42c-5 5-5 12-1 17M42 42c5 5 5 12 1 17M32 43v17" fill="none" stroke-width="6"/><path d="M12 40C5 17 16 3 32 3s27 14 20 37c-5 7-35 7-40 0z"/><circle cx="23" cy="27" r="6" fill="${bright}"/><circle cx="41" cy="27" r="6" fill="${bright}"/><path d="M23 27h0M41 27h0" stroke="#1a1020" stroke-width="5"/>`,
};

export function signSvg(kind: number, owner: Owner): string {
  const colors = COLORS[owner] as Colors;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="192" height="192" viewBox="-1 -1 66 66"><g fill="${colors.fill}" stroke="${colors.line}" ` +
    `stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round">${SIGNS[kind]?.(colors) ?? ''}</g></svg>`
  );
}

const urls = new Map<string, string>();
/** For `src` and `background-image`. */
export function signUrl(kind: number, owner: Owner): string {
  const key = `${kind}-${owner}`;
  let url = urls.get(key);
  if (!url) urls.set(key, (url = `data:image/svg+xml,${encodeURIComponent(signSvg(kind, owner))}`));
  return url;
}

const pictures = new Map<string, HTMLImageElement>();
/** The picture for the canvas; `ready` is called when it can be drawn. */
export function signPicture(kind: number, owner: Owner, ready: () => void): HTMLImageElement | undefined {
  const key = `${kind}-${owner}`;
  let picture = pictures.get(key);
  if (!picture) {
    picture = new Image();
    pictures.set(key, picture);
    picture.src = signUrl(kind, owner);
  }
  if (picture.complete && picture.naturalWidth > 0) return picture;
  picture.addEventListener('load', ready, { once: true });
  return undefined;
}
