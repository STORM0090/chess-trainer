// The bot of the big map. It gets the view of its own side (fog.ts) and nothing else: what stands in
// the fog is not in there, so it cannot peep. It weighs every order by what it brings: pieces won and
// lost, ground towards the castle of the enemy, land seen for the first time.

import {
  BEYOND,
  BRIDGE,
  BUSH,
  CELLS,
  HEIGHT,
  ISLAND,
  MOUNTAIN,
  NEAR,
  ROCK,
  UNKNOWN,
  WIDTH,
  distance,
  kingCell,
  topOf,
  xOf,
  yOf,
} from './map.ts';
import { BASTION, FRIGATE, FROST, KING, KRAKEN, PAWN, QUEEN, SIREN, THUNDERER, isFighter, kindOf, priceOf } from './kinds.ts';
import { believed, viewFor } from './fog.ts';
import { attacks, isBarrier, isInCheck, isShielded, kingFoes, marchFrom, wayTo } from './moves.ts';
import { END, carryOut, chestFor, isSafe, landingsOf, legalOrders, ordersOf, play, type Order } from './play.ts';
import {
  SIEGE,
  atCastle,
  clone,
  inCastle,
  isWater,
  passengersOf,
  pieceAt,
  rivalOf,
  roomOn,
  type Piece,
  type Side,
  type State,
} from './state.ts';

/** 1 is the ship's boy, 2 the boatswain, 3 the captain. */
export const SKILLS = [1, 2, 3] as const;
export type Skill = (typeof SKILLS)[number];

/** How a bot errs. Every level of the campaign has one of its own. */
export interface Temper {
  /** One order in so many is given without a look at what the enemy can take. */
  slips: number;
  /** How much a threatened piece worries it otherwise. */
  care: number;
  /** One order in so many is just any order: only the easier bots of the campaign have such whims. */
  whims?: number;
  /** It takes no notice of what the kraken announces: only for measuring what the marks are worth. */
  blind?: boolean;
}
/** The captain does not err. */
const TEMPERS: Record<Skill, Temper> = { 1: { slips: 0.8, care: 0.5 }, 2: { slips: 0.5, care: 0.85 }, 3: { slips: 0, care: 1 } };
export const temperOf = (who: Skill | Temper): Temper => (typeof who === 'number' ? TEMPERS[who] : who);

/** Everything is counted in hundredths of a pawn. */
const POINT = 100;
/** For one step nearer to the goal, of an officer and of a pawn. */
const STEP = 10;
const MARCH = 12;
/** Pieces on each side at the start. */
const ARMY = 17;
/** For one cell nobody of this side has seen before. */
const NEWS = 1.2;
/** How often an enemy stands on a cell in the fog: a long way may end at the first look at one. */
const CROWD = 0.04;

// --- The lie of the land ---------------------------------------------------------------------------

const FAR = 9999;
type Field = Float32Array;

/** Steps from every cell to the nearest goal; `cost` is what one step onto a cell takes, 0 for never. */
function field(goals: readonly number[], cost: (cell: number) => number): Field {
  const steps = new Float32Array(CELLS).fill(FAR);
  const buckets: number[][] = [[]];
  for (const goal of goals) {
    steps[goal] = 0;
    (buckets[0] as number[]).push(goal);
  }
  for (let now = 0; now < buckets.length; now++) {
    for (const cell of buckets[now] ?? []) {
      if (steps[cell] !== now / 2) continue;
      for (const to of NEAR[cell] as readonly number[]) {
        if (to < 0) continue;
        const price = cost(to);
        if (price === 0) continue;
        const then = now + Math.round(price * 2);
        if (then / 2 >= (steps[to] as number)) continue;
        steps[to] = then / 2;
        (buckets[then] ??= []).push(to);
      }
    }
  }
  return steps;
}

/** Steps a pawn of this side needs to the walls of the castle of the enemy, found from there backwards. */
function marchField(view: State, terrain: Uint8Array, side: Side): Field {
  const steps = new Float32Array(CELLS).fill(FAR);
  const into: number[][] = Array.from({ length: CELLS }, () => []);
  const queue: number[] = [];
  for (let cell = 0; cell < CELLS; cell++) {
    if (isBarrier(terrain, cell)) continue;
    for (const to of marchFrom(terrain, cell, side)) (into[to] as number[]).push(cell);
    if (!atCastle(view, rivalOf(side), cell)) continue;
    steps[cell] = 0;
    queue.push(cell);
  }
  for (const cell of queue) {
    for (const from of into[cell] as number[]) {
      if (steps[from] !== FAR) continue;
      steps[from] = (steps[cell] as number) + 1;
      queue.push(from);
    }
  }
  return steps;
}

const isWet = (terrain: number): boolean => isWater(terrain) || terrain === UNKNOWN;

/** What is worth going to for a piece. */
type Role = 'storm' | 'guard' | 'march' | 'sail' | 'carry';

export interface Plan {
  roles: Map<number, Role>;
  /** Steps to the castle of the enemy by three ways: left, middle, right. */
  lanes: Field[];
  home: Field;
  /** The way of the pawns of this side, and of those of the enemy. */
  march: Field;
  threat: Field;
  /** Over water to where the castle of the enemy can be reached from behind. */
  landing: Field;
  chest: Field;
  back: Field;
  /** The ship that takes a crew on board now, and where: over land to that shore, and over water. */
  trip: { ship: number; walk: Field; sail: Field } | undefined;
  /** Ships with somebody on board. */
  loaded: Set<number>;
}

/** Where they cross the middle of the map, as parts of its width. */
const LANES = [0.22, 0.5, 0.78];

/** Looks over the whole map once a turn. */
export function makePlan(view: State, side: Side): Plan {
  const terrain = believed(view);
  const goal = kingCell(view.map, rivalOf(side));
  const homeCell = kingCell(view.map, side);
  const walkable = (cell: number): number => {
    const ground = terrain[cell] as number;
    if (ground === MOUNTAIN || ground === ISLAND || ground === ROCK || ground === BEYOND || isWater(ground)) return 0;
    return ground === BUSH || ground === UNKNOWN ? 1.5 : 1;
  };
  const { width, height } = view.map;
  const middle = topOf(view.map) + (height - 1) / 2;
  const lanes = LANES.map((part) => width * part).map((lane) =>
    field([goal], (cell) => {
      const price = walkable(cell);
      return price === 0 ? 0 : price + (Math.abs(yOf(cell) - middle) < height / 5 && Math.abs(xOf(cell) - lane) > 3 ? 1 : 0);
    }),
  );
  const wet = (cell: number): number => {
    const ground = terrain[cell] as number;
    return isWet(ground) || ground === BRIDGE ? 1 : 0;
  };
  const shores: number[] = [];
  const chests: number[] = [];
  for (let cell = 0; cell < CELLS; cell++) {
    const ground = terrain[cell] as number;
    if (isWet(ground) && distance(cell, goal) >= 3 && distance(cell, goal) <= 5) {
      const climbs = (NEAR[cell] as readonly number[]).some(
        (to) => to >= 0 && distance(to, goal) <= 3 && (terrain[to] === UNKNOWN || walkable(to) > 0),
      );
      if (climbs) shores.push(cell);
    }
    if (ground === ISLAND) chests.push(...(NEAR[cell] as readonly number[]).filter((to) => to >= 0 && isWet(terrain[to] as number)));
  }

  const own = view.pieces.filter((piece): piece is Piece => piece !== undefined && piece.owner === side && piece.kind !== KING && piece.kind !== KRAKEN);
  const roles = new Map<number, Role>();
  const near = view.memory[side].filter(({ at, kind }) => distance(at, homeCell) <= 7 && kindOf(kind).home !== 'water').length;
  // At most half of the officers stay: a battle in which everybody guards never ends.
  const officers = own.filter(({ kind, ship }) => kind !== PAWN && kind !== FRIGATE && ship === 0).length;
  const guards = Math.min(5, 1 + near, Math.ceil(officers / 2));
  // A shield stands well before a castle, a queen is wanted elsewhere; among equals the one that is there already.
  const stays = (piece: Piece): number => distance(piece.at, homeCell) * 2 - (piece.kind === BASTION ? 4 : 0) + priceOf(piece.kind) * 0.5;
  for (const { id, kind } of own) roles.set(id, kind === PAWN ? 'march' : kind === FRIGATE ? 'carry' : 'storm');
  own
    .filter((piece) => piece.ship === 0 && roles.get(piece.id) === 'storm')
    .sort((a, b) => stays(a) - stays(b) || a.id - b.id)
    .slice(0, guards)
    .forEach(({ id }) => roles.set(id, 'guard'));
  const trip = planTrip(view, side, roles, own, walkable, wet);
  return {
    roles,
    lanes,
    home: field([homeCell], walkable),
    march: marchField(view, terrain, side),
    threat: marchField(view, terrain, rivalOf(side)),
    landing: field(shores, wet),
    chest: field(chests, wet),
    back: field(view.map.docks[side].flatMap((dock) => (NEAR[dock] as readonly number[]).filter((cell) => cell >= 0 && isWater(terrain[cell] as number))), wet),
    trip,
    loaded: new Set(own.map(({ ship }) => ship)),
  };
}

/** Orders for a way of so many steps. */
const ordersFor = (steps: number, atOnce: number): number => Math.ceil(steps / atOnce);

/**
 * One ship at a time gathers a crew: the one that needs the fewest orders until everybody is on board.
 * Those who sail get their role here.
 */
function planTrip(
  view: State,
  side: Side,
  roles: Map<number, Role>,
  own: readonly Piece[],
  walkable: (cell: number) => number,
  wet: (cell: number) => number,
): Plan['trip'] {
  const homeCell = kingCell(view.map, side);
  const isNear = (cell: number) => Math.abs(yOf(cell) - yOf(homeCell)) <= 6;
  const ships = own.filter((ship) => ship.kind === FRIGATE && ship.frozen === 0 && roomOn(view, ship) > 0 && isNear(ship.at));
  if (ships.length === 0) return undefined;
  const sailors = own
    .filter(({ id, kind, ship, frozen, at }) => roles.get(id) === 'storm' && isNear(at) && isFighter(kind) && kind !== QUEEN && ship === 0 && frozen === 0)
    .sort((a, b) => distance(a.at, homeCell) - distance(b.at, homeCell) || a.id - b.id)
    .slice(0, 8)
    .map((piece) => ({ piece, steps: field([piece.at], walkable) }));
  let best: { orders: number; ship: Piece; at: number; crew: Piece[] } | undefined;
  for (const ship of ships) {
    const load = passengersOf(view, ship).length;
    const sea = field([ship.at], wet);
    for (let at = 0; at < CELLS; at++) {
      if ((sea[at] as number) >= 25 || !isNear(at) || !isWater(view.terrain[at] as number)) continue;
      const around = (NEAR[at] as readonly number[]).filter((cell) => cell >= 0);
      const near = sailors
        .map(({ piece, steps }) => ({ piece, orders: ordersFor(Math.min(...around.map((cell) => steps[cell] as number)), 2) + 1 }))
        .filter(({ orders }) => orders <= 5)
        .sort((a, b) => a.orders - b.orders || a.piece.id - b.piece.id)
        .slice(0, roomOn(view, ship));
      if (near.length === 0) continue;
      // A ship with somebody on board does not wait long for the second one.
      if (load > 0 && (near[0] as { orders: number }).orders > 2) continue;
      const orders = ordersFor(sea[at] as number, 6) + near.reduce((sum, one) => sum + one.orders, 0) + 4 * (roomOn(view, ship) - near.length);
      if (!best || orders < best.orders) best = { orders, ship, at, crew: near.map(({ piece }) => piece) };
    }
  }
  if (!best) return undefined;
  for (const { id } of best.crew) roles.set(id, 'sail');
  const { at, crew } = best;
  const shore = (NEAR[at] as readonly number[]).filter((cell) => cell >= 0 && (walkable(cell) > 0 || crew.some((piece) => piece.at === cell)));
  return { ship: best.ship.id, walk: field(shore, walkable), sail: field([at], wet) };
}

// --- Weighing --------------------------------------------------------------------------------------

/** What it is worth to be on board of a ship that is still far away. */
const ABOARD = 60;

/** How good it is for a pawn to be so many steps from the walls: every step counts, the last ones most. */
const marched = (steps: number): number => MARCH * (16 - Math.min(20, steps)) + 160 / (1 + steps);

/** How good a cell is for this piece: 0 at home, more towards its goal. */
function placeValue(view: State, plan: Plan, piece: Piece, side: Side): number {
  const homeCell = kingCell(view.map, side);
  // By the place in the army, so both sides go the same ways.
  const lane = plan.lanes[(piece.id - 1) % ARMY % 3] as Field;
  const start = Math.min(40, lane[homeCell] as number);
  const at = piece.at;
  if (piece.ship !== 0) {
    // On board: the way that is left over water, and a little for the landing itself.
    const there = STEP * (start - 5);
    return there + ((ABOARD - there) * Math.min(30, plan.landing[at] as number)) / 30;
  }
  switch (plan.roles.get(piece.id) ?? 'storm') {
    case 'guard': {
      const far = plan.home[at] as number;
      return far > 3 ? -8 * Math.min(20, far - 3) : 0;
    }
    case 'march':
      return marched(plan.march[at] as number);
    case 'sail':
      return plan.trip ? 25 - 12 * Math.min(14, plan.trip.walk[at] as number) : STEP * (start - Math.min(40, lane[at] as number));
    case 'carry': {
      if (plan.trip?.ship === piece.id) return -8 * Math.min(25, plan.trip.sail[at] as number);
      // A ship that had somebody on board when the turn began: to a chest that is near, and to the far shore.
      const wanted = 2 + 1.5 * priceOf(chestFor(view, side));
      if (plan.loaded.has(piece.id)) return -wanted * Math.min(8, plan.chest[at] as number) - 4 * Math.min(45, plan.landing[at] as number);
      return -3 * Math.min(40, plan.back[at] as number);
    }
    default: {
      const ground = view.terrain[at];
      if (ground === ISLAND || ground === ROCK) return STEP * (start - 6) - 3.5 * Math.min(45, plan.landing[at] as number);
      return STEP * (start - Math.min(40, lane[at] as number));
    }
  }
}

const worth = (view: State, piece: Piece): number =>
  POINT * priceOf(piece.kind) + (kindOf(piece.kind).room > 0 ? passengersOf(view, piece).reduce((sum, { kind }) => sum + POINT * priceOf(kind), 0) : 0);

/** What the bot remembers of enemies who are out of sight, as pieces that are not on the board. */
function shadows(view: State, side: Side): Piece[] {
  return view.memory[side]
    .filter(({ id, round }) => !view.pieces[id] && view.round - round <= 2)
    .map(({ id, kind, at }) => ({ id, kind, at, owner: rivalOf(side), ship: 0, frozen: 0, rest: 0, done: false, held: false }));
}

interface Mind {
  side: Side;
  plan: Plan;
  ghosts: Piece[];
  care: number;
  /** The nearer the last rounds, the less it spares its pieces. */
  haste: number;
  blind: boolean;
}

/** A shield of the enemy that is up, an own one (small, or the bastion would never move), and every turn an ability still rests. */
const WHOLE = 40;
const COVERED = 12;
const TIRED = 4;

/** How good the battle is for this side. */
function weigh(view: State, mind: Mind): number {
  const { side, plan, ghosts } = mind;
  const rival = rivalOf(side);
  let score = 0;
  const enemies: Piece[] = [];
  const own: Piece[] = [];
  for (const piece of view.pieces) {
    if (!piece || piece.kind === KRAKEN) continue;
    if (piece.owner === side) own.push(piece);
    else {
      enemies.push(piece);
      score -= (piece.owner === 2 ? 0.4 : 1) * POINT * priceOf(piece.kind);
      if (piece.kind === PAWN) score -= 160 / (1 + (plan.threat[piece.at] as number));
      if (piece.owner === rival && isShielded(view, piece)) score -= WHOLE;
    }
  }
  const hunters = [...enemies, ...ghosts];
  const losses: number[] = [];
  let inside = 0;
  for (const piece of own) {
    if (piece.kind === KING) continue;
    score += POINT * priceOf(piece.kind) + placeValue(view, plan, piece, side) - TIRED * piece.rest;
    if (piece.ship !== 0) continue;
    const shielded = isShielded(view, piece);
    if (shielded) score += COVERED;
    let least = Infinity;
    let doubt = 1;
    for (const hunter of hunters) {
      if (hunter.kind === KING ? !inCastle(view, rival, piece.at) || distance(hunter.at, piece.at) !== 1 : !attacks(view, hunter, piece.at)) continue;
      const price = hunter.kind === KING ? 20 : priceOf(hunter.kind);
      if (price < least) least = price;
      if (ghosts.includes(hunter)) doubt = Math.min(doubt, 0.5);
    }
    let danger = 0;
    if (least < Infinity && piece.frozen === 0) {
      const value = worth(view, piece);
      const covered = own.some((friend) => friend !== piece && attacks(view, friend, piece.at));
      danger = covered ? Math.max(value - POINT * least, 0) * 0.9 + 8 : value * 0.9;
      if (shielded) danger *= 0.3;
      danger *= doubt;
      losses.push(danger);
    }
    if (inCastle(view, rival, piece.at)) inside = Math.max(inside, danger > 0 ? 0.35 : 1);
  }
  // Everybody sees where a shell comes down; the next turn of the one who shot it is right after this one.
  for (const { at, owner } of view.shells) {
    const piece = pieceAt(view, at);
    if (piece?.owner !== side || piece.kind === KING || piece.frozen > 0 || isShielded(view, piece)) continue;
    score -= (owner === side ? 0.6 : 0.95) * worth(view, piece) * mind.care;
  }
  // Whoever stays in the arms of the kraken goes down with it. For the one it hunts it is worth more to strike its head.
  const { beast } = view;
  if (beast && !mind.blind) {
    for (const piece of own) if (beast.marks.includes(piece.at) && piece.ship === 0 && piece.kind !== KING && piece.frozen === 0) score -= 0.9 * worth(view, piece);
    score += (side === 0 ? 1 : -1) * 150 * beast.hits;
  }
  // The enemy has three orders, so no more than three pieces go at once.
  losses.sort((a, b) => b - a);
  for (const loss of losses.slice(0, 3)) score -= loss * mind.care * mind.haste;

  const step = [140, 500, 5000][Math.min(SIEGE - 1, view.siege[side])] as number;
  score += inside * step;
  const homeCell = kingCell(view.map, side);
  for (const enemy of enemies) {
    if (enemy.owner === 2 || kindOf(enemy.kind).home === 'water') continue;
    if (inCastle(view, side, enemy.at) && enemy.frozen === 0) score -= [260, 700, 5000][Math.min(SIEGE - 1, view.siege[rival])] as number;
    else if (distance(enemy.at, homeCell) <= 4) score -= 35;
  }
  // What this side can take next, if it still has an order for it.
  if (view.left > 1) {
    let best = 0;
    for (const enemy of enemies) {
      if (enemy.held || enemy.frozen > 0) continue;
      if (own.some((piece) => !piece.done && piece.ship === 0 && piece.frozen === 0 && attacks(view, piece, enemy.at))) best = Math.max(best, priceOf(enemy.kind));
    }
    score += 0.3 * POINT * best;
  }
  return score;
}

/** Cells around a new place that this side has never seen. */
function news(view: State, side: Side, at: number, sight: number): number {
  const known = view.known[side];
  let count = 0;
  const x = xOf(at);
  const y = yOf(at);
  for (let row = Math.max(0, y - sight); row <= Math.min(HEIGHT - 1, y + sight); row++) {
    for (let column = Math.max(0, x - sight); column <= Math.min(WIDTH - 1, x + sight); column++) {
      if (known[row * WIDTH + column] === UNKNOWN) count++;
    }
  }
  return count;
}

/**
 * What a long way into the fog is worth: at every cell where it opens a new view it may be cut short. `stops`
 * says what it is worth to stand on the cells between; where it says nothing nobody can be stopped.
 */
function chanced(view: State, side: Side, path: readonly number[], sight: number, stops: ReadonlyMap<number, number>, whole: number): number {
  const seen = view.seen[side].slice();
  const chances = path.slice(0, -1).map((cell) => {
    let fresh = 0;
    for (let row = Math.max(0, yOf(cell) - sight); row <= Math.min(HEIGHT - 1, yOf(cell) + sight); row++) {
      for (let column = Math.max(0, xOf(cell) - sight); column <= Math.min(WIDTH - 1, xOf(cell) + sight); column++) {
        const other = row * WIDTH + column;
        if (seen[other] || view.terrain[other] === BEYOND) continue;
        seen[other] = 1;
        fresh++;
      }
    }
    return 1 - (1 - CROWD) ** fresh;
  });
  return chances.reduceRight((value, chance, i) => {
    const stop = stops.get(path[i] as number);
    return stop === undefined ? value : chance * stop + (1 - chance) * value;
  }, whole);
}

/** Has somebody of the other side a way out of its cell, as far as this side can see? */
const canLeave = (view: State, victim: Piece): boolean => {
  const there = { ...view, side: victim.owner as Side };
  return ordersOf(there, { ...victim, done: false, held: false }).some(({ do: what, to }) => what === 'go' && to !== victim.at);
};

/** What the weighing does not see in an ability: a shell on its way, an enemy that misses a turn. */
function bonus(view: State, one: Order, side: Side): number {
  if (one.do !== 'use') return 0;
  const victim = pieceAt(view, one.to);
  if (!victim) return -60;
  switch (one.n) {
    case THUNDERER:
      return victim.owner === rivalOf(side) ? (canLeave(view, victim) ? 0.12 : 0.7) * worth(view, victim) + 10 : -60;
    case FROST:
      return 0.12 * worth(view, victim) + (inCastle(view, side, one.to) ? 150 : 0) - 10;
    case SIREN:
      return 0.06 * worth(view, victim);
    default:
      return 0;
  }
}

/** Shots are many: only those at somebody are looked at. */
const isWorthALook = (view: State, one: Order): boolean => {
  if (one.do !== 'use' || one.n !== THUNDERER) return true;
  const victim = pieceAt(view, one.to);
  return victim?.owner === rivalOf(view.side) && victim.kind !== KING && victim.frozen === 0;
};

const isSame = (a: Order, b: Order): boolean => a.do === b.do && a.from === b.from && a.to === b.to && a.n === b.n;

/** Nothing saves the king of the other side, as far as this one can see. */
function isMate(after: State, rival: Side): boolean {
  const there = { ...after, side: rival };
  for (const piece of after.pieces) {
    if (!piece || piece.owner !== rival || piece.ship !== 0) continue;
    const fresh = { ...piece, done: false, held: false };
    if (ordersOf(there, fresh).some((one) => isSafe(there, one))) return false;
  }
  return true;
}

/** One order for the side whose view this is. `refused` are those that turned out to be impossible. */
export function chooseOrder(view: State, who: Skill | Temper, random: () => number, plan: Plan, refused: readonly Order[] = []): Order {
  const { side } = view;
  const { slips, care, whims = 0, blind = false } = temperOf(who);
  if (whims > 0 && random() < whims) {
    const all = legalOrders(view).filter((one) => !refused.some((other) => isSame(other, one)));
    return all[Math.floor(random() * all.length)] ?? END;
  }
  const careless = random() < slips;
  const mind: Mind = {
    side,
    plan,
    ghosts: careless ? [] : shadows(view, side),
    care: careless ? 0 : care,
    haste: Math.max(0.45, 1 - Math.max(0, view.round - 22) * 0.02),
    blind,
  };
  const checked = isInCheck(view, side);
  let best: Order | undefined = checked ? undefined : END;
  // An order is better than none, unless it does harm.
  let record = checked ? -Infinity : weigh(view, mind) - 4;
  /** What it is worth to stand on a cell, for the piece whose orders are looked at: a longer way may end there. */
  const stops = new Map<number, number>();
  const consider = (one: Order): void => {
    if (refused.some((other) => isSame(other, one))) return;
    const after = clone(view);
    carryOut(after, one);
    after.left = view.left - 1;
    if (isInCheck(after, side)) return;
    let score = weigh(after, mind);
    if (one.do === 'go') {
      const piece = pieceAt(view, one.from) as Piece;
      const path = wayTo(view, piece, one.to) ?? [];
      // Near cells come before the far ones, so what lies between is known already.
      if (view.board[one.to] === 0) stops.set(one.to, score);
      if (path.length > 1) score = chanced(view, side, path, kindOf(piece.kind).sight, stops, score);
    }
    score += bonus(view, one, side) + 3 * random();
    if (one.do === 'go' || one.do === 'land') {
      const mover = after.pieces[one.do === 'land' ? one.n : (view.board[one.from] as number)];
      if (mover && mover.ship === 0 && view.round < view.rules.dawn) score += NEWS * news(view, side, mover.at, kindOf(mover.kind).sight);
    }
    const rival = rivalOf(side);
    if (kingFoes(after, rival).length > 0) score += isMate(after, rival) ? 1e6 : 25;
    if (score > record) {
      record = score;
      best = one;
    }
  };
  for (const piece of view.pieces) {
    if (!piece || piece.owner !== side || piece.ship !== 0) continue;
    stops.clear();
    for (const one of ordersOf(view, piece)) if (isWorthALook(view, one)) consider(one);
    for (const one of landingsOf(view, piece)) consider(one);
  }
  return best ?? END;
}

/** Safety for the loop below: no turn has more tries than this. */
const MOST_TRIES = 60;

/** The whole turn of a side: at every order it looks again at what it sees now. */
export function playTurn(state: State, who: Skill | Temper, random: () => number): { state: State; orders: Order[] } {
  const { side } = state;
  const orders: Order[] = [];
  let refused: Order[] = [];
  let now = state;
  let plan: Plan | undefined;
  for (let tries = 0; !now.end && now.side === side && tries < MOST_TRIES; tries++) {
    const view = viewFor(now, side);
    plan ??= makePlan(view, side);
    const one = chooseOrder(view, who, random, plan, refused);
    const after = play(now, one);
    orders.push(one);
    const no = after.happened.find(({ what }) => what === 'refused');
    // An order that was cut short is not impossible: whoever stopped it is seen now, and all is weighed again.
    refused = !no ? [] : no.n === undefined ? [...refused, one] : refused;
    now = after;
  }
  return { state: now, orders };
}
