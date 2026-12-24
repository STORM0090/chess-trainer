// The signs of the big map: those of the duel for the pieces it knows, and as many new ones drawn by
// hand for this project. A sign must be known at 30 pixels, so every one has an outline of its own.

import { SHAPES, type Colors } from '../../ui/icons';
import * as duel from '../../rules';
import {
  BEAVER,
  BISHOP,
  BLIZZARD,
  CATAPULT,
  CONJURER,
  DIVER,
  DRUMMER,
  EAGLE,
  FIRESHIP,
  FRIGATE,
  HEDGEHOG,
  JOKER,
  KING,
  KNIGHT,
  KRAKEN,
  LAMPLIGHTER,
  MAGNET,
  MINER,
  MORTAR,
  PIRATE,
  PIRATE_SHIP,
  QUEEN,
  RHINO,
  ROOK,
  SCOUT,
  SHIELD,
  SOLDIER,
  TURTLE,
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
  [JOKER]: old(duel.JOKER),
  [EAGLE]: old(duel.EAGLE),
  [HEDGEHOG]: old(duel.HEDGEHOG),
  [SOLDIER]: ({ bright }) =>
    `<path d="M51 6v50" fill="none" stroke-width="4"/><path d="M51 2l5 9H46z"/><path d="M15 57c0-12 4-18 9-20h10c5 2 9 8 9 20z"/><circle cx="29" cy="27" r="9"/>` +
    `<path d="M17 24c0-9 5-14 12-14s12 5 12 14z" fill="${bright}"/><path d="M29 10V4" fill="none" stroke-width="4"/>`,
  [SCOUT]: ({ bright }) =>
    `<path d="M8 40 38 22l6 10-30 18z"/><path d="M36 20l14-8 9 15-14 8z" fill="${bright}"/><path d="M26 44 18 60M28 43l10 17" fill="none" stroke-width="4"/><circle cx="54" cy="19" r="2.5"/>`,
  [FRIGATE]: ({ bright }) =>
    `${HULL}<path d="M31 41V5" fill="none" stroke-width="3.5"/><path d="M34 8c11 4 16 14 17 27H34z"/><path d="M28 12c-9 5-14 13-15 23h15z"/><path d="M31 3h13l-4 4 4 4H31z" fill="${bright}"/>`,
  [FIRESHIP]: ({ bright }) =>
    `${HULL}<path d="M32 4c2 9 13 13 13 25 0 8-6 12-13 12s-13-4-13-12c0-6 4-8 5-14 3 2 4 4 4 7 3-5 5-10 4-18z" fill="${bright}"/><path d="M32 24c1 5 5 6 5 11 0 4-2 6-5 6s-5-2-5-6 4-6 5-11z"/>`,
  [TURTLE]: ({ bright }) =>
    `<path d="M48 36c3-8 12-9 13-1 0 5-5 8-12 8z" fill="${bright}"/><path d="M15 46l-7 9h9l5-7M40 46l7 9h-9l-5-7" fill="${bright}"/><path d="M6 45c0-18 9-29 23-29s23 11 23 29z"/><path d="M20 45l-3-13 12-9 12 9-3 13M29 23v-7M17 32l-8 3M41 32l8 3" fill="none"/><path d="M57 35h0" stroke-width="4.5"/>`,
  [DIVER]: ({ bright, line }) =>
    `<path d="M10 58c0-9 5-13 10-14h24c5 1 10 5 10 14z"/><circle cx="32" cy="27" r="20"/><circle cx="32" cy="27" r="11" fill="${bright}"/><path d="M32 16v22M21 27h22" fill="none" stroke="${line}"/><circle cx="55" cy="10" r="4"/><circle cx="48" cy="3.5" r="2.5"/>`,
  [MORTAR]: ({ bright }) =>
    `<path d="M14 36 38 8l15 13-24 27z"/><path d="M35 11l15 13" fill="none"/><path d="M8 52c0-8 6-13 14-13s14 5 14 13v5H8z"/><circle cx="22" cy="49" r="5" fill="${bright}"/><path d="M36 57h14" fill="none" stroke-width="4"/>`,
  [SHIELD]: ({ bright }) =>
    `<path d="M32 5c8 5 15 7 23 7 1 22-6 38-23 47C15 50 8 34 9 12c8 0 15-2 23-7z"/><path d="M32 14v36M17 26h30" fill="none" stroke="${bright}" stroke-width="6"/>`,
  [BLIZZARD]: ({ bright }) =>
    `<circle cx="32" cy="32" r="27"/><g fill="none" stroke="${bright}" stroke-width="4"><path d="M32 11v42M14 21.500l36 21M50 21.500l-36 21"/><path d="M26 14l6 6 6-6M26 50l6-6 6 6M14 29l8 -2 -2 -8M50 35l-8 2 2 8M50 29l-8-2 2-8M14 35l8 2-2 8" stroke-width="2.500"/></g>`,
  [RHINO]: ({ bright }) =>
    `<path d="M5 46c0-17 9-27 24-28l6-9 6 9c6 2 9 6 11 11 5 7 6 14 2 19-6 6-15 4-21-1-3 6-8 9-14 9z"/><path d="M50 30c0-9 3-16 9-22 2 11 0 21-5 28z" fill="${bright}"/><path d="M40 29h0" stroke-width="6"/>`,
  [MAGNET]: ({ bright }) =>
    `<path d="M11 8h14v24c0 9 14 9 14 0V8h14v25c0 32-42 32-42 0z"/><path d="M11 8h14v11H11zM39 8h14v11H39z" fill="${bright}"/>`,
  [CONJURER]: ({ bright }) =>
    `<path d="M17 45 13 15c9-4 29-4 38 0l-4 30z"/><path d="M5 45c9-4 45-4 54 0 1 6-10 10-27 10S4 51 5 45z"/><path d="M16 37c8 3 24 3 32 0l1-7c-9 3-25 3-34 0z" fill="${bright}"/><path d="M50 3l2 5 5 1-4 3 1 5-4-3-5 3 2-5-4-3 5-1z" fill="${bright}"/>`,
  [DRUMMER]: ({ bright }) =>
    `<path d="M9 27v20c0 6 10 11 23 11s23-5 23-11V27z"/><ellipse cx="32" cy="27" rx="23" ry="10" fill="${bright}"/><path d="M13 36l9 18 10-15 10 15 9-18" fill="none"/><path d="M22 24 7 5M42 24 57 5" fill="none" stroke-width="4"/>`,
  [BEAVER]: ({ bright, fill }) =>
    `<ellipse cx="50" cy="46" rx="11" ry="15" transform="rotate(28 50 46)" fill="${bright}"/><circle cx="13" cy="15" r="6"/><circle cx="41" cy="15" r="6"/><path d="M7 32c0-14 8-21 20-21s20 7 20 21-7 24-20 24S7 46 7 32z"/><path d="M22 41h10v13H22z" fill="${fill}"/><path d="M27 41v12M19 27h0M35 27h0" stroke-width="5"/><path d="M22 35h10l-5 5z" fill="${bright}"/>`,
  [CATAPULT]: ({ bright }) =>
    `<path d="M7 45h44v7H7z"/><path d="M34 45 14 12" fill="none" stroke-width="5"/><path d="M4 12c1-8 11-11 17-5 1 6-6 12-12 11z" fill="${bright}"/><path d="M27 45l12-22 8 22" fill="none" stroke-width="4"/><circle cx="16" cy="53" r="7"/><circle cx="45" cy="53" r="7"/>`,
  [MINER]: ({ bright, line }) =>
    `<circle cx="28" cy="38" r="21"/><path d="M39 17l5-6 9 8-5 6z"/><path d="M49 14c2-6 6-8 10-6" fill="none"/><path d="M59 1l1 5 4 2-4 2-1 5-3-4-5 1 3-4-2-4 5 1z" fill="${bright}"/><path d="M17 33c2-5 6-8 11-8" fill="none" stroke="${line}"/>`,
  [LAMPLIGHTER]: ({ bright }) =>
    `<path d="M24 10a8 7 0 0 1 16 0" fill="none" stroke-width="4"/><path d="M18 18 24 9h16l6 9z"/><path d="M17 18h30l-3 31H20z" fill="${bright}"/><path d="M32 25c1 5 5 7 5 12 0 4-2 6-5 6s-5-2-5-6 4-7 5-12z"/><path d="M15 49h34v8H15z"/>`,
  [PIRATE]: ({ bright, line }) =>
    `<path d="M32 9c13 0 20 9 20 20 0 8-3 12-7 15v10H19V44c-4-3-7-7-7-15C12 18 19 9 32 9z"/><path d="M4 25c5-14 14-19 28-19s23 5 28 19c-9-5-18-7-28-7S13 20 4 25z" fill="${bright}"/><circle cx="24" cy="33" r="5" fill="${line}"/><circle cx="40" cy="33" r="5" fill="${line}"/><path d="M27 54v-6M32 54v-6M37 54v-6" fill="none"/>`,
  [PIRATE_SHIP]: ({ bright, line }) =>
    `${HULL}<path d="M32 41V4" fill="none" stroke-width="3.500"/><path d="M12 9c13 3 27 3 40 0-3 10-3 18 0 27-13-3-27-3-40 0 3-9 3-17 0-27z"/><circle cx="32" cy="20" r="7" fill="${line}"/><path d="M23 32l18-6M23 26l18 6" fill="none" stroke="${bright}" stroke-width="3.500"/>`,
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
