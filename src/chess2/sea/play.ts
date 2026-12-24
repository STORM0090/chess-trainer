// What an order does, and what happens between two turns. `play` is the only way from one state of a
// battle to the next; the same start and the same orders always give the same battle.

import {
  BUSH,
  DAM,
  DX,
  DY,
  ICE_FLOE,
  ICE_WALL,
  ISLAND,
  LAND,
  NEAR,
  ROCK,
  SHALLOW,
  distance,
  next,
  xOf,
  yOf,
  cellNamed,
  nameOf,
} from './map.ts';
import {
  BEAVER,
  BLIZZARD,
  CATAPULT,
  CONJURER,
  DRUMMER,
  FIRESHIP,
  FOR_HIRE,
  FRIGATE,
  HEAD_PRICE,
  HEDGEHOG,
  JOKER,
  KING,
  KRAKEN,
  LAMPLIGHTER,
  MAGNET,
  MINER,
  MORTAR,
  PIRATE,
  PIRATE_SHIP,
  RHINO,
  SOLDIER,
  isFighter,
  kindOf,
  priceOf,
} from './kinds.ts';
import { isSeen, look, viewFor } from './fog.ts';
import {
  attacks,
  canHit,
  canStand,
  carriersFor,
  flightOf,
  isInCheck,
  kingFoes,
  landings,
  marchEnd,
  marchers,
  reach,
  uses,
  wayTo,
} from './moves.ts';
import { actBeast } from './beast.ts';
import { actPirates, bribeOf, nextRaid, ransomOf, sendAway, turnAround } from './pirates.ts';
import {
  DAWN,
  LAST_ROUND,
  ORDERS,
  SIEGE,
  addPiece,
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
  type Mark,
  type Owner,
  type Piece,
  type Side,
  type Start,
  type State,
} from './state.ts';

export type Do = 'go' | 'use' | 'land' | 'hire' | 'pay' | 'set' | 'end';

/**
 * One order. `from` and `to` are cells. `n` is the passenger for `land`, the kind for `hire`, and for
 * a catapult the cell of the piece it throws.
 */
export interface Order {
  do: Do;
  from: number;
  to: number;
  n: number;
}

export const order = (what: Do, from = 0, to = 0, n = 0): Order => ({ do: what, from, to, n });
export const END: Order = order('end');

/** The way orders are saved: "go:j6-j9", "hire:j6-j6:3", "end". */
export function orderText({ do: what, from, to, n }: Order): string {
  if (what === 'end' || what === 'pay' || what === 'set') return what;
  return `${what}:${nameOf(from)}-${nameOf(to)}${n ? `:${n}` : ''}`;
}

export function parseOrder(text: string): Order | undefined {
  if (text === 'end' || text === 'pay' || text === 'set') return order(text);
  const found = /^(go|use|land|hire):([a-t]\d{1,2})-([a-t]\d{1,2})(?::(\d+))?$/.exec(text);
  if (!found) return undefined;
  const [from, to] = [cellNamed(found[2] as string), cellNamed(found[3] as string)];
  if ([from, to].some((cell) => cell < 0 || cell >= 500)) return undefined;
  return order(found[1] as Do, from, to, Number(found[4] ?? 0));
}

const isSame = (a: Order, b: Order): boolean => a.do === b.do && a.from === b.from && a.to === b.to && a.n === b.n;

/** Coins for a new piece. */
export const hirePrice = (kind: number): number => 2 * priceOf(kind);
/** How many ships of its own a side may have. */
export const MOST_SHIPS = 3;

/** Every order for one piece of the side to move, without a look at the king. */
export function ordersOf(state: State, piece: Piece): Order[] {
  if (piece.done || piece.frozen > 0) return [];
  const orders: Order[] = [];
  if (piece.ship === 0) {
    reach(state, piece, (to) => orders.push(order('go', piece.at, to)));
    for (const ship of carriersFor(state, piece)) orders.push(order('go', piece.at, ship.at));
    uses(state, piece, (to, n) => orders.push(order('use', piece.at, to, n)));
  }
  return orders;
}

export function landingsOf(state: State, ship: Piece): Order[] {
  const orders: Order[] = [];
  landings(state, ship, (to, passenger) => orders.push(order('land', ship.at, to, passenger.id)));
  return orders;
}

/** Where a new piece of this kind may stand: in the own castle, or on the water by an own dock. */
export function placesFor(state: State, side: Side, kind: number): number[] {
  if (state.coins[side] < hirePrice(kind) || !FOR_HIRE.includes(kind)) return [];
  const own = state.pieces.filter((piece) => piece?.owner === side);
  const { home, most } = kindOf(kind);
  if (most === 1 && own.some((piece) => piece?.kind === kind)) return [];
  if (home !== 'water') return state.map.castles[side].filter((cell) => state.board[cell] === 0);
  if (own.filter((piece) => piece && piece.kind !== KRAKEN && kindOf(piece.kind).home === 'water').length >= MOST_SHIPS) return [];
  return dockWater(state, side);
}

function dockWater(state: State, side: Side): number[] {
  return state.map.docks[side].flatMap((dock) => {
    const guard = pieceAt(state, dock);
    if (guard && guard.owner !== side) return [];
    return (NEAR[dock] as readonly number[]).filter(
      (cell) => cell >= 0 && isWater(state.terrain[cell] as number) && state.board[cell] === 0,
    );
  });
}

/** Orders that belong to no piece: hiring, and the talk with the pirates. */
export function campOrders(state: State): Order[] {
  const { side } = state;
  if (isInCheck(state, side)) return [];
  const purse = state.coins[side];
  return [
    ...FOR_HIRE.flatMap((kind) => placesFor(state, side, kind).map((cell) => order('hire', cell, cell, kind))),
    ...(ransomOf(state, side) <= purse ? [order('pay')] : []),
    ...(bribeOf(state, side) <= purse ? [order('set')] : []),
  ];
}

/** Every order of the side to move that leaves its king in peace, as far as this state knows. */
export function legalOrders(state: State): Order[] {
  const all = state.pieces.flatMap((piece) =>
    piece && piece.owner === state.side && piece.ship === 0 ? [...ordersOf(state, piece), ...landingsOf(state, piece)] : [],
  );
  const orders = [...all.filter((one) => isSafe(state, one)), ...campOrders(state)];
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
  if (one.do === 'hire' || one.do === 'pay' || one.do === 'set') return campOrders(view).some((other) => isSame(other, one));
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
  if (state.board[victim.at] === victim.id) state.board[victim.at] = 0;
  state.pieces[victim.id] = undefined;
  tell(state, what, victim.at, { id: victim.id, kind: victim.kind, owner: victim.owner });
  if (by === undefined || by === 2 || by === victim.owner) return;
  const price = priceOf(victim.kind);
  if (victim.owner !== 2) state.spoils[by] += price;
  if (state.trade) state.coins[by] += price;
}

/** One blow. True when the victim is gone. */
export function strike(state: State, victim: Piece, by: Owner | undefined, heavy: boolean, king = false): boolean {
  if (victim.kind === KRAKEN) {
    hurtBeast(state, victim, by);
    return true;
  }
  if (victim.shield > 0 && !heavy && !king) {
    victim.shield--;
    tell(state, 'block', victim.at, { id: victim.id, kind: victim.kind, owner: victim.owner });
    return false;
  }
  takeOff(state, victim, by, kindOf(victim.kind).home === 'water' ? 'sink' : 'hit');
  return true;
}

/** The kraken is hit on its head: it dives without its prey, and with the third blow for good. */
function hurtBeast(state: State, head: Piece, by: Owner | undefined): void {
  const { beast } = state;
  if (!beast) return;
  const hits = beast.hits + 1;
  state.board[head.at] = 0;
  state.pieces[head.id] = undefined;
  state.beast = hits < kindOf(KRAKEN).shield ? { ...beast, hits, marks: [], rest: 5, id: 0 } : undefined;
  tell(state, 'dive', head.at, { kind: KRAKEN, owner: 1, n: hits });
  if (by !== 0) return;
  state.spoils[0] += HEAD_PRICE;
  if (state.trade) state.coins[0] += HEAD_PRICE;
}

/** Who has taken a piece is seen by the one who lost it. */
const showTo = (state: State, side: Owner, piece: Piece): void => {
  if (side !== 2 && !state.open[side].includes(piece.id)) state.open[side].push(piece.id);
};

// --- Movement --------------------------------------------------------------------------------------

/** Puts a piece on a cell and does what comes with it: lamps go out, flags change, chests open. */
function put(state: State, piece: Piece, to: number): void {
  if (piece.ship === 0 && state.board[piece.at] === piece.id) state.board[piece.at] = 0;
  piece.ship = 0;
  piece.at = to;
  state.board[to] = piece.id;
  // Whoever is on board goes along.
  if (kindOf(piece.kind).room > 0) for (const passenger of passengersOf(state, piece)) passenger.at = to;
  const { owner } = piece;
  if (owner === 2) return;
  const lamp = state.lamps.findIndex((one) => one.at === to && one.owner !== owner);
  if (lamp >= 0) {
    state.lamps.splice(lamp, 1);
    tell(state, 'lamp', to, { n: 0 });
  }
  if (state.terrain[to] === ISLAND) {
    state.terrain[to] = ROCK;
    const n = state.chests[to] ?? 0;
    if (state.trade) state.coins[owner] += n;
    tell(state, 'coins', to, { owner, n });
  }
}

/** Mills change their flag when somebody has stopped there. */
function raiseFlag(state: State, piece: Piece): void {
  const { owner } = piece;
  const mill = state.mills.find(({ at }) => at === piece.at);
  if (!mill || owner === 2 || mill.owner === owner || piece.kind === KING) return;
  mill.owner = owner;
  tell(state, 'mill', piece.at, { owner });
}

/** A mine of somebody else under the feet. True when the walk ends here. */
function treadOn(state: State, piece: Piece): boolean {
  const mine = state.mines.findIndex(({ at, owner }) => at === piece.at && owner !== piece.owner);
  if (mine < 0) return false;
  const [{ owner }] = state.mines.splice(mine, 1) as [Mark];
  tell(state, 'boom', piece.at);
  if (piece.kind !== KING) strike(state, piece, owner, false);
  return true;
}

/** Goes along the way as far as it is open, and strikes the first stranger on it. */
export function goAlong(state: State, piece: Piece, path: readonly number[], heavy: boolean, jumps: boolean): void {
  const start = piece.at;
  const { home } = kindOf(piece.kind);
  const tramples = piece.kind === RHINO || (piece.kind === JOKER && path.length > 1 && heavy);
  tell(state, 'go', path.at(-1) as number, { from: start, id: piece.id, kind: piece.kind, owner: piece.owner });
  const { happened } = state;
  const event = happened[happened.length - 1] as Happening;
  event.at = start;
  for (const cell of path) {
    const other = pieceAt(state, cell);
    if (other) {
      // A soldier strikes slantwise only: straight ahead he stops in front of a stranger.
      const straight = distance(piece.at, cell) === 1 && (xOf(piece.at) === xOf(cell) || yOf(piece.at) === yOf(cell));
      if (canHit(piece, other) && kindOf(piece.kind).bites && !(piece.kind === SOLDIER && straight)) {
        const spines = other.kind === HEDGEHOG && piece.kind !== KING;
        const { owner } = other;
        if (!strike(state, other, piece.owner, heavy, piece.kind === KING)) {
          // The shield has held: back to where it came from.
          if (piece.at !== start) put(state, piece, start);
          event.at = start;
          showTo(state, owner, piece);
          return;
        }
        if (canStand(home, state.terrain[cell] as number) && state.board[cell] === 0) {
          put(state, piece, cell);
          event.at = cell;
          if (spines && strike(state, piece, owner, false)) return;
          treadOn(state, piece);
        } else event.at = piece.at;
        if (state.pieces[piece.id]) showTo(state, owner, piece);
      }
      break;
    }
    const ground = state.terrain[cell] as number;
    if (!canStand(home, ground)) break;
    put(state, piece, cell);
    event.at = cell;
    if (treadOn(state, piece)) break;
    if (ground === BUSH && !jumps) {
      if (!tramples) break;
      state.terrain[cell] = LAND;
    }
  }
  if (state.pieces[piece.id]) raiseFlag(state, piece);
}

function goTo(state: State, piece: Piece, to: number, view: State): void {
  const ship = pieceAt(state, to);
  if (ship && ship.owner === piece.owner) {
    tell(state, 'board', to, { from: piece.at, id: piece.id, kind: piece.kind, owner: piece.owner });
    state.board[piece.at] = 0;
    piece.ship = ship.id;
    piece.at = to;
    return;
  }
  const way = wayTo(view, view.pieces[piece.id] ?? piece, to);
  if (way) goAlong(state, piece, way.path, way.heavy, way.path.length === 1 && distance(piece.at, to) > 1);
}

// --- Abilities ------------------------------------------------------------------------------------

function burn(state: State, cell: number): void {
  if (state.terrain[cell] === BUSH) state.terrain[cell] = LAND;
}

const removeMarks = (marks: Mark[], cell: number): Mark[] => marks.filter(({ at }) => at !== cell);

/** A shell comes down: whoever stands there is gone, splinters break the shields next to it. */
function fall(state: State, at: number, by: Side): void {
  tell(state, 'fall', at);
  const victim = pieceAt(state, at);
  if (victim && victim.kind !== KING) {
    // The ice breaks and saves whoever was in it.
    if (victim.frozen > 0) victim.frozen = 0;
    else if (victim.kind === KRAKEN) strike(state, victim, by, true);
    else takeOff(state, victim, by);
  }
  burn(state, at);
  if (state.terrain[at] === DAM) state.terrain[at] = SHALLOW;
  state.mines = removeMarks(state.mines, at);
  state.lamps = removeMarks(state.lamps, at);
  for (const cell of (NEAR[at] as readonly number[]).slice(0, 4)) {
    if (cell < 0) continue;
    burn(state, cell);
    const beside = pieceAt(state, cell);
    if (beside && beside.kind !== KRAKEN) beside.shield = 0;
  }
}

/** The fire ship blows up with everything next to it, friends too. Only kings stay. */
function blowUp(state: State, piece: Piece): void {
  tell(state, 'boom', piece.at, { kind: FIRESHIP });
  const by = piece.owner;
  for (const cell of [piece.at, ...(NEAR[piece.at] as readonly number[])]) {
    if (cell < 0) continue;
    const victim = pieceAt(state, cell);
    if (victim && victim.kind !== KING && victim.frozen === 0) strike(state, victim, victim.owner === by ? undefined : by, true);
    burn(state, cell);
  }
}

function useAbility(state: State, piece: Piece, { to, n }: Order): void {
  const owner = piece.owner as Side;
  const { rest } = kindOf(piece.kind);
  // It counts down at the start of every own turn, the next one too.
  piece.rest = rest;
  switch (piece.kind) {
    case MORTAR:
      state.shells.push({ at: to, owner, left: flightOf(distance(piece.at, to)) });
      tell(state, 'shoot', to, { from: piece.at, owner });
      return;
    case BLIZZARD: {
      const victim = pieceAt(state, to);
      if (victim) {
        victim.frozen = 2;
        showTo(state, victim.owner, piece);
      } else {
        const under = state.terrain[to] as number;
        state.ice.push({ at: to, owner, left: 2, under });
        state.terrain[to] = isWater(under) ? ICE_FLOE : ICE_WALL;
      }
      tell(state, 'freeze', to, { from: piece.at, ...(victim ? { id: victim.id, kind: victim.kind } : {}) });
      return;
    }
    case MAGNET: {
      const who = pieceAt(state, to);
      if (!who) return;
      const beside = next(piece.at, Math.sign(xOf(to) - xOf(piece.at)), Math.sign(yOf(to) - yOf(piece.at)));
      put(state, who, beside);
      if (who.owner === owner) who.done = true;
      else {
        who.held = true;
        showTo(state, who.owner, piece);
      }
      tell(state, 'pull', beside, { from: to, id: who.id, kind: who.kind, owner: who.owner });
      if (!treadOn(state, who)) raiseFlag(state, who);
      return;
    }
    case CONJURER: {
      const other = pieceAt(state, to);
      if (!other) return;
      const here = piece.at;
      state.board[here] = 0;
      state.board[to] = 0;
      put(state, other, here);
      put(state, piece, to);
      other.done = true;
      tell(state, 'swap', to, { from: here, id: piece.id, kind: piece.kind, owner });
      raiseFlag(state, piece);
      raiseFlag(state, other);
      return;
    }
    case DRUMMER: {
      const direction = (NEAR[piece.at] as readonly number[]).indexOf(to);
      const [dx, dy] = [DX[direction] as number, DY[direction] as number];
      tell(state, 'march', piece.at, { owner });
      // Those in front go first, so nobody stands in the way of the next one.
      const soldiers = marchers(state, piece).sort((a, b) => (xOf(b.at) - xOf(a.at)) * dx + (yOf(b.at) - yOf(a.at)) * dy);
      for (const soldier of soldiers) {
        const end = marchEnd(state, soldier, direction);
        soldier.done = true;
        if (end === soldier.at) continue;
        const path = distance(soldier.at, end) === 2 ? [next(soldier.at, dx, dy), end] : [end];
        goAlong(state, soldier, path, false, false);
      }
      return;
    }
    case BEAVER:
      if (state.terrain[to] === BUSH) {
        state.terrain[to] = LAND;
        tell(state, 'gnaw', to);
      } else {
        state.terrain[to] = DAM;
        tell(state, 'build', to);
      }
      return;
    case CATAPULT: {
      const load = pieceAt(state, n);
      if (!load) return;
      load.done = true;
      tell(state, 'throw', to, { from: n, id: load.id, kind: load.kind, owner });
      goAlong(state, load, [to], false, true);
      return;
    }
    case MINER:
      state.mines.push({ at: to, owner });
      tell(state, 'mine', to, { owner });
      return;
    case LAMPLIGHTER:
      state.lamps.push({ at: to, owner });
      tell(state, 'lamp', to, { owner, n: 1 });
      return;
    case FIRESHIP:
      blowUp(state, piece);
      return;
  }
}

/**
 * Changes the state as the order says. It is not asked here whether the order is allowed. `view` is
 * the battle as the side sees it before the order: the way is chosen by it, and what stands on that way
 * in truth is found out by going.
 */
export function carryOut(state: State, one: Order, view: State = state): void {
  const { side } = state;
  switch (one.do) {
    case 'go':
    case 'use': {
      const piece = pieceAt(state, one.from);
      if (!piece) return;
      piece.done = true;
      if (one.do === 'go') goTo(state, piece, one.to, view);
      else useAbility(state, piece, one);
      return;
    }
    case 'land': {
      const passenger = state.pieces[one.n];
      if (!passenger) return;
      passenger.done = true;
      tell(state, 'land', one.to, { from: one.from, id: passenger.id, kind: passenger.kind, owner: side });
      put(state, passenger, one.to);
      if (!treadOn(state, passenger)) raiseFlag(state, passenger);
      return;
    }
    case 'hire': {
      state.coins[side] -= hirePrice(one.n);
      addPiece(state, side, one.n, one.to).done = true;
      tell(state, 'hire', one.to, { kind: one.n, owner: side });
      return;
    }
    case 'pay':
      state.coins[side] -= ransomOf(state, side);
      sendAway(state, side);
      tell(state, 'paid', 0, { owner: side });
      return;
    case 'set':
      state.coins[side] -= bribeOf(state, side);
      turnAround(state, side);
      tell(state, 'paid', 0, { owner: side, n: 1 });
      return;
    case 'end':
      return;
  }
}

// --- Turns ----------------------------------------------------------------------------------------

/** Nobody left who can take, and no coins for a soldier. */
const isBare = (state: State, side: Side): boolean =>
  state.coins[side] < hirePrice(2) && !state.pieces.some((piece) => piece?.owner === side && isFighter(piece.kind));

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
    if (piece.owner === side && piece.frozen > 0) piece.frozen--;
    piece.done = false;
    piece.held = false;
  }
  state.open[side] = [];
  if (side === 1) {
    actBeast(state);
    actPirates(state);
    if (state.round >= LAST_ROUND) return over(state, 'count', countWinner(state));
    state.round++;
    if (state.round === DAWN) tell(state, 'dawn', 0);
  }
  state.side = rival;
  state.left = ORDERS;
  startTurn(state);
}

/** Rounds without a frigate after which a new one comes to the dock. */
const NEW_SHIP = 6;

function startTurn(state: State): void {
  const { side } = state;
  for (const shell of state.shells) if (shell.owner === side) shell.left--;
  const down = state.shells.filter(({ left }) => left <= 0);
  state.shells = state.shells.filter(({ left }) => left > 0);
  for (const { at, owner } of down) fall(state, at, owner);

  for (const ice of state.ice) if (ice.owner === side) ice.left--;
  for (const { at, under } of state.ice.filter(({ left }) => left <= 0)) {
    state.terrain[at] = under;
    tell(state, 'melt', at);
    const who = pieceAt(state, at);
    if (who && !canStand(kindOf(who.kind).home, under)) takeOff(state, who, who.owner === side ? undefined : side, 'sink');
  }
  state.ice = state.ice.filter(({ left }) => left > 0);

  for (const piece of state.pieces) if (piece?.owner === side && piece.rest > 0) piece.rest--;
  for (const mill of state.mills) {
    if (mill.owner !== side || mill.left === 0) continue;
    mill.left--;
    state.coins[side]++;
  }
  if (state.trade) {
    state.shipless[side] = hasShip(state, side) ? 0 : state.shipless[side] + 1;
    const [water] = state.shipless[side] >= NEW_SHIP ? dockWater(state, side) : [];
    if (water !== undefined) {
      addPiece(state, side, FRIGATE, water);
      state.shipless[side] = 0;
      tell(state, 'hire', water, { kind: FRIGATE, owner: side });
    }
  }
  look(state);
  const foes = kingFoes(state, side);
  for (const foe of foes) showTo(state, side, foe);
  if (isInCheck(state, side) && !hasEscape(state)) over(state, 'mate', rivalOf(side));
}

/** Is there an order that saves the king? By what the side sees, but tried on the real board. */
function hasEscape(state: State): boolean {
  const view = viewFor(state, state.side);
  return view.pieces.some((piece) => {
    if (!piece || piece.owner !== state.side || piece.ship !== 0) return false;
    return [...ordersOf(view, piece), ...landingsOf(view, piece)].some((one) => isSafe(view, one) && isSafe(state, one, view));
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
 * out: the hidden piece is shown, `happened` says "refused", and another order can be given. Throws
 * when the order could never be given.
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
    tell(back, 'refused', one.to, { from: one.from });
    return back;
  }
  look(state);
  state.left--;
  const rival = rivalOf(side);
  const foes = kingFoes(state, rival);
  // Whoever attacks the king has to wait for the answer.
  if (foes.length > 0 || isInCheck(state, rival)) state.left = 0;
  if (state.left === 0) finishTurn(state);
  return state;
}

/** Whoever gives up loses. */
export const giveUp = (state: State, side: Side): State => ({
  ...state,
  happened: [],
  end: { kind: 'resign', winner: rivalOf(side), round: state.round },
});

/** Pieces of the pirates that take part in the blows above. */
export const isPirate = ({ kind }: Pick<Piece, 'kind'>): boolean => kind === PIRATE || kind === PIRATE_SHIP;
export { attacks };
