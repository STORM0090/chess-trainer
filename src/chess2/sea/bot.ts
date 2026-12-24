// The bot of the big map. It gets the view of its own side (fog.ts) and nothing else: what stands in
// the fog is not in there, so it cannot peep. It weighs every order by what it brings: pieces won and
// lost, ground towards the castle of the enemy, land seen for the first time.

import {
  BRIDGE,
  BUSH,
  CELLS,
  HEIGHT,
  ICE_WALL,
  ISLAND,
  MOUNTAIN,
  NEAR,
  ROCK,
  SHALLOW,
  UNKNOWN,
  WIDTH,
  distance,
  kingCell,
  xOf,
  yOf,
} from './map.ts';
import {
  BEAVER,
  BLIZZARD,
  DIVER,
  FIRESHIP,
  FRIGATE,
  HEDGEHOG,
  KING,
  KRAKEN,
  LAMPLIGHTER,
  LAMP_SIGHT,
  MINER,
  MORTAR,
  SCOUT,
  SHIELD,
  SOLDIER,
  TURTLE,
  isFighter,
  kindOf,
  priceOf,
} from './kinds.ts';
import { believed, viewFor } from './fog.ts';
import { attacks, flightOf, isInCheck, kingFoes } from './moves.ts';
import { END, campOrders, carryOut, isSafe, landingsOf, ordersOf, play, type Order } from './play.ts';
import {
  DAWN,
  SIEGE,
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

/** One order in so many is given without a look at what the enemy can take. The captain makes none. */
const SLIPS: Record<Skill, number> = { 1: 0.8, 2: 0.5, 3: 0 };
/** How much a threatened piece worries the bot. */
const CARE: Record<Skill, number> = { 1: 0.5, 2: 0.85, 3: 1 };

/** Everything is counted in hundredths of a point of price. */
const POINT = 100;
const COIN = 30;
/** For one step nearer to the goal. */
const STEP = 10;
/** An enemy scout costs little, but it shows the pieces around it to the guns of its side. */
const SPY = 150;
/** For one cell nobody of this side has seen before. */
const NEWS = 1.2;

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

const isWet = (terrain: number): boolean => isWater(terrain) || terrain === UNKNOWN;

/** What is worth going to for a piece. */
type Role = 'storm' | 'guard' | 'scout' | 'sail' | 'carry' | 'hunt';

export interface Plan {
  roles: Map<number, Role>;
  /** Steps to the castle of the enemy by three ways: left, middle, right. */
  lanes: Field[];
  home: Field;
  frontier: Field;
  /** Over water to where the castle of the enemy can be reached from behind. */
  landing: Field;
  /** Over water and land alike. */
  swim: Field;
  chest: Field;
  prey: Field;
  back: Field;
  /** The ship that takes a crew on board now, and where: over land to that shore, and over water. */
  trip: { ship: number; walk: Field; sail: Field } | undefined;
  mills: Map<number, number>;
  /** Ships with somebody on board. */
  loaded: Set<number>;
}

const LANES = [WIDTH * 0.22, WIDTH * 0.5, WIDTH * 0.78];

/** Looks over the whole map once a turn. */
export function makePlan(view: State, side: Side): Plan {
  const terrain = believed(view);
  const goal = kingCell(view.map, rivalOf(side));
  const homeCell = kingCell(view.map, side);
  const walkable = (cell: number): number => {
    const ground = terrain[cell] as number;
    if (ground === MOUNTAIN || ground === ICE_WALL || ground === ISLAND || ground === ROCK || isWater(ground)) return 0;
    return ground === BUSH || ground === UNKNOWN ? 1.5 : 1;
  };
  const middle = (HEIGHT - 1) / 2;
  const lanes = LANES.map((lane) =>
    field([goal], (cell) => {
      const price = walkable(cell);
      return price === 0 ? 0 : price + (Math.abs(yOf(cell) - middle) < 5 && Math.abs(xOf(cell) - lane) > 3 ? 1 : 0);
    }),
  );
  const wet = (cell: number): number => {
    const ground = terrain[cell] as number;
    return isWet(ground) || ground === BRIDGE ? 1 : 0;
  };
  const shores: number[] = [];
  const chests: number[] = [];
  const edge: number[] = [];
  for (let cell = 0; cell < CELLS; cell++) {
    const ground = terrain[cell] as number;
    if (isWet(ground) && distance(cell, goal) >= 3 && distance(cell, goal) <= 5) {
      const climbs = (NEAR[cell] as readonly number[]).some(
        (to) => to >= 0 && distance(to, goal) <= 3 && (terrain[to] === UNKNOWN || walkable(to) > 0),
      );
      if (climbs) shores.push(cell);
    }
    if (ground === ISLAND) chests.push(...(NEAR[cell] as readonly number[]).filter((to) => to >= 0 && isWet(terrain[to] as number)));
    if (view.terrain[cell] === UNKNOWN && NEAR[cell]?.some((to) => to >= 0 && view.terrain[to] !== UNKNOWN)) edge.push(cell);
  }
  const enemies = view.pieces.filter((piece): piece is Piece => piece !== undefined && piece.owner === rivalOf(side));
  const swimmers = enemies.filter(({ kind }) => kindOf(kind).home !== 'land').map(({ at }) => at);
  const remembered = view.memory[side].filter(({ kind }) => kindOf(kind).home === 'water').map(({ at }) => at);

  const own = view.pieces.filter((piece): piece is Piece => piece !== undefined && piece.owner === side && piece.kind !== KING && piece.kind !== KRAKEN);
  const roles = new Map<number, Role>();
  const near = view.memory[side].filter(({ at, kind }) => distance(at, homeCell) <= 7 && kindOf(kind).home !== 'water').length;
  const guards = Math.min(6, 2 + near);
  // Slow and stubborn ones stay at home; among equals the one that is there already.
  const stays = (piece: Piece): number =>
    distance(piece.at, homeCell) * 2 - ([HEDGEHOG, SHIELD, SOLDIER, MINER, LAMPLIGHTER].includes(piece.kind) ? 5 : 0) + priceOf(piece.kind) * 0.5;
  own
    .filter((piece) => piece.ship === 0 && (isFighter(piece.kind) || piece.kind === LAMPLIGHTER) && piece.kind !== DIVER)
    .sort((a, b) => stays(a) - stays(b) || a.id - b.id)
    .slice(0, guards)
    .forEach(({ id }) => roles.set(id, 'guard'));
  for (const piece of own) {
    if (piece.kind === SCOUT) roles.set(piece.id, 'scout');
    else if (piece.kind === FRIGATE || piece.kind === TURTLE) roles.set(piece.id, 'carry');
    else if (piece.kind === DIVER || piece.kind === FIRESHIP) roles.set(piece.id, 'hunt');
    else if (!roles.has(piece.id)) roles.set(piece.id, 'storm');
  }
  const trip = planTrip(view, side, roles, own, walkable, wet);
  // The nearest one that is free takes a mill on its way.
  const mills = new Map<number, number>();
  for (const mill of view.mills) {
    if (mill.owner === side || mill.left === 0) continue;
    const taker = own
      .filter((piece) => ['storm', 'guard'].includes(roles.get(piece.id) as string) && kindOf(piece.kind).home === 'land' && !mills.has(piece.id))
      .sort((a, b) => distance(a.at, mill.at) - distance(b.at, mill.at) || a.id - b.id)[0];
    if (taker && distance(taker.at, mill.at) <= 7) mills.set(taker.id, mill.at);
  }
  const anywhere = (cell: number): number => {
    const ground = terrain[cell] as number;
    return ground === MOUNTAIN || ground === ICE_WALL || ground === ISLAND || ground === ROCK ? 0 : ground === BUSH ? 1.5 : 1;
  };
  return {
    roles,
    lanes,
    home: field([homeCell], walkable),
    frontier: field(edge.length > 0 ? edge : [goal], walkable),
    landing: field(shores, wet),
    swim: field([goal], anywhere),
    chest: field(chests, wet),
    prey: field(swimmers.length > 0 ? swimmers : remembered, anywhere),
    back: field(view.map.docks[side].flatMap((dock) => (NEAR[dock] as readonly number[]).filter((cell) => cell >= 0 && isWater(terrain[cell] as number))), wet),
    trip,
    mills,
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
    .filter(({ id, kind, ship, frozen, at }) => {
      const { heavy, home } = kindOf(kind);
      return roles.get(id) === 'storm' && isNear(at) && home === 'land' && !heavy && isFighter(kind) && kind !== MORTAR && ship === 0 && frozen === 0;
    })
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

/** How good a cell is for this piece: 0 at home, more towards its goal. */
function placeValue(view: State, plan: Plan, piece: Piece, side: Side): number {
  const homeCell = kingCell(view.map, side);
  const lane = plan.lanes[piece.id % 3] as Field;
  const start = Math.min(40, lane[homeCell] as number);
  const byLand = (cell: number) => start - Math.min(40, lane[cell] as number);
  const role = plan.roles.get(piece.id) ?? 'storm';
  const at = piece.at;
  if (piece.ship !== 0) {
    // On board: the way that is left over water, and a little for the landing itself.
    const ship = view.pieces[piece.ship];
    const over = ship?.kind === TURTLE ? plan.swim[at] : plan.landing[at];
    const there = STEP * (start - 5);
    return there + ((ABOARD - there) * Math.min(30, over as number)) / 30;
  }
  switch (role) {
    case 'guard': {
      const mill = plan.mills.get(piece.id);
      const far = plan.home[at] as number;
      return (mill !== undefined ? 60 - 8 * distance(at, mill) : 0) - (far > 3 ? 8 * Math.min(20, far - 3) : 0);
    }
    case 'scout': {
      if (view.round >= DAWN) return 0;
      const edge = plan.frontier[at] as number;
      // It looks from afar: closer than its eyes reach there is nothing to gain.
      return -6 * Math.max(0, Math.min(40, edge) - (kindOf(SCOUT).sight - 2)) + 2 * Math.min(12, byLand(at));
    }
    case 'sail':
      return plan.trip ? 25 - 12 * Math.min(14, plan.trip.walk[at] as number) : STEP * byLand(at);
    case 'carry': {
      if (plan.trip?.ship === piece.id) return -8 * Math.min(25, plan.trip.sail[at] as number);
      // A ship that had somebody on board when the turn began: to a chest that is near, and to the far shore.
      if (plan.loaded.has(piece.id)) return -6 * Math.min(8, plan.chest[at] as number) - 4 * Math.min(45, (piece.kind === TURTLE ? plan.swim : plan.landing)[at] as number);
      return piece.kind === TURTLE ? 0 : -3 * Math.min(40, plan.back[at] as number);
    }
    case 'hunt': {
      const prey = plan.prey[at] as number;
      return prey < FAR ? -7 * Math.min(30, prey) : piece.kind === DIVER ? 5 * (24 - Math.min(40, plan.swim[at] as number)) : 0;
    }
    default: {
      const ground = view.terrain[at];
      if (ground === ISLAND || ground === ROCK) return STEP * (start - 6) - 3.5 * Math.min(45, plan.landing[at] as number);
      const mill = plan.mills.get(piece.id);
      const cells = byLand(at);
      // Those who do not strike stay a little behind.
      const back = kindOf(piece.kind).bites ? 0 : Math.max(0, cells - (start - 5)) * 2;
      return STEP * (cells - back) + (mill !== undefined ? 40 - 6 * distance(at, mill) : 0);
    }
  }
}

const worth = (view: State, piece: Piece): number =>
  POINT * priceOf(piece.kind) + (kindOf(piece.kind).room > 0 ? passengersOf(view, piece).reduce((sum, { kind }) => sum + POINT * priceOf(kind), 0) : 0);

/** What the bot remembers of enemies who are out of sight, as pieces that are not on the board. */
function shadows(view: State, side: Side): Piece[] {
  return view.memory[side]
    .filter(({ id, round }) => !view.pieces[id] && view.round - round <= 2)
    .map(({ id, kind, at }) => ({ id, kind, at, owner: rivalOf(side), ship: 0, shield: 0, frozen: 0, rest: 0, done: false, held: false }));
}

interface Mind {
  side: Side;
  plan: Plan;
  ghosts: Piece[];
  care: number;
  /** The nearer the last rounds, the less it spares its pieces. */
  haste: number;
}

/** How good the battle is for this side. */
function weigh(view: State, mind: Mind): number {
  const { side, plan, ghosts } = mind;
  const rival = rivalOf(side);
  let score = COIN * Math.min(30, view.coins[side]);
  const enemies: Piece[] = [];
  const own: Piece[] = [];
  for (const piece of view.pieces) {
    if (!piece) continue;
    if (piece.kind === KRAKEN) continue;
    if (piece.owner === side) own.push(piece);
    else {
      enemies.push(piece);
      score -= (piece.owner === 2 ? 0.6 : 1) * POINT * priceOf(piece.kind) + 12 * piece.shield + (piece.kind === SCOUT ? SPY : 0);
    }
  }
  const hunters = [...enemies, ...ghosts];
  const losses: number[] = [];
  let inside = 0;
  for (const piece of own) {
    if (piece.kind === KING) continue;
    score += POINT * priceOf(piece.kind) + 12 * piece.shield + placeValue(view, plan, piece, side);
    if (piece.ship !== 0) continue;
    let least = Infinity;
    let heavy = false;
    let doubt = 1;
    for (const hunter of hunters) {
      if (hunter.kind === KING ? !inCastle(view, rival, piece.at) || distance(hunter.at, piece.at) !== 1 : !attacks(view, hunter, piece.at)) continue;
      const price = hunter.kind === KING ? 20 : priceOf(hunter.kind);
      if (price < least) least = price;
      heavy ||= kindOf(hunter.kind).heavy || hunter.kind === KING;
      if (ghosts.includes(hunter)) doubt = Math.min(doubt, 0.5);
    }
    let danger = 0;
    if (least < Infinity && piece.frozen === 0) {
      const value = worth(view, piece);
      const covered = own.some((friend) => friend !== piece && attacks(view, friend, piece.at));
      danger = piece.kind === HEDGEHOG || covered ? Math.max(value - POINT * least, 0) * 0.9 + 8 : value * 0.9;
      if (piece.shield > 0 && !heavy) danger *= 0.25;
      danger *= doubt;
      losses.push(danger);
    }
    if (inCastle(view, rival, piece.at)) inside = Math.max(inside, danger > 0 ? 0.35 : 1);
  }
  // Everybody sees where a shell comes down; the next turn of the one who shot it is right after this one.
  for (const { at, left } of view.shells) {
    const piece = pieceAt(view, at);
    if (piece?.owner === side && piece.kind !== KING && piece.frozen === 0) score -= (left <= 1 ? 0.95 : 0.3) * worth(view, piece) * mind.care;
  }
  // Whoever stays in the arms of the kraken goes down with it. For the one it hunts it is worth more to strike its head.
  const { beast } = view;
  if (beast) {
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
  // A scout picks cells nobody can strike at once. So the hunt takes two steps: first somebody comes to where
  // he strikes it next, or clears the line for a friend, and it has to leave or is lost.
  for (const enemy of enemies) {
    if (enemy.kind !== SCOUT || enemy.frozen > 0) continue;
    const hunters = own.filter((piece) => piece.ship === 0 && piece.kind !== KING && attacks(view, piece, enemy.at));
    if (hunters.length > 0) score += SPY * (view.left > 1 && !enemy.held && hunters.some(({ done }) => !done) ? 0.8 : 0.4);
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

/** What a chest holds, by and large: nobody sees into it. */
const CHEST = 7;

/** What the weighing does not see in an order: a shell on its way, a frozen enemy, a lamp. */
function bonus(view: State, one: Order, side: Side): number {
  const piece = one.do === 'hire' || one.do === 'pay' || one.do === 'set' || one.do === 'end' ? undefined : pieceAt(view, one.from);
  switch (one.do) {
    case 'pay':
      return 40 * (view.raid?.crew ?? 2) + 30;
    case 'set':
      return 80 * (view.raid?.crew ?? 2);
    case 'hire':
      // The piece itself is already in the balance.
      return -15 * (kindOf(one.n).home === 'water' ? 8 : 0) - (priceOf(one.n) < 3 ? 60 : 0);
    case 'land':
      return view.trade && view.terrain[one.to] === ISLAND ? CHEST * COIN : 0;
    case 'use': {
      if (!piece) return 0;
      const victim = pieceAt(view, one.to);
      switch (piece.kind) {
        case MORTAR: {
          if (!victim || victim.owner === side) return -60;
          const chance = victim.frozen > 0 ? 0 : flightOf(distance(piece.at, one.to)) === 1 ? 0.25 : 0.1;
          return chance * worth(view, victim) + (victim.shield > 0 ? 20 : 0);
        }
        case BLIZZARD:
          return victim ? 0.2 * worth(view, victim) + (inCastle(view, side, one.to) ? 150 : 0) - 15 : -60;
        case MINER:
          return distance(one.to, kingCell(view.map, side)) <= 5 ? 16 : 6;
        case LAMPLIGHTER:
          return view.round < DAWN - 3 ? 10 + 0.3 * news(view, side, one.to, LAMP_SIGHT) : -20;
        case BEAVER:
          return view.terrain[one.to] === SHALLOW ? 9 : 4;
        default:
          return 0;
      }
    }
    default:
      return 0;
  }
}

/** Shots of a mortar are many: only those at somebody are looked at. */
const isWorthALook = (view: State, piece: Piece, one: Order): boolean => {
  if (one.do !== 'use' || (piece.kind !== MORTAR && piece.kind !== BLIZZARD)) return true;
  const victim = pieceAt(view, one.to);
  return victim !== undefined && victim.owner !== piece.owner && victim.kind !== KING;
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
export function chooseOrder(view: State, skill: Skill, random: () => number, plan: Plan, refused: readonly Order[] = []): Order {
  const { side } = view;
  const careless = random() < SLIPS[skill];
  const mind: Mind = {
    side,
    plan,
    ghosts: careless ? [] : shadows(view, side),
    care: careless ? 0 : CARE[skill],
    haste: Math.max(0.45, 1 - Math.max(0, view.round - 22) * 0.02),
  };
  const checked = isInCheck(view, side);
  let best: Order | undefined = checked ? undefined : END;
  // An order is better than none, unless it does harm.
  let record = checked ? -Infinity : weigh(view, mind) - 4;
  const consider = (one: Order): void => {
    if (refused.some((other) => isSame(other, one))) return;
    const after = clone(view);
    carryOut(after, one);
    after.left = view.left - 1;
    if (isInCheck(after, side)) return;
    let score = weigh(after, mind) + bonus(view, one, side) + 3 * random();
    if (one.do === 'go' || one.do === 'land') {
      const mover = after.pieces[one.do === 'land' ? one.n : (view.board[one.from] as number)];
      if (mover && mover.ship === 0 && view.round < DAWN) score += NEWS * news(view, side, mover.at, kindOf(mover.kind).sight);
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
    for (const one of ordersOf(view, piece)) if (isWorthALook(view, piece, one)) consider(one);
    for (const one of landingsOf(view, piece)) consider(one);
  }
  // One new piece of each price is enough to think about.
  const camp = campOrders(view);
  for (const one of camp) {
    if (one.do !== 'hire' || camp.find((other) => other.do === 'hire' && other.n === one.n) === one) consider(one);
  }
  return best ?? END;
}

/** Safety for the loop below: no turn has more tries than this. */
const MOST_TRIES = 60;

/** The whole turn of a side: at every order it looks again at what it sees now. */
export function playTurn(state: State, skill: Skill, random: () => number): { state: State; orders: Order[] } {
  const { side } = state;
  const orders: Order[] = [];
  let refused: Order[] = [];
  let now = state;
  let plan: Plan | undefined;
  for (let tries = 0; !now.end && now.side === side && tries < MOST_TRIES; tries++) {
    const view = viewFor(now, side);
    plan ??= makePlan(view, side);
    const one = chooseOrder(view, skill, random, plan, refused);
    const after = play(now, one);
    orders.push(one);
    refused = after.happened.some(({ what }) => what === 'refused') ? [...refused, one] : [];
    now = after;
  }
  return { state: now, orders };
}
