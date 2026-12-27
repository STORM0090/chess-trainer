// A level of the campaign (docs/CHESS2-LEVELS.md): one drawing says what the land is and who stands on it, and a few
// numbers say how strong the bot is. Every level has a file of its own; tests/chess2-levels.test.ts looks at each map.
//
//   ~ sea   - shallow   . land   * bush   ^ mountain   : castle   = bridge   $ island with a chest
//   D d docks   @ where the kraken begins
//   K Q R B N P F the player's king, queen, rook, bishop, knight, pawn and frigate, small letters those of the bot

import type { Army } from '../army.ts';
import type { Temper } from '../bot.ts';
import type { Field, Man } from '../field.ts';
import { BISHOP, FRIGATE, KING, KNIGHT, PAWN, QUEEN, ROOK } from '../kinds.ts';
import { BEYOND, BRIDGE, BUSH, CASTLE, CELLS, HEIGHT, ISLAND, LAND, MOUNTAIN, SEA, SHALLOW, WIDTH, cellOf, cellsOf, distance, topOf, yOf, type SeaMap } from '../map.ts';
import type { State } from '../state.ts';

export interface LevelPlan {
  /** Its place in the campaign, from 1. */
  number: number;
  /** It grows when the drawing or a number changes: a battle that was saved before would go another way. */
  edition: number;
  rows: readonly string[];
  dawn: number;
  last: number;
  /** Blows on the head that the kraken of this level survives, and one more. */
  lives: number;
  /** The officers of the bot. */
  foe: Army;
  bot: Temper;
  /** The bot after two defeats in a row, when the player wants it so. */
  easier: Temper;
  /** The variation that is won here. */
  reward: number;
  /** Was the special task of the level done? It is asked at the end of a battle that was won. */
  medal(state: State): boolean;
}

export type Level = LevelPlan & Field;

const TERRAIN_OF: Readonly<Record<string, number>> = { '~': SEA, '-': SHALLOW, '.': LAND, '*': BUSH, '^': MOUNTAIN, ':': CASTLE, '=': BRIDGE, $: ISLAND, '@': SEA, F: SEA, f: SEA };
const KIND_OF: Readonly<Record<string, number>> = { K: KING, Q: QUEEN, R: ROOK, B: BISHOP, N: KNIGHT, P: PAWN, F: FRIGATE };
/** Which places of an army the officers have, from left to right. */
const SLOTS: Readonly<Record<string, readonly number[]>> = { R: [0, 5], N: [1, 4], B: [2, 3] };

/** The signs of a drawing on the sheet; nothing beside it. */
function signsOf(rows: readonly string[]): string[] {
  const size = { width: rows[0]?.length ?? 0, height: rows.length };
  if (size.width > WIDTH || size.height > HEIGHT || rows.some((row) => row.length !== size.width)) throw new Error('The map has a wrong size');
  const signs = Array<string>(CELLS).fill('');
  for (const [i, cell] of cellsOf(size).entries()) signs[cell] = (rows[Math.floor(i / size.width)] as string)[i % size.width] as string;
  return signs;
}

function mapFrom(rows: readonly string[]): SeaMap {
  const signs = signsOf(rows);
  const size = { width: (rows[0] as string).length, height: rows.length };
  const find = (sign: string): number[] => signs.flatMap((found, cell) => (found === sign ? [cell] : []));
  const only = (sign: string): number => {
    const [cell, ...more] = find(sign);
    if (cell === undefined || more.length > 0) throw new Error(`The map needs one ${sign}`);
    return cell;
  };
  const castle = (king: string): number[] => signs.flatMap((_, cell) => (distance(cell, only(king)) <= 1 ? [cell] : []));
  const castles = [castle('K'), castle('k')] as const;
  const middle = topOf(size) + ((size.height - 1) >> 1);
  return {
    ...size,
    terrain: Uint8Array.from(signs, (sign, cell) => (sign === '' ? BEYOND : castles.some((cells) => cells.includes(cell)) ? CASTLE : (TERRAIN_OF[sign] ?? LAND))),
    docks: [find('D'), find('d')],
    chests: find('$'),
    castles,
    pawns: [yOf(find('P')[0] as number), yOf(find('p')[0] as number)],
    lair: only('@'),
    haunt: Array.from({ length: size.width - 2 }, (_, i) => cellOf(i + 1, middle)),
    alike: false,
  };
}

/** Everybody in the order in which the big map has them: first the player's officers from left to right, the pawns, the ship. */
function menOf(rows: readonly string[], armies: readonly [Army, Army]): Man[] {
  const signs = signsOf(rows);
  return ([0, 1] as const).flatMap((owner) => {
    const met: Record<string, number> = {};
    const men = signs.flatMap((sign, at) => {
      const letter = sign.toUpperCase();
      const kind = KIND_OF[letter];
      if (kind === undefined || (sign === letter) !== (owner === 0)) return [];
      const n = (met[letter] = (met[letter] ?? 0) + 1);
      const slot = SLOTS[letter]?.[n - 1];
      return [{ owner, kind: slot === undefined ? kind : (armies[owner][slot] as number), at }];
    });
    const last = (kind: number): number => (kind === FRIGATE ? 2 : kind === PAWN ? 1 : 0);
    return men.sort((a, b) => last(a.kind) - last(b.kind) || a.at - b.at);
  });
}

export function levelFrom(plan: LevelPlan): Level {
  const { rows, dawn, last, lives } = plan;
  const signs = rows.join('');
  return {
    ...plan,
    maps: [mapFrom(rows), mapFrom(rows.map((row) => [...row].reverse().join('')))],
    rules: { dawn, last, lives, fleets: [signs.includes('F'), signs.includes('f')] },
    men: (armies) => menOf(rows, armies),
  };
}
