// What an order does, and what happens between two turns. `play` is the only way from one state of a
// battle to the next; the same start and the same orders always give the same battle.

import { BUSH, CELLS, ISLAND, LAND, NEAR, ROCK, cellNamed, distance, kingCell, nameOf, next, xOf, yOf } from './map.ts';
import {
  BASTION,
  FRIGATE,
  FROST,
  HEAD_PRICE,
  KING,
  KRAKEN,
  PAWN,
  PETREL,
  PROMOTIONS,
  QUEEN,
  SIREN,
  THUNDERER,
  isFighter,
  kindOf,
  priceOf,
} from './kinds.ts';
import { isSeen, look, viewFor } from './fog.ts';
import { canHit, canStand, carriersFor, isFarLeap, isInCheck, isShielded, kingFoes, landings, reach, uses, wayTo } from './moves.ts';
import { actBeast } from './beast.ts';
import { actPirates, nextRaid } from './pirates.ts';
import {
  ORDERS,
  SIEGE,
  addPiece,
  atCastle,
  clone,
  hasShip,
  inCastle,
  isWater,
  newState,
  passengersOf,
  pieceAt,
  rivalOf,
  type End,
  type Happening,
  type Owner,
  type Piece,
  type Side,
  type Start,
  type State,
} from './state.ts';

export type Do = 'go' | 'use' | 'land' | 'end';

/**
 * One order. `from` and `to` are cells. `n` is the passenger for `land`, for `use` the variation whose
 * ability it is, and for the last step of a pawn what it becomes.
 */
export interface Order {
  do: Do;
  from: number;
  to: number;
  n: number;
}

export const order = (what: Do, from = 0, to = 0, n = 0): Order => ({ do: what, from, to, n });
export const END: Order = order('end');

/** The way orders are saved: "go:j6-j9", "use:g7-h9:33", "end". */
export const orderText = ({ do: what, from, to, n }: Order): string =>
  what === 'end' ? what : `${what}:${nameOf(from)}-${nameOf(to)}${n ? `:${n}` : ''}`;

export function parseOrder(text: string): Order | undefined {
  if (text === 'end') return END;
  const found = /^(go|use|land):([a-t]\d{1,2})-([a-t]\d{1,2})(?::(\d+))?$/.exec(text);
  if (!found) return undefined;
  const [from, to] = [cellNamed(found[2] as string), cellNamed(found[3] as string)];
  if ([from, to].some((cell) => cell < 0 || cell >= CELLS)) return undefined;
  return order(found[1] as Do, from, to, Number(found[4] ?? 0));
}

const isSame = (a: Order, b: Order): boolean => a.do === b.do && a.from === b.from && a.to === b.to && a.n === b.n;

/** Every order for one piece of the side to move, without a look at the king. */
export function ordersOf(state: State, piece: Piece): Order[] {
  if (piece.done || piece.frozen > 0 || piece.ship !== 0) return [];
  const orders: Order[] = [];
  const { at, kind, owner } = piece;
  reach(state, piece, (to) => {
    if (kind === PAWN && atCastle(state, rivalOf(owner as Side), to)) for (const officer of PROMOTIONS) orders.push(order('go', at, to, officer));
    else orders.push(order('go', at, to));
  });
  for (const ship of carriersFor(state, piece)) orders.push(order('go', at, ship.at));
  uses(state, piece, (to, ability) => orders.push(order('use', at, to, ability)));
  return orders;
}

export function landingsOf(state: State, ship: Piece): Order[] {
  const orders: Order[] = [];
  landings(state, ship, (to, passenger) => orders.push(order('land', ship.at, to, passenger.id)));
  return orders;
}

/** Every order of the side to move that leaves its king in peace, as far as this state knows. */
export function legalOrders(state: State): Order[] {
  const all = state.pieces.flatMap((piece) =>
    piece && piece.owner === state.side && piece.ship === 0 ? [...ordersOf(state, piece), ...landingsOf(state, piece)] : [],
  );
  const orders = all.filter((one) => isSafe(state, one));
  return isInCheck(state, state.side) ? orders : [...orders, END];
}

/** Does the king of the side to move stand in peace after this order? `view` as for `carryOut`. */
export function isSafe(state: State, one: Order, view: State = state): boolean {
  const after = clone(state);
  carryOut(after, one, view);
  return !isInCheck(after, state.side);
}

/** Is it an order this side may give, by what it sees itself? */
function isOrder(view: State, one: Order): boolean {
  if (one.do === 'end') return !isInCheck(view, view.side);
  const piece = pieceAt(view, one.from);
  if (!piece || piece.owner !== view.side) return false;
  return (one.do === 'land' ? landingsOf(view, piece) : ordersOf(view, piece)).some((other) => isSame(other, one));
}

const tell = (state: State, what: Happening['what'], at: number, more: Omit<Happening, 'what' | 'at'> = {}): void => {
  state.happened.push({ what, at, ...more });
};

// --- Blows -----------------------------------------------------------------------------------------

/** Takes a piece off the board, with everybody it carries. The spoils go to `by`, if it is somebody else. */
export function takeOff(state: State, victim: Piece, by: Owner | undefined, what: Happening['what'] = 'hit'): void {
  for (const passenger of passengersOf(state, victim)) takeOff(state, passenger, by, 'sink');
  const { id, kind, owner, at } = victim;
  if (state.board[at] === id) state.board[at] = 0;
  state.pieces[id] = undefined;
  tell(state, what, at, { id, kind, owner });
  if (owner !== 2 && kindOf(kind).home === 'land') state.lost[owner].push(kind);
  if (by !== undefined && by !== 2 && by !== owner) state.spoils[by] += priceOf(kind);
}

/** One blow. True when the victim is gone. A king breaks through a shield, or a shield beside him would be mate. */
export function strike(state: State, victim: Piece, by: Owner | undefined, king = false): boolean {
  if (victim.kind === KRAKEN) {
    hurtBeast(state, victim, by);
    return true;
  }
  if (!king && isShielded(state, victim)) {
    victim.rest = kindOf(BASTION).rest;
    tell(state, 'block', victim.at, { id: victim.id, kind: victim.kind, owner: victim.owner });
    return false;
  }
  takeOff(state, victim, by, kindOf(victim.kind).home === 'water' ? 'sink' : 'hit');
  return true;
}

/** The kraken is hit on its head: it dives without its prey, and with the last of its lives for good. */
function hurtBeast(state: State, head: Piece, by: Owner | undefined): void {
  const { beast } = state;
  if (!beast) return;
  const hits = beast.hits + 1;
  state.board[head.at] = 0;
  state.pieces[head.id] = undefined;
  state.beast = hits < state.rules.lives ? { ...beast, hits, marks: [], rest: 5, id: 0 } : undefined;
  tell(state, 'dive', head.at, { kind: KRAKEN, owner: 1, n: hits });
  if (by === 0) state.spoils[0] += HEAD_PRICE;
}

/** Who has taken a piece is seen by the one who lost it. */
const showTo = (state: State, side: Owner, piece: Piece): void => {
  if (side !== 2 && !state.open[side].includes(piece.id)) state.open[side].push(piece.id);
};

// --- Movement --------------------------------------------------------------------------------------

/** Puts a piece on a cell. Whoever is on board goes along, and a chest is opened. */
function put(state: State, piece: Piece, to: number): void {
  if (piece.ship === 0 && state.board[piece.at] === piece.id) state.board[piece.at] = 0;
  piece.ship = 0;
  piece.at = to;
  state.board[to] = piece.id;
  if (kindOf(piece.kind).room > 0) for (const passenger of passengersOf(state, piece)) passenger.at = to;
  if (piece.owner !== 2 && state.terrain[to] === ISLAND) openChest(state, piece.owner, to);
}

/** What a chest gives this side: the dearest piece it has lost. A queen does not fit into a chest; for whoever has lost nobody there is a pawn. */
export function chestFor(state: State, side: Side): number {
  // Of two that cost the same it is the one lost last.
  return state.lost[side].reduce((best, kind) => (kind !== QUEEN && priceOf(kind) >= priceOf(best) ? kind : best), PAWN);
}

/** The piece from a chest stands in the own castle, as close to the king as there is room. */
function openChest(state: State, side: Side, at: number): void {
  state.terrain[at] = ROCK;
  const kind = chestFor(state, side);
  const lost = state.lost[side].lastIndexOf(kind);
  if (lost >= 0) state.lost[side].splice(lost, 1);
  tell(state, 'chest', at, { owner: side, kind });
  const home = kingCell(state.map, side);
  const [cell] = state.board.reduce<number[]>((free, id, to) => (id === 0 && canStand('land', state.terrain[to] as number) ? [...free, to] : free), [])
    .sort((a, b) => distance(a, home) - distance(b, home) || a - b);
  if (cell === undefined) return;
  const piece = addPiece(state, side, kind, cell);
  piece.done = true;
  tell(state, 'back', cell, { owner: side, kind, id: piece.id });
}

/** Those whom this piece sees from where it is now, and nobody of its side saw when the order was given. */
const metBy = (state: State, view: State, piece: Piece): Piece[] =>
  state.pieces.filter(
    (other): other is Piece =>
      other !== undefined && other.owner !== piece.owner && other.ship === 0 && !view.pieces[other.id] && distance(other.at, piece.at) <= kindOf(piece.kind).sight,
  );

/**
 * Goes along the way as far as it is open, and strikes the first stranger on it. With the `view` in which the
 * order was given it also stops halfway as soon as it sees an enemy who is not in that view.
 */
export function goAlong(state: State, piece: Piece, path: readonly number[], jumps = false, view?: State): void {
  const start = piece.at;
  const { home } = kindOf(piece.kind);
  tell(state, 'go', start, { from: start, id: piece.id, kind: piece.kind, owner: piece.owner });
  const event = state.happened.at(-1) as Happening;
  for (const [step, cell] of path.entries()) {
    const other = pieceAt(state, cell);
    if (other) {
      // A pawn strikes slantwise only: straight ahead it stops in front of a stranger.
      if (canHit(piece, other) && !(piece.kind === PAWN && xOf(piece.at) === xOf(cell))) {
        const { owner } = other;
        if (!strike(state, other, piece.owner, piece.kind === KING)) {
          // The shield has held: back to where it came from.
          if (piece.at !== start) put(state, piece, start);
          event.at = start;
          showTo(state, owner, piece);
          return;
        }
        if (canStand(home, state.terrain[cell] as number) && state.board[cell] === 0) put(state, piece, cell);
        event.at = piece.at;
        showTo(state, owner, piece);
      }
      return;
    }
    const ground = state.terrain[cell] as number;
    if (!canStand(home, ground)) return;
    put(state, piece, cell);
    event.at = cell;
    if (ground === BUSH && !jumps) return;
    const met = view && step < path.length - 1 ? metBy(state, view, piece) : [];
    for (const { id } of met) tell(state, 'halt', cell, { from: start, id: piece.id, kind: piece.kind, owner: piece.owner, n: id });
    if (met.length > 0) return;
  }
}

function goTo(state: State, piece: Piece, { to, n }: Order, view: State): void {
  const ship = pieceAt(state, to);
  if (ship && ship.owner === piece.owner) {
    tell(state, 'board', to, { from: piece.at, id: piece.id, kind: piece.kind, owner: piece.owner });
    state.board[piece.at] = 0;
    piece.ship = ship.id;
    piece.at = to;
    return;
  }
  const from = piece.at;
  const path = wayTo(view, view.pieces[piece.id] ?? piece, to);
  if (!path) return;
  const isFar = isFarLeap(from, to);
  goAlong(state, piece, path, path.length === 1 && distance(from, to) > 1, view);
  // Nobody else goes four cells one way and two the other, so it was the ability.
  if (isFar && path.length === 1) piece.rest = kindOf(PETREL).rest;
  if (piece.kind === PAWN && piece.at !== from && atCastle(state, rivalOf(piece.owner as Side), piece.at)) {
    piece.kind = PROMOTIONS.includes(n) ? n : QUEEN;
    tell(state, 'promote', piece.at, { id: piece.id, kind: piece.kind, owner: piece.owner });
  }
}

// --- Abilities ------------------------------------------------------------------------------------

/** A shell comes down: whoever stands there is gone. A shield holds it, the ice breaks and saves, a king is not hurt. */
function fall(state: State, at: number, by: Side): void {
  tell(state, 'fall', at);
  if (state.terrain[at] === BUSH) state.terrain[at] = LAND;
  const victim = pieceAt(state, at);
  if (!victim || victim.kind === KING) return;
  if (victim.frozen > 0) victim.frozen = 0;
  else strike(state, victim, by);
}

function useAbility(state: State, piece: Piece, { to, n }: Order): void {
  const owner = piece.owner as Side;
  piece.rest = kindOf(n).rest;
  if (n === THUNDERER) {
    state.shells.push({ at: to, owner });
    tell(state, 'shoot', to, { from: piece.at, owner });
    return;
  }
  const who = pieceAt(state, to);
  if (!who) return;
  showTo(state, who.owner, piece);
  if (n === FROST) {
    who.frozen = 1;
    tell(state, 'freeze', to, { from: piece.at, id: who.id, kind: who.kind, owner: who.owner });
  } else if (n === SIREN) {
    const beside = next(piece.at, Math.sign(xOf(to) - xOf(piece.at)), Math.sign(yOf(to) - yOf(piece.at)));
    put(state, who, beside);
    who.held = true;
    tell(state, 'pull', beside, { from: to, id: who.id, kind: who.kind, owner: who.owner });
  }
}

/**
 * Changes the state as the order says. It is not asked here whether the order is allowed. `view` is
 * the battle as the side sees it before the order: the way is chosen by it, and what stands on that way
 * in truth is found out by going.
 */
export function carryOut(state: State, one: Order, view: State = state): void {
  if (one.do === 'end') return;
  if (one.do === 'land') {
    const passenger = state.pieces[one.n];
    if (!passenger) return;
    passenger.done = true;
    tell(state, 'land', one.to, { from: one.from, id: passenger.id, kind: passenger.kind, owner: passenger.owner });
    put(state, passenger, one.to);
    return;
  }
  const piece = pieceAt(state, one.from);
  if (!piece) return;
  piece.done = true;
  if (one.do === 'go') goTo(state, piece, one, view);
  else useAbility(state, piece, one);
}

// --- Turns ----------------------------------------------------------------------------------------

/** Nobody left who can take. */
const isBare = (state: State, side: Side): boolean => !state.pieces.some((piece) => piece?.owner === side && isFighter(piece.kind));

/** At equal spoils the one who went second wins: the first order was worth something. */
export const countWinner = ({ spoils }: Pick<State, 'spoils'>): Side => (spoils[0] > spoils[1] ? 0 : 1);

const over = (state: State, kind: End['kind'], winner: Side): void => {
  state.end ??= { kind, winner, round: state.round };
};

function finishTurn(state: State): void {
  const { side } = state;
  const rival = rivalOf(side);
  const besieges = state.pieces.some(
    (piece) => piece?.owner === side && piece.kind !== KING && piece.ship === 0 && piece.frozen === 0 && inCastle(state, rival, piece.at),
  );
  state.siege[side] = besieges ? state.siege[side] + 1 : 0;
  if (state.siege[side] >= SIEGE) return over(state, 'castle', side);
  if (isBare(state, rival)) return over(state, 'bare', side);
  if (isBare(state, side)) return over(state, 'bare', rival);
  for (const piece of state.pieces) {
    if (!piece) continue;
    if (piece.owner === side) {
      if (piece.frozen > 0) piece.frozen--;
      if (piece.rest > 0) piece.rest--;
    } else piece.done = false;
    piece.held = false;
  }
  state.open[side] = [];
  if (side === 1) {
    actBeast(state);
    actPirates(state);
    if (state.round >= state.rules.last) return over(state, 'count', countWinner(state));
    state.round++;
    if (state.round === state.rules.dawn) tell(state, 'dawn', 0);
  }
  state.side = rival;
  state.left = ORDERS;
  startTurn(state);
}

/** Rounds without a frigate after which a new one comes to the dock. */
const NEW_SHIP = 6;

/** Free water by an own dock, when no enemy stands on it. */
function dockWater(state: State, side: Side): number | undefined {
  for (const dock of state.map.docks[side]) {
    const guard = pieceAt(state, dock);
    if (guard && guard.owner !== side) continue;
    const water = (NEAR[dock] as readonly number[]).find((cell) => cell >= 0 && isWater(state.terrain[cell] as number) && state.board[cell] === 0);
    if (water !== undefined) return water;
  }
  return undefined;
}

function startTurn(state: State): void {
  const { side } = state;
  const down = state.shells.filter(({ owner }) => owner === side);
  state.shells = state.shells.filter(({ owner }) => owner !== side);
  for (const { at, owner } of down) fall(state, at, owner);

  state.shipless[side] = hasShip(state, side) || !state.rules.fleets[side] ? 0 : state.shipless[side] + 1;
  const water = state.shipless[side] >= NEW_SHIP ? dockWater(state, side) : undefined;
  if (water !== undefined) {
    addPiece(state, side, FRIGATE, water);
    state.shipless[side] = 0;
    tell(state, 'ship', water, { kind: FRIGATE, owner: side });
  }
  look(state);
  const foes = kingFoes(state, side);
  for (const foe of foes) showTo(state, side, foe);
  if (foes.length > 0 && !hasEscape(state)) over(state, 'mate', rivalOf(side));
}

/**
 * Is there an order that saves the king? By what the side sees, but tried on the real board. One that is cut short
 * on its way counts too: it is refused, those who were met are shown, and then it can be given again.
 */
function hasEscape(state: State): boolean {
  const view = viewFor(state, state.side);
  return view.pieces.some((piece) => {
    if (!piece || piece.owner !== state.side || piece.ship !== 0) return false;
    return [...ordersOf(view, piece), ...landingsOf(view, piece)].some((one) => isSafe(view, one) && (isSafe(state, one, view) || isSafe(state, one)));
  });
}

/** The state before the first order. */
export function newBattle(start: Start): State {
  const state = newState(start);
  if (start.raids) nextRaid(state);
  look(state);
  return state;
}

/**
 * The battle after an order. An order that opens the own king to somebody in the fog is not carried
 * out: the hidden piece is shown, `happened` says "refused", and another order can be given. So it is with
 * an order that would have saved the king and was cut short by somebody in the fog. Throws when the order
 * could never be given.
 */
export function play(before: State, one: Order): State {
  if (before.end) throw new Error('The battle is over');
  const { side } = before;
  const view = viewFor(before, side);
  if (!isOrder(view, one)) throw new Error(`Not an order of the big map: ${orderText(one)}`);
  const state = clone(before);
  if (one.do === 'end') {
    finishTurn(state);
    return state;
  }
  carryOut(state, one, view);
  if (isInCheck(state, side)) {
    if (!isSafe(view, one)) throw new Error(`Not an order of the big map, the king is left alone: ${orderText(one)}`);
    const back = clone(before);
    for (const foe of kingFoes(state, side)) if (!isSeen(before, side, foe)) back.open[side].push(foe.id);
    const met = state.happened.flatMap(({ what, n }) => (what === 'halt' && n !== undefined ? [n] : []));
    for (const id of met) if (!back.open[side].includes(id)) back.open[side].push(id);
    tell(back, 'refused', one.to, { from: one.from, owner: side, ...(met.length > 0 ? { n: met[0] as number } : {}) });
    return back;
  }
  look(state);
  state.left--;
  // Whoever attacks the king has to wait for the answer.
  if (isInCheck(state, rivalOf(side))) state.left = 0;
  if (state.left === 0) finishTurn(state);
  return state;
}

/** Whoever gives up loses. */
export const giveUp = (state: State, side: Side): State => ({
  ...state,
  happened: [],
  end: { kind: 'resign', winner: rivalOf(side), round: state.round },
});
