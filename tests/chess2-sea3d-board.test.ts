// The board in 3D without a graphics chip: a picture that only writes down what it is told to draw.

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { seededRandom } from '../shared/bot/policy.ts';
import { randomArmy } from '../src/chess2/sea/army.ts';
import { playTurn } from '../src/chess2/sea/bot.ts';
import { shown, viewFor } from '../src/chess2/sea/fog.ts';
import { BASTION, FRIGATE, FROST, KNIGHT, KRAKEN, MOCKINGBIRD, PAWN, PETREL, PIRATE, PIRATE_SHIP, QUEEN, ROOK, SIREN, THUNDERER } from '../src/chess2/sea/kinds.ts';
import { cellNamed, UNKNOWN } from '../src/chess2/sea/map.ts';
import { newBattle, parseOrder, play } from '../src/chess2/sea/play.ts';
import type { Happening, State } from '../src/chess2/sea/state.ts';
import type { Marked } from '../src/chess2/sea/ui/marks.ts';
import { openBoard, type Board3d } from '../src/chess2/sea3d/board.ts';
import { cellAt, placeOf, type Eye } from '../src/chess2/sea3d/camera.ts';
import { playOf } from '../src/chess2/sea3d/timeline.ts';
import type { Moment, Thing } from '../src/chess2/world/picture.ts';
import { give, scene } from './chess2-sea-scene.ts';

const seen = vi.hoisted(() => ({ shapes: new Set<string>(), draws: [] as { things: readonly Thing[]; moment: Moment }[], clouds: [] as number[], count: 0 }));
vi.mock('../src/chess2/world/picture.ts', async (original) => ({
  ...(await original<object>()),
  createPicture: () => ({
    ready: () => true,
    shape: (name: string) => void seen.shapes.add(name),
    ground: () => undefined,
    fog: (clouds: Float32Array) => (seen.clouds = [...clouds]),
    draw: (things: readonly Thing[], moment: Moment) => {
      seen.draws.push({ things: [...things], moment: { ...moment, marks: moment.marks.slice(), feet: moment.feet.slice() } });
      if (seen.draws.length > 400) seen.draws.shift();
      seen.count++;
    },
    free: () => undefined,
  }),
}));

let now = 1000;
let frames: ((time: number) => void)[] = [];
let handlers = new Map<string, ((event: unknown) => void)[]>();
let calm = false;
/** Time goes by, frame after frame. */
const run = (milliseconds: number, step = 20): void => {
  for (let gone = 0; gone < milliseconds; gone += step) {
    now += step;
    const list = frames;
    frames = [];
    for (const one of list) one(now);
  }
};
const WIDE = 412;
const HIGH = 504;
const canvas = {
  clientWidth: WIDE,
  clientHeight: HIGH,
  width: 0,
  height: 0,
  dataset: {} as Record<string, string>,
  addEventListener: (name: string, react: (event: unknown) => void) => void handlers.set(name, [...(handlers.get(name) ?? []), react]),
  getBoundingClientRect: () => ({ left: 0, top: 0, width: WIDE, height: HIGH }),
  setPointerCapture: () => undefined,
};
const finger = (name: string, x: number, y: number, pointerId = 1): void => {
  for (const react of handlers.get(name) ?? []) react({ clientX: x, clientY: y, pointerId, button: 0, preventDefault: () => undefined });
};

let board: Board3d;
let eye: Eye;
let speeds: (number | undefined)[];
let taps: number[];
let told: Promise<string>;

beforeEach(() => {
  [now, frames, handlers, calm, canvas.dataset, speeds, taps] = [1000, [], new Map(), false, {}, [], []];
  seen.draws.length = 0;
  seen.clouds = [];
  vi.spyOn(performance, 'now').mockImplementation(() => now);
  vi.stubGlobal('window', { devicePixelRatio: 2, matchMedia: () => ({ get matches() { return calm; }, addEventListener: () => undefined }) });
  vi.stubGlobal('document', { hidden: false, addEventListener: () => undefined });
  vi.stubGlobal('requestAnimationFrame', (frame: (time: number) => void) => frames.push(frame));
  vi.stubGlobal('cancelAnimationFrame', () => void (frames = []));
  class Watcher {
    observe(): void {}
    disconnect(): void {}
  }
  vi.stubGlobal('IntersectionObserver', Watcher);
  vi.stubGlobal('ResizeObserver', Watcher);
  let tell: (state: string) => void;
  told = new Promise((done) => (tell = done));
  board = openBoard(canvas as unknown as HTMLCanvasElement, { tell: (state) => tell(state), speed: (count) => void speeds.push(count), looked: (next) => (eye = next), tap: (cell) => void taps.push(cell) });
});
afterEach(() => {
  board.close();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const show = (state: State, happened: readonly Happening[] = [], marks: Marked[] = []): void => board.put({ view: viewFor(state, 0), marks }, happened);
const last = () => seen.draws.at(-1) as (typeof seen.draws)[number];
/** A piece from afar is the same piece. */
const nameOfShape = (shape: string): string => shape.replace(' from afar', '');
const shapes = (things: readonly Thing[] = last().things): string[] => things.map(({ shape }) => nameOfShape(shape));
const FIGURES = new Set(['k', 'q', 'r', 'b', 'n', 'p', 'bastion', 'thunderer', 'petrel', 'siren', 'mockingbird', 'frost', 'corsair', 'ship', 'pirate']);
const figures = (things: readonly Thing[] = last().things): Thing[] => things.filter(({ shape }) => FIGURES.has(nameOfShape(shape))).map((thing) => ({ ...thing, shape: nameOfShape(thing.shape) }));
/** What nobody may see in any picture: numbers that are none, and shapes that nobody has made. */
const check = (): void => {
  const bad = seen.draws.flatMap(({ things, moment }) => [
    ...things.filter(({ shape, x, y, z, size, turn, tip = [0, 0], gone = 0, glow = 0 }) => !seen.shapes.has(shape) || !Number.isFinite(x + y + z + size + turn + tip[0] + tip[1] + gone + glow)),
    ...[...moment.walking, ...moment.hulls].filter((value) => !Number.isFinite(value)),
  ]);
  expect(bad).toEqual([]);
};

describe('the whole map in 3D', () => {
  it('shows both armies in full, with everything that stands on the land', async () => {
    const army = [ROOK, KNIGHT, THUNDERER, SIREN, PETREL, BASTION] as const;
    const state = newBattle({ seed: 5, armies: [army, army], raids: true, beast: true });
    show(state);
    expect(await told).toBe('ready');
    run(3000);
    check();
    // Eight officers, eight pawns and a frigate; of the enemy there is nothing yet.
    expect(figures()).toHaveLength(17);
    expect(figures().every(({ white }) => white)).toBe(true);
    expect(shapes()).toEqual(expect.arrayContaining(['ship', 'thunderer', 'siren', 'petrel', 'bastion', 'wall', 'spire', 'gate']));
    // The shield of the bastion is up.
    expect(shapes()).toContain('shield');
    // It begins with the own army.
    for (const piece of state.pieces) if (piece?.owner === 0) for (const part of placeOf(eye, WIDE / HIGH, piece.at)) expect(part > 0 && part < 1).toBe(true);
  });

  it('comes to rest when nothing moves, and a finger or an order wakes it', async () => {
    const state = scene([`0:${KNIGHT} j8`]);
    show(state);
    await told;
    run(12_000);
    expect(canvas.dataset.rest).toBeDefined();
    expect(speeds.at(-1)).toBeUndefined();
    const count = seen.count;
    run(5000);
    expect(seen.count).toBe(count);
    finger('pointerdown', 10, 10);
    finger('pointerup', 10, 10);
    run(100);
    expect(seen.count).toBeGreaterThan(count);
    run(12_000);
    const again = seen.count;
    const after = give(state, 'go:j8-k10');
    show(after, after.happened);
    run(500);
    expect(seen.count).toBeGreaterThan(again + 10);
    expect(canvas.dataset.rest).toBeUndefined();
  });

  it('with less motion wanted shows an order at once and rests at once', async () => {
    calm = true;
    const state = scene([`0:${ROOK} i10`, `1:${PAWN} i13`]);
    show(state);
    await told;
    run(1500);
    const after = give(state, 'go:i10-i13');
    show(after, after.happened);
    run(1500);
    check();
    const rook = figures().filter(({ shape }) => shape === 'r');
    expect(rook).toHaveLength(1);
    expect(cellAt(rook[0]?.x as number, rook[0]?.z as number)).toBe(cellNamed('i13'));
    expect(canvas.dataset.rest).toBeDefined();
  });

  it('hears a touch, moves with a finger, and does not take the one for the other', async () => {
    show(scene([`0:${KNIGHT} j8`]));
    await told;
    run(200);
    const [across, down] = placeOf(eye, WIDE / HIGH, cellNamed('j8'));
    finger('pointerdown', across * WIDE, down * HIGH);
    finger('pointerup', across * WIDE, down * HIGH);
    expect(taps).toEqual([cellNamed('j8')]);
    const before = { ...eye };
    finger('pointerdown', 200, 250);
    for (let y = 250; y <= 330; y += 10) finger('pointermove', 200, y);
    finger('pointerup', 200, 330);
    expect(taps).toHaveLength(1);
    expect(eye.z).toBeLessThan(before.z);
    // Two fingers: closer, and turned.
    board.whole();
    run(1000);
    const { far } = eye;
    finger('pointerdown', 150, 250, 1);
    finger('pointerdown', 250, 250, 2);
    for (let i = 1; i <= 10; i++) finger('pointermove', 250 + 6 * i, 250 + 4 * i, 2);
    finger('pointerup', 310, 290, 2);
    finger('pointerup', 150, 250, 1);
    expect(eye.far).toBeLessThan(far);
    expect(Math.abs(eye.yaw)).toBeGreaterThan(0.1);
    expect(taps).toHaveLength(1);
    board.whole();
    run(1000);
    expect(eye.far).toBeCloseTo(far, 1);
    board.above();
    run(1000);
    expect(eye.pitch).toBeGreaterThan(1.5);
    board.above();
    run(1000);
    expect(eye.pitch).toBeLessThan(1.1);
  });
});

/** Shows an order and gives back all pictures of its play. */
async function filmed(start: State, text: string): Promise<{ films: Thing[][]; after: State; long: number }> {
  show(start);
  await told;
  run(2500);
  seen.draws.length = 0;
  const after = play(start, parseOrder(text) as NonNullable<ReturnType<typeof parseOrder>>);
  const { long } = playOf(after.happened, viewFor(start, 0), viewFor(after, 0), start.map.terrain);
  show(after, after.happened);
  run(long + 2600);
  check();
  return { films: seen.draws.map(({ things }) => [...things]), after, long };
}
const higher = (films: Thing[][], shape: string): number => Math.max(...films.flat().filter((thing) => nameOfShape(thing.shape) === shape).map(({ y }) => y));

describe('what an order looks like', () => {
  const SCOUT = `0:${PAWN} k11`;

  it('a move is a jump, a blow lets the other one fall', async () => {
    const { films } = await filmed(scene([SCOUT, `0:${ROOK} i10`, `1:${KNIGHT} i12`]), 'go:i10-i12');
    expect(higher(films, 'r')).toBeGreaterThan(0.3);
    const knights = films.flat().filter(({ shape }) => shape === 'n');
    expect(Math.max(...knights.map(({ tip }) => Math.hypot(...(tip ?? [0, 0]))))).toBeGreaterThan(1.3);
    expect(shapes(films.at(-1))).not.toContain('n');
  });

  it.each([
    ['a pawn becomes a queen', [`0:${PAWN} j17`], `go:j17-j18:${QUEEN}`, 'q'],
    ['a thunderer throws a shell', [SCOUT, `0:${THUNDERER} i8`, `1:${ROOK} i12`], `use:i8-i12:${THUNDERER}`, 'shell'],
    ['frost sends splinters', [SCOUT, `0:${FROST} i8`, `1:${ROOK} i10`], `use:i8-i10:${FROST}`, 'shard'],
    ['a siren sings in rings', [SCOUT, `0:${SIREN} i8`, `1:${ROOK} i11`], `use:i8-i11:${SIREN}`, 'ring'],
    ['a mockingbird gets a ring from its model', [SCOUT, `0:${MOCKINGBIRD} i8`, `0:${THUNDERER} j8`, `1:${ROOK} i12`], `use:i8-i12:${THUNDERER}`, 'ring'],
    ['a bastion shows its shield', [SCOUT, `0:${ROOK} i8`, `1:${BASTION} i12`], 'go:i8-i12', 'shield'],
  ])('%s', async (_, pieces, order, shape) => {
    const { films } = await filmed(scene(pieces), order);
    expect(films.filter((things) => shapes(things).includes(shape)).length).toBeGreaterThan(8);
  });

  it('a petrel flies higher than a knight leaps', async () => {
    const { films } = await filmed(scene([SCOUT, `0:${PETREL} h7`]), 'go:h7-j11');
    expect(higher(films, 'petrel')).toBeGreaterThan(1.6);
  });

  it('whoever goes on board becomes small and stands on the ship', async () => {
    const { films } = await filmed(scene([`0:${FRIGATE} d9`, `0:${KNIGHT} e9`]), 'go:e9-d9');
    const knights = figures(films.at(-1)).filter(({ shape }) => shape === 'n');
    expect(knights).toHaveLength(1);
    expect(knights[0]?.size).toBeLessThan(0.4);
  });

  it('a ship leans into its voyage and sinks when it is hit', async () => {
    const { films } = await filmed(scene([`0:${FRIGATE} b9`, `1:${FRIGATE} b12`]), 'go:b9-b12');
    const enemy = films.map((things) => things.find(({ shape, white }) => shape === 'ship' && !white)).filter((ship) => ship !== undefined);
    expect(enemy.at(-1)?.y).toBeLessThan(-0.8);
    expect(figures(films.at(-1)).filter(({ shape }) => shape === 'ship')).toHaveLength(1);
  });

  it('the kraken comes up with its arms, drags a ship down and is gone', async () => {
    const start = scene([`0:${FRIGATE} b9`, `1:${FRIGATE} e12`, `0:${PAWN} i4`], { side: 1 });
    start.beast = { at: cellNamed('b13'), hits: 0, rest: 0, marks: [], id: 0 };
    const { after: up } = await filmed(start, 'end');
    expect(up.pieces.some((piece) => piece?.kind === KRAKEN)).toBe(true);
    expect(shapes()).toContain('head');
    expect(shapes().filter((shape) => shape === 'arm').length).toBeGreaterThan(5);
    const waited = give(up, 'end');
    show(waited, waited.happened);
    run(1500);
    const { films } = await filmed(waited, 'end');
    expect(films.some((things) => shapes(things).includes('head'))).toBe(true);
    expect(shapes()).not.toContain('head');
    expect(shapes()).not.toContain('ship');
  });

  it('pirates have a ship and faces of their own', async () => {
    show(scene([`0:${FRIGATE} b10`, `0:${KNIGHT} e9`, `2:${PIRATE_SHIP} b12`, `2:${PIRATE} e11`]));
    await told;
    run(1500);
    check();
    expect(figures().filter(({ nobody }) => nobody).map(({ shape }) => shape).sort()).toEqual(['corsair', 'pirate']);
  });
});

describe('a whole battle', () => {
  it('is played from the first order to the last, and never shows what the player does not know', async () => {
    const random = seededRandom(11);
    let state = newBattle({ seed: 11, armies: [randomArmy(random), randomArmy(random)], raids: true, beast: true });
    show(state);
    await told;
    run(1000);
    const said = new Set<string>();
    for (let turn = 0; turn < 44 && !state.end; turn++) {
      for (const order of playTurn(state, 1, random).orders) {
        if (state.end) break;
        const old = state;
        const before = viewFor(old, 0);
        state = play(old, order);
        const view = viewFor(state, 0);
        const told_ = shown(old, state, 0);
        for (const { what } of told_) said.add(what);
        const { long, bang, acts } = playOf(told_, before, view, state.map.terrain);
        expect(long).toBeLessThan(9000);
        expect(bang).toBeLessThanOrEqual(long + 400);
        seen.draws.length = 0;
        board.put({ view, marks: [] }, told_);
        run(Math.min(long, 1100) + 100, 100);
        check();
        // Whoever is drawn is known now, was known before, or has something to do before the eyes of the player.
        const known = [...before.pieces, ...view.pieces].flatMap((piece) => (piece && piece.owner !== 0 ? [piece.id] : []));
        const acting = acts.flatMap((act) => (act.act === 'loss' ? [act.piece.id] : act.act === 'sight' ? [] : [act.id]));
        const strangers = figures().filter(({ white, nobody }) => !white || nobody);
        expect(strangers.length).toBeLessThanOrEqual(new Set([...known, ...acting]).size + 6);
      }
    }
    run(4000);
    // At rest: exactly the pieces that the view holds, each on its cell, and clouds over all that is unknown.
    const view = viewFor(state, 0);
    const standing = view.pieces.filter((piece) => piece && piece.ship === 0 && piece.kind !== KRAKEN);
    const drawn = figures().filter(({ size }) => size > 0.4);
    expect(drawn).toHaveLength(standing.length);
    const cells = drawn.map(({ x, z }) => cellAt(x, z)).sort();
    expect(cells).toEqual(standing.map((piece) => piece?.at).sort());
    view.terrain.forEach((kind, cell) => {
      if (kind === UNKNOWN && view.board[cell] === 0 && view.round < 40) expect(seen.clouds[cell]).toBe(1);
    });
    expect(said.size).toBeGreaterThan(5);
  });
});
