// The short way to Chess 2: the board stands there, turns over at once, throws the pieces off, and the army
// stands on its back. The scene, the fall and the timeline are those of the long story (play.ts).

import { HOME } from '../../ui/board3d/camera.ts';
import { menOf, spotOf } from '../../ui/board3d/men.ts';
import { PIECES, shapeOf } from '../../ui/piece3d/pieces.ts';
import { cellOf, floorOf, LAND, TROOPS } from '../world/diorama.ts';
import { middleOf } from '../world/terrain.ts';
import { bodyAt, createWorld, FEET, footOf, SCALE, scatter, TABLE, TURNED } from './bodies.ts';
import { AT_SEA, GROWN, harbourAt } from './harbour.ts';
import { createLens, fit } from './lens.ts';
import { cookSounds, flipSound, knock, shake } from './noises.ts';
import { pause, seaParts } from './parts.ts';
import { createScene, type Figure } from './scene.ts';
import { after, ease, mix, spinOf, taken } from './space.ts';
import { boardAt, placeOfBoard, placeOfSea, SLAMS, slosh, spinOfBoard } from './times.ts';

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR';
/** Seconds: the board is seen before it goes, and the sea after it has come down. */
const [BEFORE, AFTER] = [0.2, 0.3];
/** A little faster than the first time, and without holding its breath. */
const PACE = 1.1;
/** From the first picture to the sea. */
export const TURN_SECONDS = BEFORE + (SLAMS + AFTER) / PACE;
/** On a slow device the pictures come late, and the board goes slower: after so many seconds nobody waits for its end. */
const LONGEST = 2.6;
const DENSEST = 2;
const SLICE = 1 / 60;
const UP = [0, 1, 0] as const;

/** Turns the board over once. `shown` is called with the first picture; it is over when the sea lies there. */
export type Turn = (shown: () => void) => Promise<void>;

/**
 * Does everything that takes long, in small pieces, before anybody asks for it. The scene is freed with the
 * signal; until then the sea that has been turned up goes on being drawn. Without a signal left there is no turn.
 */
export async function prepareTurn(canvas: HTMLCanvasElement, signal: AbortSignal): Promise<Turn | undefined> {
  const scene = createScene(canvas);
  if (!scene) return undefined;
  signal.addEventListener('abort', () => scene.free());
  for (const piece of PIECES) {
    if (signal.aborted) return undefined;
    scene.shape(piece, await shapeOf(piece, 'board'));
    await pause();
  }
  const parts = await seaParts();
  if (signal.aborted) return undefined;
  scene.sea(parts);
  await cookSounds(['whoosh', 'slam'], signal);

  const [wide, high] = [canvas.clientWidth, canvas.clientHeight];
  const lens = createLens(canvas, [HOME.yaw, 0.82, 1, 0, 0, wide / 2, high * 0.5, Math.min(0.88 * wide, 0.62 * high)]);

  const men = menOf(START).map((man) => {
    const [x, z] = spotOf(man.square, false);
    return { man, body: bodyAt(man.kind, [x, 0.01, z], spinOf(UP, (TURNED[man.kind] ?? 0) + (man.white ? 0 : Math.PI))) };
  });
  const world = createWorld();
  const army = TROOPS.chess.flatMap(({ sort, white, cell }) => (sort in FEET ? [{ shape: sort as keyof typeof FEET, white, cell }] : []));
  const feet = new Float32Array(LAND.width * LAND.height);
  for (const { shape, cell } of army) feet[cell] = FEET[shape] * SCALE;
  feet[cellOf('a1')] = FEET.k * SCALE;

  let story = -BEFORE * PACE;
  let [water, tremor, time] = [20, 0, 0];
  const told = new Set<string>();
  const once = (name: string, act: () => void): void => {
    if (told.has(name)) return;
    told.add(name);
    act();
  };

  const advance = (dt: number): void => {
    time += dt;
    water += dt;
    tremor *= Math.exp(-6 * dt);
    story += dt * PACE;
    const goal =
      story < 0
        ? lens.now
        : story < SLAMS - 0.12
          ? [0.08, 0.62, 1, 0, 0, wide / 2, high * (wide < high ? 0.58 : 0.64), Math.min(0.8 * wide, 0.46 * high)]
          : [0.16, 0.8, 1, 0, 0, wide / 2, high * 0.48, Math.min(0.97 * wide, 0.7 * high)];
    goal.forEach((value, i) => (lens.goal[i] = value));
    lens.quickness = story < SLAMS - 0.12 ? 6 : 5;
    lens.steer(dt);
    if (story < 0) return;
    once('burst', () => {
      const bodies = men.map(({ body }) => body);
      scatter(bodies, 7);
      world.bodies.push(...bodies);
      flipSound('whoosh');
    });
    if (story > SLAMS) {
      once('slam', () => {
        flipSound('slam');
        shake([50, 30, 25]);
        tremor = 0.8;
      });
    }
    world.fence = story < 0.45 ? 'none' : story < SLAMS ? 'comes' : 'lies';
    for (const hit of world.step(dt * PACE)) knock(hit);
  };

  const paint = (): void => {
    const pose = boardAt(story);
    const [board, sea, tilt] = [placeOfBoard(pose), placeOfSea(pose), spinOfBoard(pose)];
    const over = after(tilt, spinOf([1, 0, 0], Math.PI));
    const figures: Figure[] = men.map(({ man: { kind, white }, body }) => ({ shape: kind, white, at: footOf(body), spin: body.spin, size: SCALE }));
    for (const { shape, white, cell } of army) {
      const [x, z] = middleOf(LAND, cell);
      figures.push({ shape, white, at: taken(sea, [x, floorOf(cell), z]), spin: after(over, spinOf(UP, (AT_SEA[shape] ?? 0) + (white ? 0 : Math.PI))), size: SCALE, cut: TABLE });
    }
    const shift = tremor * 9;
    lens.focus(shift * Math.sin(time * 71), shift * Math.sin(time * 83 + 1));
    const { things, hulls } = harbourAt(parts, GROWN, water);
    const [mx, my, mz] = taken(board, [0, 0, 0]);
    scene.draw({
      matrix: lens.matrix,
      eye: lens.eye,
      sights: lens.sights,
      figures,
      black: false,
      board: pose,
      reach: { side: 6.2, far: 10.5, near: 10.5, high: mix(9.8, 3, ease((story - SLAMS) / 1.6)) },
      table: 1,
      holes: new Array<number>(12).fill(0),
      slot: [0, 0, 0, 0],
      seam: story < 0 ? 0 : Math.exp(-story * 1.6),
      beam: [mx, my, mz, 0],
      beamTone: [1, 1, 1],
      pool: [0, 0, 0, 1],
      feet: story > 0 ? [] : men.flatMap(({ man }) => [...spotOf(man.square, false), FEET[man.kind] * SCALE]),
      sea: { time: water, swell: slosh(story), things, feet, hulls },
    });
  };

  // The chip finishes its programs, and draws one small picture that nobody sees.
  while (!signal.aborted && !(scene.ready() && scene.seaReady())) await new Promise((done) => setTimeout(done, 50));
  if (signal.aborted) return undefined;
  paint();

  return (shown) => new Promise<void>((done, fail) => {
    fit(canvas, Math.min(DENSEST, window.devicePixelRatio));
    let [before, began] = [0, 0];
    const tick = (at: number): void => {
      if (signal.aborted) return done();
      try {
        // The first pictures of a scene may take longer: the time begins with the second one.
        for (let left = before === 0 ? 0 : Math.min(at - before, 50) / 1000; left > 1e-5; left -= SLICE) advance(Math.min(left, SLICE));
        paint();
      } catch (error) {
        return fail(error instanceof Error ? error : new Error(String(error)));
      }
      if (before === 0) {
        shown();
        began = at;
      }
      before = at;
      if (story > SLAMS + AFTER || at - began > LONGEST * 1000) done();
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}
