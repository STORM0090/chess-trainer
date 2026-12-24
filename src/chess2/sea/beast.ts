// The kraken, the trump of the bot on this level. It swims under water and is no piece then. When prey is
// close enough it comes up: its head and the nine cells it holds are seen by everybody, and only at the
// end of the bot's next turn it drags down whoever is still there. Any blow on the head sends it away.
//
// It hunts by the view of the bot, like all its pieces: a hidden diver is as safe from it as from them.

import { BRIDGE, CELLS, NEAR, yOf, xOf, distance } from './map.ts';
import { KING, KRAKEN, priceOf, kindOf } from './kinds.ts';
import { believed, viewFor } from './fog.ts';
import { takeOff } from './play.ts';
import { addPiece, isWater, pieceAt, type Beast, type State } from './state.ts';

/** Cells it swims between two rounds. */
const SWIMS = 4;
/** The price of what it wants to drag down, or it stays below. */
const LEAST_PREY = 3;
/** Rounds of rest after it has struck. */
export const DIGESTS = 4;

/** The cells its arms hold when its head is here. */
export const armsAt = (cell: number): number[] => [cell, ...(NEAR[cell] as readonly number[]).filter((to) => to >= 0)];

/** What it would drag down from here, less what would go down of its own side. */
function preyAt(view: State, cell: number): number {
  return armsAt(cell).reduce((sum, to) => {
    const piece = pieceAt(view, to);
    if (!piece || piece.kind === KING || piece.kind === KRAKEN || piece.frozen > 0 || piece.owner === 2) return sum;
    return sum + (piece.owner === 0 ? 1 : -1) * priceOf(piece.kind);
  }, 0);
}

export interface Aim {
  at: number;
  surfaces: boolean;
}

/** Where it goes next, by the view of the bot and nothing else. */
export function aimOf(view: State, beast: Beast): Aim {
  const terrain = believed(view);
  const steps = new Int16Array(CELLS).fill(-1);
  const from = new Int16Array(CELLS);
  steps[beast.at] = 0;
  const queue = [beast.at];
  for (const cell of queue) {
    for (const to of NEAR[cell] as readonly number[]) {
      if (to < 0 || steps[to] !== -1 || !(isWater(terrain[to] as number) || terrain[to] === BRIDGE)) continue;
      steps[to] = (steps[cell] as number) + 1;
      from[to] = cell;
      queue.push(to);
    }
  }
  const places = queue.filter((cell) => isWater(terrain[cell] as number) && view.board[cell] === 0);
  const best = (among: readonly number[], value: (cell: number) => number): number | undefined =>
    among.reduce<number | undefined>((top, cell) => (top === undefined || value(cell) > value(top) ? cell : top), undefined);
  const hunted = places.filter((cell) => preyAt(view, cell) >= LEAST_PREY);
  const nearby = hunted.filter((cell) => (steps[cell] as number) <= SWIMS);
  if (beast.rest === 0 && nearby.length > 0) return { at: best(nearby, (cell) => preyAt(view, cell) - (steps[cell] as number) / 10) as number, surfaces: true };

  // Nobody within reach: towards the best prey, to where a ship was seen last, or to the straits.
  const ships = view.memory[1].filter(({ kind }) => kindOf(kind).home !== 'land').map(({ at }) => at);
  const goal =
    best(hunted, (cell) => preyAt(view, cell) - (steps[cell] as number) / 2) ??
    (ships.length > 0
      ? best(places, (cell) => -Math.min(...ships.map((ship) => distance(ship, cell))) - (steps[cell] as number) / 100)
      : best(places.filter((cell) => yOf(cell) === 12 && xOf(cell) > 3 && xOf(cell) < 16), (cell) => -(steps[cell] as number)));
  if (goal === undefined) return { at: beast.at, surfaces: false };
  let at = goal;
  while ((steps[at] as number) > SWIMS || !isWater(terrain[at] as number)) at = from[at] as number;
  return { at, surfaces: false };
}

/** Its turn, right after the turn of the bot. */
export function actBeast(state: State): void {
  const { beast } = state;
  if (!beast) return;
  if (beast.marks.length > 0) return drag(state, beast);
  if (beast.rest > 0) beast.rest--;
  const { at, surfaces } = aimOf(viewFor(state, 1), beast);
  beast.at = at;
  if (!surfaces) return;
  // Somebody it did not know of sits there, or the water is dammed: it waits below.
  if (state.board[at] !== 0 || !isWater(state.terrain[at] as number)) return;
  beast.id = addPiece(state, 1, KRAKEN, at).id;
  beast.marks = armsAt(at);
  state.happened.push({ what: 'surface', at, kind: KRAKEN, owner: 1, id: beast.id });
}

function drag(state: State, beast: Beast): void {
  state.happened.push({ what: 'strike', at: beast.at, kind: KRAKEN, owner: 1 });
  for (const cell of beast.marks) {
    const victim = pieceAt(state, cell);
    // The ice holds, and kings are out of its reach.
    if (!victim || victim.kind === KING || victim.kind === KRAKEN || victim.frozen > 0) continue;
    takeOff(state, victim, victim.owner === 1 ? undefined : 1, 'sink');
  }
  state.board[beast.at] = 0;
  state.pieces[beast.id] = undefined;
  beast.marks = [];
  beast.id = 0;
  beast.rest = DIGESTS;
}
