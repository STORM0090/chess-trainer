// The board in 3D without a graphics chip: a picture that only writes down what it is told to draw.

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { seededRandom } from '../shared/bot/policy.ts';
import { CLASSIC, randomArmy } from '../src/chess2/sea/army.ts';
import { playTurn } from '../src/chess2/sea/bot.ts';
import { shown, viewFor } from '../src/chess2/sea/fog.ts';
import { BASTION, FRIGATE, FROST, KNIGHT, KRAKEN, MOCKINGBIRD, PAWN, PETREL, PIRATE, PIRATE_SHIP, QUEEN, ROOK, SIREN, THUNDERER } from '../src/chess2/sea/kinds.ts';
import { BEYOND, BRIDGE, BUSH, cellNamed, cellsOf, HEIGHT, LAND, landOf, plotOf, seaMap, UNKNOWN, yOf, type SeaMap } from '../src/chess2/sea/map.ts';
import { levelOf, type Level } from '../src/chess2/sea/levels/index.ts';
import { newBattle, parseOrder, play } from '../src/chess2/sea/play.ts';
import type { Happening, State } from '../src/chess2/sea/state.ts';
import type { Marked } from '../src/chess2/sea/ui/marks.ts';
import { openBoard, type Board3d } from '../src/chess2/sea3d/board.ts';
import { cameraFor, type Camera, type Eye } from '../src/chess2/sea3d/camera.ts';
import { discreet, playOf } from '../src/chess2/sea3d/timeline.ts';
import { FULL, SPOTS } from '../src/chess2/world/haze.ts';
import type { Moment, Thing } from '../src/chess2/world/picture.ts';
import { give, scene } from './chess2-sea-scene.ts';

const seen = vi.hoisted(() => ({ shapes: new Set<string>(), draws: [] as { things: readonly Thing[]; moment: Moment }[], haze: new Uint8Array(), hazes: [] as number[], count: 0 }));
vi.mock('../src/chess2/world/picture.ts', async (original) => ({
  ...(await original<object>()),
  createPicture: () => ({
    ready: () => true,
    shape: (name: string) => void seen.shapes.add(name),
    ground: () => undefined,
    haze: (spots: Uint8Array) => {
      seen.haze = spots.slice();
      seen.hazes.push(spots.reduce((sum, byte) => Math.imul(sum ^ byte, 16777619), 2166136261));
    },
    draw: (things: readonly Thing[], moment: Moment) => {
      seen.draws.push({ things: [...things], moment: { ...moment, marks: moment.marks.slice(), feet: moment.feet.slice(), burnt: (moment.burnt as Float32Array).slice() } });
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
/** The map the board was opened with. */
let land: SeaMap;
let camera: Camera;
const cellAt = (x: number, z: number): number => camera.cellAt(x, z);
const placeOf = (from: Eye, aspect: number, cell: number): [number, number] => camera.placeOf(from, aspect, cell);

/** A new board on a new canvas; the time begins again. */
const openNew = (map: SeaMap = seaMap(false)): void => {
  [land, camera] = [map, cameraFor(map)];
  [now, frames, handlers, calm, canvas.dataset, speeds, taps] = [1000, [], new Map(), false, {}, [], []];
  seen.draws.length = 0;
  seen.haze = new Uint8Array();
  seen.hazes.length = 0;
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
  board = openBoard(canvas as unknown as HTMLCanvasElement, land, { tell: (state) => tell(state), speed: (count) => void speeds.push(count), looked: (next) => (eye = next), tap: (cell) => void taps.push(cell) });
};
beforeEach(() => openNew());
afterEach(() => {
  board.close();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const show = (state: State, happened: readonly Happening[] = [], marks: Marked[] = []): void => {
  // The lot has turned the map over: every battle has a board of its own.
  if (landOf(state.map) !== land) {
    board.close();
    openNew(landOf(state.map));
  }
  board.put({ view: viewFor(state, 0), marks }, happened);
};
/** All spots of the haze over a cell, 1 where it is thickest. */
const hazeOver = (cell: number): number[] =>
  Array.from({ length: SPOTS * SPOTS }, (_, i) => {
    const [column, row] = [plotOf(land, cell) % land.width, Math.floor(plotOf(land, cell) / land.width)];
    return (seen.haze[((row * SPOTS + Math.floor(i / SPOTS)) * land.width * SPOTS + column * SPOTS + (i % SPOTS)) * 4] ?? 0) / FULL;
  });
/** The haze in the middle of a cell. */
const hazeAt = (cell: number): number => hazeOver(cell)[(SPOTS / 2) * SPOTS + SPOTS / 2] as number;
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
    // It begins with the own army, large enough to tell the pieces apart: 48 points of the screen for a cell.
    for (const piece of state.pieces) if (piece?.owner === 0 && piece.kind !== FRIGATE) for (const part of placeOf(eye, WIDE / HIGH, piece.at)) expect(part > 0 && part < 1).toBe(true);
    const [left, right] = ['j6', 'k6'].map((name) => placeOf(eye, WIDE / HIGH, cellNamed(name))[0]) as [number, number];
    expect((right - left) * WIDE).toBeGreaterThan(46);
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

/**
 * Looks at every picture of the last order: on a cell in the fog there may be nothing of a stranger, no piece, no
 * foam, no shade on the ground, unless the rules show who stands there. Gives back how many pictures had somebody
 * half dissolved.
 */
function betrayed(before: State, after: State): number {
  const inSight = (cell: number): boolean => before.seen[0][cell] === 1 || after.seen[0][cell] === 1;
  const told_ = new Set([before, after].flatMap(({ pieces, beast, raid }) => [...pieces.flatMap((piece) => (piece ? [piece.at] : [])), ...(beast ? [beast.at, ...beast.marks] : []), ...(raid ? [raid.at] : [])]));
  // Whoever is seen to leave and to arrive may be seen on the way, also over a cell in the fog between the two.
  for (const piece of before.pieces) {
    const there = piece && after.pieces[piece.id];
    if (!there || there.at === piece.at) continue;
    const [[ax, az], [bx, bz]] = [camera.middleOf(piece.at), camera.middleOf(there.at)];
    for (let i = 0; i <= 40; i++) told_.add(cellAt(ax + ((bx - ax) * i) / 40, az + ((bz - az) * i) / 40));
  }
  const mayShow = (x: number, z: number): boolean => inSight(cellAt(x, z)) || told_.has(cellAt(x, z));
  let half = 0;
  for (const { things, moment } of seen.draws) {
    const strangers = figures(things).filter(({ white, nobody }) => !white || nobody);
    half += strangers.some(({ gone = 0 }) => gone > 0) ? 1 : 0;
    const bad: unknown[] = strangers.filter(({ x, z }) => !mayShow(x, z));
    for (let i = 0; i < moment.walking.length; i += 3) if (!mayShow(moment.walking[i] as number, moment.walking[i + 1] as number)) bad.push(['a shade', i]);
    // The whole sea sees the head of the kraken, also while it dives.
    const heads = things.filter(({ shape }) => shape === 'head');
    for (let i = 0; i < moment.hulls.length; i += 4) {
      const [x, z] = [moment.hulls[i] as number, moment.hulls[i + 1] as number];
      if (!mayShow(x, z) && !heads.some((head) => head.x === x && head.z === z)) bad.push(['foam', i]);
    }
    // The picture counts the cells of its own map.
    cellsOf(land).forEach((cell, i) => {
      if ((moment.feet[i] ?? 0) > 0 && !inSight(cell) && !told_.has(cell)) bad.push(['a foot', cell]);
    });
    expect(bad).toEqual([]);
  }
  return half;
}

describe('the fog', () => {
  const [DARK, THIN] = [1, 0.55];

  it('is a haze over what is not seen now, thicker where nobody has been, and nothing over what is seen', async () => {
    const start = scene([`0:${ROOK} i10`]);
    show(start);
    await told;
    run(1500);
    const cells = (state: State, name: string) => [viewFor(state, 0).seen[0][cellNamed(name)], hazeAt(cellNamed(name))];
    expect(cells(start, 'i11')).toEqual([1, 0]);
    expect(cells(start, 'i20')).toEqual([0, DARK]);
    const after = give(start, 'go:i10-i6');
    show(after, after.happened);
    run(3000);
    const [isSeen, haze] = cells(after, 'i12');
    expect(isSeen).toBe(0);
    expect(haze).toBeCloseTo(THIN, 2);
    expect(cells(after, 'i20')).toEqual([0, DARK]);
  });

  it('lets the land through that is always there, but no chest and no burnt wood', async () => {
    const state = scene([`0:${ROOK} i6`]);
    const wood = state.map.terrain.findIndex((kind, cell) => kind === BUSH && state.known[0][cell] === UNKNOWN);
    // A shell of the enemy has burnt a wood far away; nobody has seen it.
    state.terrain[wood] = LAND;
    show(state);
    await told;
    run(1500);
    const { things, moment } = last();
    const at = (shape: string) => things.filter((thing) => thing.shape === shape).map(({ x, z }) => cellAt(x, z));
    // Both castles, all bridges, trees where nobody has been.
    expect(at('gate').some((cell) => yOf(cell) < HEIGHT / 2)).toBe(true);
    expect(at('gate').some((cell) => yOf(cell) > HEIGHT / 2)).toBe(true);
    for (const [cell, kind] of state.map.terrain.entries()) if (kind === BRIDGE) expect(at('leaf')).toContain(cell);
    expect([...at('pine'), ...at('pine2'), ...at('tree'), ...at('tree2')]).toContain(wood);
    expect(moment.burnt?.[plotOf(land, wood)]).toBe(0);
    for (const shape of ['chest', 'box', 'lid']) expect(at(shape).filter((cell) => state.known[0][cell] === UNKNOWN)).toEqual([]);
  });

  /** What the picture is told, picture after picture, when the enemy gives this order. */
  const filmOf = async (start: State, text: string): Promise<unknown[]> => {
    board.close();
    openNew();
    vi.spyOn(Math, 'random').mockImplementation(seededRandom(5));
    show(start);
    await told;
    run(2000);
    seen.draws.length = 0;
    seen.hazes.length = 0;
    const after = play(start, parseOrder(text) as NonNullable<ReturnType<typeof parseOrder>>);
    const events = discreet(shown(start, after, 0), viewFor(start, 0), viewFor(after, 0));
    expect(events.map(({ what }) => what)).toContain('go');
    show(after, events);
    run(4000);
    check();
    betrayed(viewFor(start, 0), viewFor(after, 0));
    // No dust flies up where somebody lands out of sight; a little of it drifts over the border.
    const inSight = [start, after].map((state) => state.seen[0]);
    const isNear = (x: number, z: number): boolean => [-0.3, 0, 0.3].some((dx) => [-0.3, 0, 0.3].some((dz) => inSight.some((cells) => cells[cellAt(x + dx, z + dz)] === 1)));
    expect(seen.draws.flatMap(({ moment }) => moment.puffs.filter(({ at: [x, , z] }) => !isNear(x, z)))).toEqual([]);
    return [...seen.draws.map(({ things, moment }) => ({ ...moment, things, view: undefined })), ...seen.hazes];
  };
  const SCOUT = `0:${ROOK} i10`;
  const enemies = (...pieces: string[]) => scene([SCOUT, ...pieces], { side: 1 });

  it.each([
    ['a rook goes into it', [`1:${ROOK} i12`], 'go:i12-i16', [`1:${ROOK} i12`], 'go:i12-i19'],
    // The knight on l13 has seen the pawn before, or the rook would stop on its way.
    ['a rook comes out of it and strikes', [`0:${PAWN} i12`, `1:${ROOK} i16`, `1:${KNIGHT} l13`], 'go:i16-i12', [`0:${PAWN} i12`, `1:${ROOK} i18`, `1:${KNIGHT} l13`], 'go:i18-i12'],
    ['a knight leaps into it', [`1:${KNIGHT} i13`], 'go:i13-j15', [`1:${KNIGHT} i13`], 'go:i13-k14'],
    ['a knight leaps out of it', [`1:${KNIGHT} i14`], 'go:i14-j12', [`1:${KNIGHT} k14`], 'go:k14-j12'],
    ['a knight leaps out of it and strikes', [`0:${PAWN} j12`, `1:${KNIGHT} i14`], 'go:i14-j12', [`0:${PAWN} j12`, `1:${KNIGHT} k14`], 'go:k14-j12'],
  ])('%s: nobody sees from where, how far or where to', async (_, first, one, second, other) => {
    const [a, b] = [await filmOf(enemies(...first), one), await filmOf(enemies(...second), other)];
    expect(a.length).toBeGreaterThan(60);
    expect(b).toEqual(a);
  });
});

describe('a ship in the fog', () => {
  it('stays a secret when somebody goes on board or comes ashore: it is a step like any other', () => {
    const state = scene([`0:${KNIGHT} d9`, `1:${KNIGHT} e12`]);
    const [coast, water] = [cellNamed('e12'), cellNamed('d13')];
    expect([state.seen[0][coast], state.seen[0][water]]).toEqual([1, 0]);
    const view = viewFor(state, 0);
    const id = view.pieces.find((piece) => piece?.at === coast)?.id as number;
    const gone = { ...view, pieces: view.pieces.map((piece) => (piece?.id === id ? undefined : piece)) };
    const event = { id, kind: KNIGHT, owner: 1 } as const;
    const step = (what: 'go' | 'board' | 'land', from: number, at: number): Happening => ({ ...event, what, from, at });
    expect(discreet([step('board', coast, water)], view, gone)).toEqual([step('go', coast, water)]);
    expect(discreet([step('land', water, coast)], gone, view)).toEqual([step('go', water, coast)]);
    // In the open it is what it is, and the own ships are no secret.
    const open = { ...view, seen: [new Uint8Array(view.seen[0].length).fill(1), view.seen[1]] as State['seen'] };
    expect(discreet([step('board', coast, water)], open, open)).toEqual([step('board', coast, water)]);
    const own = { ...step('board', coast, water), owner: 0 } as const;
    expect(discreet([own], view, gone)).toEqual([own]);
  });
});

describe('a whole battle', () => {
  const level = levelOf(1) as Level;
  it.each([
    ['on the big map', (random: () => number) => newBattle({ seed: 11, armies: [randomArmy(random), randomArmy(random)], raids: true, beast: true })],
    ['on level 1', () => newBattle({ seed: 10, armies: [CLASSIC, level.foe], raids: false, beast: true, field: level })],
    ['on level 1, turned over', () => newBattle({ seed: 7, armies: [CLASSIC, level.foe], raids: false, beast: true, field: level })],
  ])('is played from the first order to the last, and never shows what the player does not know: %s', { timeout: 30_000 }, async (_, begin) => {
    const random = seededRandom(11);
    let state = begin(random);
    show(state);
    await told;
    run(1000);
    const said = new Set<string>();
    let hidden = 0;
    for (let turn = 0; turn < 44 && !state.end; turn++) {
      for (const order of playTurn(state, 1, random).orders) {
        if (state.end) break;
        const old = state;
        const before = viewFor(old, 0);
        state = play(old, order);
        const view = viewFor(state, 0);
        const told_ = discreet(shown(old, state, 0), before, view);
        for (const { what } of told_) said.add(what);
        const { long, bang, acts } = playOf(told_, before, view, state.map.terrain);
        expect(long).toBeLessThan(9000);
        expect(bang).toBeLessThanOrEqual(long + 400);
        seen.draws.length = 0;
        board.put({ view, marks: [] }, told_);
        run(Math.min(long, 1100) + 100, 100);
        check();
        // The next order waits for the end of this one. Whoever was shown for a turn only has faded by then.
        const pictures = seen.draws.splice(0);
        run(Math.max(0, long - 1100) + 700, 100);
        seen.draws.splice(0, seen.draws.length, ...pictures, ...seen.draws);
        // Whoever is drawn is known now, was known before, or has something to do before the eyes of the player.
        const known = [...before.pieces, ...view.pieces].flatMap((piece) => (piece && piece.owner !== 0 ? [piece.id] : []));
        const acting = acts.flatMap((act) => (act.act === 'loss' ? [act.piece.id] : act.act === 'sight' ? [] : [act.id]));
        const strangers = figures().filter(({ white, nobody }) => !white || nobody);
        expect(strangers.length).toBeLessThanOrEqual(new Set([...known, ...acting]).size + 6);
        hidden += betrayed(before, view);
      }
    }
    run(4000);
    // At rest: exactly the pieces that the view holds, each on its cell, and thick haze over all that is unknown.
    const view = viewFor(state, 0);
    const standing = view.pieces.filter((piece) => piece && piece.ship === 0 && piece.kind !== KRAKEN);
    const drawn = figures().filter(({ size }) => size > 0.4);
    expect(drawn).toHaveLength(standing.length);
    const cells = drawn.map(({ x, z }) => cellAt(x, z)).sort();
    expect(cells).toEqual(standing.map((piece) => piece?.at).sort());
    view.terrain.forEach((kind, cell) => {
      if (view.round >= view.rules.dawn || kind === BEYOND) return;
      if (view.seen[0][cell]) expect(Math.max(...hazeOver(cell))).toBe(0);
      else expect(hazeAt(cell)).toBeGreaterThan(kind === UNKNOWN ? 0.4 : 0.35);
    });
    expect(said.size).toBeGreaterThan(5);
    // It was no test if nobody went into the fog or came out of it.
    expect(hidden).toBeGreaterThan(20);
  });
});
