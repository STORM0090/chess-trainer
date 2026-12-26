// One battle on the big map between two bots, and the worker that plays a list of them.

import { setPriority } from 'node:os';
import { isMainThread, parentPort, workerData } from 'node:worker_threads';
import { seededRandom } from '../../shared/bot/policy.ts';
import type { Army } from '../../src/chess2/sea/army.ts';
import { playTurn, type Skill } from '../../src/chess2/sea/bot.ts';
import { PAWN, baseOf, isVariation, priceOf } from '../../src/chess2/sea/kinds.ts';
import { isWater, rivalOf, type End, type Piece, type Side, type State } from '../../src/chess2/sea/state.ts';
import { isSeen, viewFor } from '../../src/chess2/sea/fog.ts';
import { wayTo } from '../../src/chess2/sea/moves.ts';
import { newBattle, play } from '../../src/chess2/sea/play.ts';
import { CELLS, UNKNOWN, distance, xOf, yOf } from '../../src/chess2/sea/map.ts';

export interface SeaJob {
  id: number;
  seed: number;
  skills: [Skill, Skill];
  armies: [Army, Army];
  /** The side that has the army asked about, when two armies are compared. */
  first: Side;
  raids: boolean;
  beast: boolean;
}

/** What the side below sees in one round, all of it shares from 0 to 1. */
export interface Glimpse {
  round: number;
  /** Cells in sight when its turn begins, and cells it has ever seen. */
  map: number;
  known: number;
  /** Pieces of the enemy in sight when its turn begins, and those seen at some moment of the turn. */
  foes: number;
  ever: number;
}

export interface SeaResult extends SeaJob {
  end: End;
  spoils: [number, number];
  /** The first round in which each side: had somebody beyond the straits, had landed from a ship there, saw an enemy, got a new officer from a pawn. */
  crossed: [number, number];
  landed: [number, number];
  met: [number, number];
  promoted: [number, number];
  glimpses: Glimpse[];
  /** Chests opened, blows held, abilities used, steps of pawns, blows of the kraken. */
  count: Record<string, number>;
  orders: number;
  /** Milliseconds for a turn: all together and the longest. */
  spent: number;
  turns: number;
  longest: number;
}

/** A piece that has moved in the last turn of its side, and the enemies its side did not see when the order was given. */
interface Step {
  base: number;
  /** Its way had more than one cell, so it can meet somebody halfway. */
  long: boolean;
  unseen: ReadonlySet<number>;
  /** Those of them that were in sight when it had arrived. */
  met: ReadonlySet<number>;
}

/** Beyond the straits, seen from the shore of this side. */
const isOver = (side: Side, cell: number): boolean => (side === 0 ? yOf(cell) < 11 : yOf(cell) > 13);

/** Pieces of the enemy that can be seen at all: who is on board is hidden from everybody. */
const foesOf = (state: State, side: Side): number[] =>
  state.pieces.flatMap((piece) => (piece?.owner === rivalOf(side) && piece.ship === 0 ? [piece.id] : []));

const spotted = (state: State, side: Side, ids: readonly number[]): number[] =>
  ids.filter((id) => {
    const piece = state.pieces[id];
    // Whoever was taken in this turn was seen.
    return !piece || isSeen(state, side, piece);
  });

/** The groups in which a move is counted. */
const namesOf = ({ base, long }: Step): string[] => ['all', ...(long ? ['long'] : []), `kind ${base}`];

export function playSea(job: SeaJob): SeaResult {
  const random = seededRandom(job.seed * 7919 + 13);
  let state = newBattle(job);
  const crossed: [number, number] = [0, 0];
  const landed: [number, number] = [0, 0];
  const met: [number, number] = [0, 0];
  const promoted: [number, number] = [0, 0];
  const glimpses: Glimpse[] = [];
  const count: Record<string, number> = {};
  const add = (name: string, n = 1) => (count[name] = (count[name] ?? 0) + n);
  const steps: [Map<number, Step>, Map<number, Step>] = [new Map(), new Map()];
  let orders = 0;
  let spent = 0;
  let turns = 0;
  let longest = 0;
  while (!state.end) {
    const { side } = state;
    const started = performance.now();
    const turn = playTurn(state, job.skills[side], random);
    const took = performance.now() - started;
    spent += took;
    turns++;
    longest = Math.max(longest, took);
    orders += turn.orders.length;
    const foes = foesOf(state, side);
    const ever = new Set(spotted(state, side, foes));
    if (side === 0) {
      glimpses.push({
        round: state.round,
        map: state.seen[0].reduce((sum, cell) => sum + cell, 0) / CELLS,
        known: state.known[0].filter((cell) => cell !== UNKNOWN).length / CELLS,
        foes: ever.size / Math.max(1, foes.length),
        ever: 0,
      });
    }
    // Once more, order by order: every one of them has its own events.
    const [own, theirs] = [steps[side], steps[rivalOf(side)]];
    own.clear();
    for (const one of turn.orders) {
      const mover = state.pieces.find((piece) => piece?.at === one.from && piece.ship === 0);
      add(one.do === 'use' ? `use ${one.n}` : one.do);
      if (one.do === 'land' && landed[side] === 0 && isOver(side, one.to)) landed[side] = state.round;
      if (one.do === 'go' && mover?.kind === PAWN) {
        add('pawn step');
        if (yOf(one.from) === yOf(one.to)) add('pawn aside');
        else if (distance(one.from, one.to) === 2) add('pawn two');
        else if (xOf(one.from) !== xOf(one.to)) add('pawn takes');
      }
      if (one.do === 'go' && mover && distance(one.from, one.to) === 4 && Math.abs(xOf(one.from) - xOf(one.to)) === 2 && Math.abs(yOf(one.from) - yOf(one.to)) === 4) add('far leap');
      else if (one.do === 'go' && mover && distance(one.from, one.to) === 4 && Math.abs(xOf(one.from) - xOf(one.to)) === 4 && Math.abs(yOf(one.from) - yOf(one.to)) === 2) add('far leap');
      const unseen = new Set(foesOf(state, side).filter((id) => !isSeen(state, side, state.pieces[id] as Piece)));
      const long = one.do === 'go' && mover !== undefined && (wayTo(viewFor(state, side), mover, one.to)?.length ?? 0) > 1;
      state = play(state, one);
      const went = state.happened.find(({ what }) => what === 'go');
      if (went && mover && went.id === mover.id) {
        const step: Step = { base: baseOf(mover.kind), long, unseen, met: new Set([...unseen].filter((id) => state.pieces[id] && isSeen(state, side, state.pieces[id]))) };
        own.set(mover.id, step);
        for (const name of namesOf(step)) add(`moved ${name}`);
      }
      // Whoever has moved and is taken at once: did its side see the taker when it gave the order?
      for (const { what, id, kind = 0 } of state.happened) {
        const step = (what === 'hit' || what === 'sink') && id !== undefined && went?.id !== undefined ? theirs.get(id) : undefined;
        if (!step || went?.id === undefined || went.owner !== side) continue;
        const how = !step.unseen.has(went.id) ? 'by one in sight' : step.met.has(went.id) ? 'by one met there' : 'by one never seen';
        for (const name of namesOf(step)) add(`taken ${how}, ${name}`);
        add(`price ${how}`, priceOf(kind));
      }
      if (state.side === side) for (const id of spotted(state, side, foes)) ever.add(id);
      for (const { what, kind = 0, owner } of state.happened) {
        add(`! ${what}`);
        if (what === 'promote') {
          add(`becomes ${kind}`);
          if (owner !== 2 && owner !== undefined && promoted[owner] === 0) promoted[owner] = state.round;
        }
        if (what === 'back') add(`back ${kind}`);
        if ((what === 'hit' || what === 'sink') && isVariation(kind)) add(`lost ${kind}`);
      }
    }
    if (side === 0) (glimpses.at(-1) as Glimpse).ever = ever.size / Math.max(1, foes.length);
    for (const player of [0, 1] as const) {
      if (crossed[player] === 0 && state.pieces.some((piece) => piece?.owner === player && piece.ship === 0 && !isWater(state.terrain[piece.at] as number) && isOver(player, piece.at))) {
        crossed[player] = state.round;
      }
      if (met[player] === 0 && state.memory[player].some(({ id }) => state.pieces[id]?.owner === rivalOf(player))) met[player] = state.round;
    }
  }
  for (const piece of state.pieces) if (piece?.kind === PAWN) add('pawns left');
  return { ...job, end: state.end, spoils: state.spoils, crossed, landed, met, promoted, glimpses, count, orders, spent, turns, longest };
}

if (!isMainThread && parentPort) {
  try {
    setPriority(10);
  } catch {
    // Only a courtesy to the other programs.
  }
  const { battles } = workerData as { battles?: SeaJob[] };
  for (const job of battles ?? []) parentPort.postMessage(playSea(job));
}
