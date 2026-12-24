// Armies for the big map: what fits into the points, the ready ones, and those the bot draws by lot.

import {
  BEAVER,
  BLIZZARD,
  CATAPULT,
  CONJURER,
  DIVER,
  BISHOP,
  EAGLE,
  FIRESHIP,
  FOR_HIRE,
  FRIGATE,
  HEDGEHOG,
  JOKER,
  KNIGHT,
  LAMPLIGHTER,
  MAGNET,
  MINER,
  MORTAR,
  QUEEN,
  RHINO,
  ROOK,
  SCOUT,
  SHIELD,
  SOLDIER,
  TURTLE,
  isFighter,
  kindOf,
  priceOf,
} from './kinds.ts';
import { MOST_SHIPS } from './play.ts';

/** Points for one army; the king is free. */
export const BUDGET = 40;
/** Pieces in an army, or a turn of three orders is lost in it. */
export const MOST_PIECES = 22;

export type Army = readonly number[];

export const armyPrice = (army: Army): number => army.reduce((sum, kind) => sum + priceOf(kind), 0);
export const countOf = (army: Army, kind: number): number => army.filter((other) => other === kind).length;
const isShip = (kind: number): boolean => kindOf(kind).home === 'water';

/** Can one more of this kind join? */
export function canAdd(army: Army, kind: number, budget = BUDGET): boolean {
  if (!FOR_HIRE.includes(kind) || countOf(army, kind) >= kindOf(kind).most || army.length >= MOST_PIECES) return false;
  if (isShip(kind) && army.filter(isShip).length >= MOST_SHIPS) return false;
  return armyPrice(army) + priceOf(kind) <= budget;
}

/** An army that may go to battle: within the points and the limits, and able to win at all. */
export function isArmy(army: Army, budget = BUDGET): boolean {
  const joined: number[] = [];
  for (const kind of army) {
    if (!canAdd(joined, kind, budget)) return false;
    joined.push(kind);
  }
  return army.some(isFighter);
}

/** The order in which an army is written and lined up: the kinds as in the shop. */
export const sorted = (army: Army): number[] => [...army].sort((a, b) => a - b);

const of = (kind: number, count: number): number[] => Array.from({ length: count }, () => kind);

export const READY = {
  even: sorted([...of(SOLDIER, 7), ROOK, KNIGHT, BISHOP, JOKER, EAGLE, SCOUT, FRIGATE, SHIELD, HEDGEHOG, MAGNET]),
  sea: sorted([...of(SOLDIER, 6), FRIGATE, FRIGATE, FIRESHIP, DIVER, DIVER, TURTLE, EAGLE, EAGLE, JOKER, SCOUT, SHIELD]),
  siege: sorted([...of(SOLDIER, 7), MORTAR, CATAPULT, ROOK, ROOK, RHINO, LAMPLIGHTER, SCOUT, FRIGATE, MINER]),
  tricks: sorted([...of(SOLDIER, 4), QUEEN, CONJURER, BLIZZARD, MAGNET, MINER, LAMPLIGHTER, SCOUT, EAGLE, HEDGEHOG, HEDGEHOG, FRIGATE]),
} as const;
/** The first army with a fleet. */
export const FLEET_ARMY: Army = sorted([...of(SOLDIER, 6), ROOK, KNIGHT, JOKER, EAGLE, EAGLE, SCOUT, FRIGATE, FRIGATE, TURTLE, DIVER, FIRESHIP]);
export type ReadyName = keyof typeof READY;
export const READY_NAMES = Object.keys(READY) as ReadyName[];

/** By lot, for exactly the points: always somebody to look, a ship and a few soldiers. */
export function randomArmy(random: () => number, budget = BUDGET): number[] {
  const army: number[] = [SCOUT, FRIGATE, ...of(SOLDIER, 4)];
  for (;;) {
    const left = budget - armyPrice(army);
    const choice = FOR_HIRE.filter((kind) => kind !== SOLDIER && kind !== BEAVER && canAdd(army, kind, budget));
    // The last points go to soldiers, and to a second scout when they are enough.
    if (left <= 1 || choice.length === 0) break;
    army.push(choice[Math.floor(random() * choice.length)] as number);
  }
  while (canAdd(army, SOLDIER, budget)) army.push(SOLDIER);
  return sorted(army);
}
