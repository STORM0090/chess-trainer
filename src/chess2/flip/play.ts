// The story of the board that is turned over: screws come out of its corners, the king is the hilt of a
// sword in it, and when the sword is out the board turns over and the sea is on its back. Here are the
// time, the camera and what happens; the numbers of the movements are in times.ts, the fall in bodies.ts.

import { HOME, rayAt, turned as turnedCamera, viewOf, type Camera } from '../../ui/board3d/camera.ts';
import { spotOf, type Man } from '../../ui/board3d/men.ts';
import { PIECES, shapeOf, type Piece } from '../../ui/piece3d/pieces.ts';
import type { Vec } from '../../ui/piece3d/shape.ts';
import { watchSize } from '../../ui/watch-size.ts';
import { cellOf, floorOf, LAND, TROOPS, type Man as Settler } from '../world/diorama.ts';
import type { Thing } from '../world/picture.ts';
import { STYLES } from '../world/styles.ts';
import { middleOf, WATER } from '../world/terrain.ts';
import { bodyAt, createWorld, footOf, SCALE, scatter, TABLE, throwSpeed, type Body } from './bodies.ts';
import { flipSound, knock, shake, soundWork } from './noises.ts';
import { makeSea, pause, type SeaParts } from './parts.ts';
import { createScene, type Figure, type Reach, type Scene } from './scene.ts';
import { after, between, ease, mix, spinOf, taken, within, type Spin } from './space.ts';
import { BLADE, boardAt, drawn, GROWS, grown, growsAt, HALF, JUMP, JUMP_GAP, JUMPS, LIES, pace, PITCH, placeOfBoard, SCREWS, SLAMS, slosh, spinOfBoard, STICKS, swordAt, TURNS, type BoardPose } from './times.ts';

/** `screws`: they are there. `king`: they are out, and the king can be pulled. `flies`: nothing can be touched. `sea`: it is over. */
export type Phase = 'screws' | 'king' | 'flies' | 'sea';

export interface FlipEvents {
  /** The picture of the board is there: the board of the game can go. */
  shown(): void;
  phase(phase: Phase): void;
  /** A screw is out. */
  out(screw: number): void;
  /** Pictures in a second: on the average and in the slowest part of the turn. */
  speed(frames: number, least: number): void;
  failed(error: unknown): void;
}

/** The places for the finger, as far as they are on the page at the moment. */
export interface Handles {
  screws: readonly (HTMLElement | null)[];
  king: HTMLElement | null;
}

export interface Flip {
  /** The game is lost: the men as they stand, and how the board of the game is seen. */
  begin(men: readonly Man[], camera: Camera | null): void;
  /** Somebody has touched it: the room grows dark, and the table is there. */
  wake(): void;
  /** A finger is on a screw, or on none. */
  touch(screw: number | undefined): void;
  /** Turns a screw by so many turns to the left. */
  turn(screw: number, by: number): void;
  /** The finger is on the king, or no longer. */
  hold(on: boolean): void;
  /** So far the finger has gone from where it came down, in points of the page: to the right and up. */
  pull(right: number, up: number): void;
  /** Pulls him out without a finger. */
  draw(): void;
  /** Turns the board as in the game; parts of its width. */
  look(right: number, down: number): void;
  close(): void;
}

/** As on the 3D board of the trainer (stage.ts). */
const FEET: Record<Piece, number> = { p: 0.42, n: 0.45, b: 0.5, r: 0.47, q: 0.55, k: 0.55 };
const TURNED: Partial<Record<Piece, number>> = { n: 0.5 };
/** On the sea map the horses show their side. */
const AT_SEA: Partial<Record<Piece, number>> = { n: 1.15 };
const TALL = 1.9 * SCALE;
const DENSEST = 2.25;
const LOST_MS = 2500;
/** Screws come after the board of the game has fallen silent. */
const SCREWS_AFTER = 0.55;
/** The story goes on in steps of this length at most, so that a slow picture cannot shake it apart. */
const SLICE = 1 / 60;
/** So long the last move of the game may take. */
const MATE_MS = 450;
/** For those who want no movement a picture is drawn only so long after something has happened. */
const CALM_MS = 1300;
const UPRIGHT: Vec = [0, 1, 0];
const GOLD: Vec = [1, 0.7, 0.28];

/** How the camera looks, and the square of the page in which the whole board just fits: its middle and its width. */
type Look = [yaw: number, pitch: number, zoom: number, x: number, z: number, cx: number, cy: number, size: number];

export function openFlip(canvas: HTMLCanvasElement, place: () => DOMRect, handles: () => Handles, events: FlipEvents): Flip {
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  const closing = new AbortController();
  const { signal } = closing;
  let scene: Scene | undefined;
  let parts: SeaParts | undefined;
  let isWet = false;
  let [begun, over, shownOnce] = [false, false, false];
  let phase: Phase = 'screws';
  let awake = false;

  let men: Man[] = [];
  let king: Man | undefined;
  let kingAt: readonly [number, number] = [0, 3.5];
  /** Seconds since the beginning, and since the sword is out. */
  let [time, story] = [0, -1];
  let water = 20;
  let [frame, before] = [0, 0];

  /* What is moved by a finger */

  /** How far each screw is turned, and how far that is seen. */
  const wanted = [0, 0, 0, 0];
  const seen = [0, 0, 0, 0];
  const gone = [false, false, false, false];
  const screwBodies: Body[] = [];
  let allOut = -1;
  /** The screw under the finger; it is remembered for a moment, for whoever takes a new hold of it. */
  let touched: number | undefined;
  let letGo = -1;
  let held = false;
  /** The share of its way that the finger has gone, and the sideways part. */
  let [pulled, aside] = [0, 0];
  let [rise, riseSpeed, leans] = [0, 0, 0];
  let auto = -1;
  /** The board is loose: a knock makes it rock. */
  const rock = { x: 0, z: 0, vx: 0, vz: 0 };
  let jolt = 0;
  let slowest = 999;

  const world = createWorld();
  let flying: { man: Man; body: Body }[] = [];
  /** Those who go on in Chess 2: where to, and since when. */
  let settlers: { man: Man; body: Body; to: Settler; at: number; from?: { foot: Vec; spin: Spin }; landed: boolean }[] = [];
  const told = new Set<string>();
  /** Does something once in a story. */
  const once = (name: string, act: () => void): void => {
    if (told.has(name)) return;
    told.add(name);
    act();
  };

  const castle = middleOf(LAND, cellOf('a1'));
  const seaFeet = new Float32Array(LAND.width * LAND.height);

  /* The camera */

  const now: Look = [HOME.yaw, HOME.pitch, 1, 0, 0, 0, 0, 1];
  const goal: Look = [...now];
  const speed: Look = [0, 0, 0, 0, 0, 0, 0, 0];
  let quickness = 5;
  let tremor = 0;
  /** Width by height of the board in the game: the same view needs the same shape. */
  let shape = 1;

  const aim = (): void => {
    const [wide, high] = [canvas.clientWidth, canvas.clientHeight];
    if (!awake) {
      // It stays with the page when that is scrolled. With the screws it steps back a little, away from
      // the edge of the screen: there a phone takes the finger for its own.
      const box = place();
      [now[5], now[6]] = [goal[5], goal[6]] = [box.left + box.width / 2, box.top + box.height / 2];
      goal[7] = box.width * (time > SCREWS_AFTER ? 0.86 : 1);
      return;
    }
    const set = (camera: Partial<Camera>, cy: number, size: number, quick: number): void => {
      if (camera.yaw !== undefined) goal[0] = camera.yaw;
      if (camera.pitch !== undefined) goal[1] = camera.pitch;
      goal[2] = camera.zoom ?? 1;
      goal[3] = camera.x ?? 0;
      goal[4] = camera.z ?? 0;
      goal[5] = wide / 2;
      goal[6] = high * cy;
      goal[7] = size;
      quickness = quick;
    };
    if (phase === 'screws') {
      // It leans over to the screw under the finger.
      const [x, z] = (touched !== undefined && SCREWS[touched]) || [0, 0];
      set(x ? { zoom: 1.32, x: x * 0.25, z: z * 0.25 } : {}, 0.46, Math.min(0.84 * wide, 0.66 * high), touched === undefined ? 8 : 5);
    } else if (phase === 'king') set({ yaw: 0, pitch: 0.54, zoom: 1.95, x: kingAt[0] * 0.8, z: kingAt[1] * 0.62 }, 0.6, Math.min(0.92 * wide, 0.66 * high), 3.4);
    else if (story > STICKS - 0.7 && story < STICKS + 0.5) set({ yaw: 0.1, pitch: 0.66, x: -0.7 }, 0.52, Math.min(0.9 * wide, 0.56 * high), 3);
    else if (story < STICKS) set({ yaw: 0.1, pitch: 0.6 }, wide < high ? 0.6 : 0.68, Math.min(0.8 * wide, 0.46 * high), story < 0.3 ? 9 : 4.5);
    else if (!told.has('looked')) set({ yaw: 0.2, pitch: 0.8 }, 0.45, Math.min(0.97 * wide, 0.7 * high), 2.4);
  };
  const steer = (dt: number): void => {
    for (let i = 0; i < 8; i++) {
      // The way of a door closer: as fast as it goes without swinging.
      const [off, turn] = [(now[i] ?? 0) - (goal[i] ?? 0), Math.exp(-quickness * dt)];
      const push = (speed[i] ?? 0) + off * quickness;
      now[i] = (goal[i] ?? 0) + (off + push * dt) * turn;
      speed[i] = ((speed[i] ?? 0) - push * quickness * dt) * turn;
    }
  };

  let matrix: number[] = [];
  let eye: Vec = [0, 1, 0];
  let sights: number[] = [];
  /** The view of the 3D board of the trainer, spread over the whole page. */
  const look = (): void => {
    const [yaw, pitch, zoom, x, z, cx, cy, size] = now;
    const view = viewOf({ yaw, pitch, zoom, x, z }, shape);
    const [wide, high, tall] = [canvas.clientWidth, canvas.clientHeight, size / shape];
    const [sx, sy] = [size / wide, tall / high];
    const shift = tremor * 9;
    const [dx, dy] = [(2 * (cx + shift * Math.sin(time * 71))) / wide - 1, 1 - (2 * (cy + shift * Math.sin(time * 83 + 1))) / high];
    const away = Math.hypot(view.eye[0], view.eye[1], view.eye[2]);
    const [near, far] = [Math.max(0.5, away - 17), away + 30];
    const [deep, start] = [(far + near) / (far - near), (-2 * far * near) / (far - near)];
    matrix = [0, 1, 2, 3].flatMap((column) => {
      const [a = 0, b = 0, , w = 0] = view.matrix.slice(column * 4, column * 4 + 4);
      return [a * sx + w * dx, b * sy + w * dy, deep * w + (column === 3 ? start : 0), w];
    });
    eye = view.eye;
    const ray = (px: number, py: number): Vec => rayAt(view, (px - cx) / size + 0.5, (py - cy) / tall + 0.5).way;
    const [middle, right, top] = [ray(wide / 2, high / 2), ray(wide, high / 2), ray(wide / 2, 0)];
    sights = [...middle, ...right.map((value, k) => value - (middle[k] ?? 0)), ...top.map((value, k) => value - (middle[k] ?? 0))];
  };
  /** Where a place of the room is on the page. */
  const onPage = ([x, y, z]: Vec): [number, number] => {
    const row = (k: number): number => (matrix[k] ?? 0) * x + (matrix[k + 4] ?? 0) * y + (matrix[k + 8] ?? 0) * z + (matrix[k + 12] ?? 0);
    return [(row(0) / row(3) / 2 + 0.5) * canvas.clientWidth, (0.5 - row(1) / row(3) / 2) * canvas.clientHeight];
  };

  /* What happens */

  const go = (next: Phase): void => {
    phase = next;
    stir();
    events.phase(next);
  };
  const release = (i: number): void => {
    gone[i] = true;
    if (touched === i) [touched, letGo] = [undefined, -1];
    const [x, z] = SCREWS[i] ?? [0, 0];
    const body = bodyAt('screw', [x, (TURNS[i] ?? 1) * PITCH, z], spinOf(UPRIGHT, 2 * Math.PI * (seen[i] ?? 0)));
    const to: Vec = [x * 0.72, TABLE + 0.2, z > 0 ? 6 + 0.5 * i : -6.2 - 0.4 * i];
    body.speed = throwSpeed(body.at, to, 0.78);
    body.whirl = [Math.sign(z) * 9, 11, -4 * Math.sign(x)];
    world.bodies.push(body);
    screwBodies.push(body);
    if (calm.matches) for (let k = 0; k < 240; k++) world.step(1 / 60);
    // The corner is loose.
    rock.vx += Math.sign(z) * 0.32;
    rock.vz -= Math.sign(x) * 0.32;
    jolt = Math.max(jolt, 0.7);
    flipSound('pop');
    shake(26);
    events.out(i);
    if (gone.every(Boolean)) allOut = time;
  };

  const burst = (): void => {
    if (!king) return;
    story = 0;
    held = false;
    go('flies');
    flipSound('free');
    shake([40, 30, 90]);
    flying = men
      .filter((man) => man !== king)
      .map((man) => {
        const [x, z] = spotOf(man.square, false);
        return { man, body: bodyAt(man.kind, [x, 0.01, z], turnOf(man)) };
      });
    const bodies = flying.map(({ body }) => body);
    scatter(bodies, 7);
    world.bodies.push(...bodies);
    // Whoever has a place on the sea map will go there; the nearest of his kind.
    const free = [...flying];
    settlers = TROOPS.chess
      .filter(({ sort, white }) => sort !== 'ship' && !(sort === 'k' && white))
      .flatMap((to, i) => {
        const index = free.findIndex(({ man }) => man.kind === to.sort && man.white === to.white);
        const [one] = index < 0 ? [] : free.splice(index, 1);
        return one ? [{ ...one, to, at: JUMPS + i * JUMP_GAP, landed: false }] : [];
      });
  };
  const turnOf = ({ kind, white }: Man): Spin => spinOf(UPRIGHT, (TURNED[kind] ?? 0) + (white ? 0 : Math.PI));

  /** Everything is over at once, for those who want no movement. */
  const leap = (): void => {
    burst();
    for (let t = 0; t < 5; t += 1 / 60) {
      world.fence = t < 0.5 ? 'none' : t < SLAMS ? 'comes' : 'lies';
      world.step(1 / 60);
    }
    for (const name of ['screws', 'whoosh', 'slam', 'returns', 'stick', 'grow']) told.add(name);
    flipSound('slam');
    story = JUMPS + 20;
    aim();
    goal.forEach((value, i) => (now[i] = value));
  };

  /* One picture */

  const tell = (hits: ReturnType<typeof world.step>): void => {
    for (const hit of hits) {
      knock(hit);
      if (hit.hard > 5 && hit.kind !== 'screw') tremor = Math.max(tremor, 0.1);
    }
  };

  const advance = (dt: number): void => {
    time += dt;
    if (!calm.matches) water += dt;
    aim();
    if (calm.matches && awake) goal.forEach((value, i) => (now[i] = value));
    if (letGo >= 0 && time - letGo > 0.8) [touched, letGo] = [undefined, -1];
    steer(dt);
    tremor *= Math.exp(-6 * dt);
    jolt *= Math.exp(-7 * dt);
    // The board rocks on what is under it.
    for (const [at, way] of [['x', 'vx'], ['z', 'vz']] as const) {
      rock[way] += (-420 * rock[at] - 9 * rock[way]) * dt;
      rock[at] += rock[way] * dt;
    }

    if (time > SCREWS_AFTER) once('screws', () => flipSound('screws'));
    if (story < 0) {
      for (let i = 0; i < 4; i++) {
        if (gone[i]) continue;
        const goes = (wanted[i] ?? 0) - (seen[i] ?? 0);
        seen[i] = (seen[i] ?? 0) + goes * (1 - Math.exp(-26 * dt));
        if ((seen[i] ?? 0) >= (TURNS[i] ?? 1) - 0.01) release(i);
      }
      tell(world.step(dt));
      if (phase === 'screws' && allOut >= 0 && time - allOut > 0.75) {
        go('king');
        flipSound('seam');
        shake(18);
        jolt = 0.8;
      }
      if (phase === 'king') draws(dt);
      return;
    }

    const rate = calm.matches ? 1 : pace(story);
    const was = story;
    story += dt * rate;
    if (story > 0.13) once('whoosh', () => flipSound('whoosh'));
    if (story > SLAMS) {
      once('slam', () => {
        flipSound('slam');
        shake([70, 40, 40]);
        tremor = 1;
      });
    }
    if (story > STICKS - 0.34) once('returns', () => flipSound('returns'));
    if (story > STICKS) {
      once('stick', () => {
        flipSound('stick');
        shake(45);
        tremor = Math.max(tremor, 0.55);
      });
    }
    if (story > STICKS + 0.1) once('grow', () => flipSound('grow'));
    world.fence = story < 0.45 ? 'none' : story < SLAMS ? 'comes' : 'lies';
    tell(world.step(story - was));
    for (const one of settlers) {
      if (one.landed || story < one.at) continue;
      if (!one.from) {
        one.from = { foot: footOf(one.body), spin: [...one.body.spin] };
        world.bodies = world.bodies.filter((body) => body !== one.body);
      }
      if (story < one.at + JUMP) continue;
      one.landed = true;
      seaFeet[one.to.cell] = FEET[one.man.kind] * SCALE;
      if (!calm.matches) knock({ kind: one.man.kind, hard: 2.6, at: one.body.at, piece: false });
    }
    if (story > STICKS + 0.9) seaFeet[cellOf('a1')] = FEET.k * SCALE;
    const end = Math.max(...settlers.map(({ at }) => at + JUMP), JUMPS) + 0.25;
    if (phase === 'flies' && story > end) {
      go('sea');
      told.add('looked');
    }
  };

  /** The king follows the finger, heavy as he is, and falls back when he is let go. */
  const draws = (dt: number): void => {
    if (auto >= 0) {
      auto += dt;
      pulled = ease(auto / 1.1);
      held = auto < 1.2;
    }
    const target = held ? drawn(pulled) * BLADE : 0;
    const [pull, brake] = held ? [190, 24] : [42, 3];
    const was = rise;
    riseSpeed += (pull * (target - rise) - brake * riseSpeed) * dt;
    rise += riseSpeed * dt;
    if (rise < 0) {
      if (riseSpeed < -1.4) {
        flipSound('back');
        shake(20);
        jolt = Math.min(1, -riseSpeed / 9);
        rock.vx += 0.12;
      }
      [rise, riseSpeed] = [0, riseSpeed < -2.2 ? -riseSpeed * 0.22 : 0];
    }
    leans = mix(leans, held ? within(aside, -1, 1) * 0.13 * within(rise / 0.7) : 0, 1 - Math.exp(-9 * dt));
    // He scrapes on the stone.
    const notch = BLADE / 9;
    if (held && Math.floor(rise / notch) > Math.floor(was / notch)) {
      flipSound(Math.floor(rise / notch) % 2 ? 'scrape' : 'scrape2');
      shake(12);
      jolt = Math.max(jolt, 0.34);
    }
    if (pulled >= 1 && rise > BLADE * 0.93) {
      if (calm.matches) leap();
      else burst();
    }
  };

  const boardNow = (): BoardPose => {
    if (story > 0) return boardAt(story);
    const [angle, roll] = [rock.x * 0.05, rock.z * 0.05];
    const breath = phase === 'king' ? 0.02 + 0.012 * Math.sin(time * 2.1) * within(1 - rise) : 0;
    return { ...LIES, angle, roll, lift: 4.44 * (Math.abs(angle) + Math.abs(roll)) + breath * ease((time - allOut - 0.75) / 0.4) };
  };

  /** What stands on the sea map at this moment. */
  const seaThings = (): { things: Thing[]; hulls: number[] } => {
    const things: Thing[] = [];
    const hulls: number[] = [];
    if (!parts) return { things, hulls };
    if (story < STICKS) return { things: [...parts.awash], hulls };
    const farOf = (x: number, z: number): number => Math.hypot(x - castle[0], z - castle[1]);
    for (const thing of parts.things) {
      if (parts.awash.has(thing)) {
        things.push(thing);
        continue;
      }
      const share = grown((story - growsAt(farOf(thing.x, thing.z))) / GROWS);
      if (share > 0) things.push(share === 1 ? thing : { ...thing, size: thing.size * share });
    }
    const hills = ease((story - growsAt(6)) / 0.9);
    if (hills > 0) things.push({ shape: 'mountains', x: 0, y: -1.4 * (1 - hills), z: 0, size: 1, turn: 0, white: true, seed: 0 });
    const high = STYLES.study.swell * slosh(story);
    const swell = (x: number, z: number): number => high * (Math.sin(x * 2.1 + z * 1.3 + water * 1.1) + Math.sin(z * 2.4 - x * 1.2 + water * 1.4) + 0.6 * Math.sin(x * 3.7 + z * 0.6 - water * 1.9));
    for (const { sort, white, cell } of TROOPS.chess) {
      if (sort !== 'ship') continue;
      const [x, z] = middleOf(LAND, cell);
      const up = grown((story - growsAt(farOf(x, z))) / 1);
      if (up <= 0) continue;
      const turn = white ? 0.55 : Math.PI + 0.7;
      const roll = 0.05 * Math.sin(water * 0.9 + x) + (swell(x + 0.3, z) - swell(x - 0.3, z)) * 1.4;
      things.push({ shape: white ? 'ship' : 'pirate', x, y: WATER - 0.03 + swell(x, z) * 1.2 - 1.1 * (1 - up), z, size: 1, turn, white, seed: 0.3, tip: [roll, (swell(x, z + 0.3) - swell(x, z - 0.3)) * 1.2 + 0.3 * (1 - up)] });
      hulls.push(x, z, Math.sin(turn) * within(up), Math.cos(turn) * within(up));
    }
    return { things, hulls };
  };

  const paint = (): void => {
    if (!scene) return;
    const pose = boardNow();
    const [body, tilt] = [placeOfBoard(pose), spinOfBoard(pose)];
    const figures: Figure[] = [];
    const feet: number[] = [];
    const loose = phase === 'king' ? ease((time - allOut - 0.75) / 0.6) : 0;

    if (story < 0) {
      for (const man of men) {
        const [x, z] = spotOf(man.square, false);
        const isKing = man === king;
        // A knock makes them hop, each a little differently.
        const hop = jolt > 0.02 ? 0.09 * jolt * Math.abs(Math.sin(time * 31 + x * 5 + z * 3)) : 0;
        const wobble = isKing && phase === 'king' && !held && !calm.matches ? 0.03 * loose * Math.max(0, Math.sin(time * 2.6)) ** 6 * Math.sin(time * 47) : 0;
        const up = isKing ? rise + 0.05 * loose * (held ? 0 : Math.max(0, Math.sin(time * 2.6)) ** 6) : hop;
        if (up < 0.08) feet.push(x, z, FEET[man.kind] * SCALE * (1 - 6 * Math.min(up, 0.08)));
        const spin = after(tilt, isKing ? after(spinOf([0, 0, 1], -leans + wobble), turnOf(man)) : turnOf(man));
        const at = taken(body, [x, up, z]);
        const red = isKing ? -1 + ease(time / 0.6) : 0;
        figures.push({ shape: man.kind, white: man.white, at, spin, size: SCALE, glow: isKing && phase === 'king' ? loose * (held ? 0.35 : 0.55 + 0.3 * Math.sin(time * 4)) : red });
        if (isKing && phase === 'king') figures.push({ shape: 'blade', white: true, at, spin, size: 1, heat: 0.25 + 0.5 * within(rise / BLADE), cut: taken(body, [x, 0, z])[1] });
      }
    } else {
      const place = swordAt(story, kingAt, castle);
      const heat = Math.max(0.9 * Math.exp(-story * 0.9), 0.35 * Math.exp(-Math.max(0, story - STICKS) * 1.2));
      figures.push({ shape: 'k', white: true, at: place.at, spin: place.spin, size: SCALE, glow: 0.5 * Math.exp(-story * 2) });
      if (place.at[1] > 0.01) figures.push({ shape: 'blade', white: true, at: place.at, spin: place.spin, size: 1, heat, cut: story > STICKS - 0.2 ? 0 : -99 });
      for (const { man, body: own } of flying) {
        const settler = settlers.find((one) => one.body === own);
        if (settler?.from) {
          const share = within((story - settler.at) / JUMP);
          const { foot, spin } = settler.from;
          const [x, z] = middleOf(LAND, settler.to.cell);
          const y = floorOf(settler.to.cell);
          const [gone_, high] = [mix(share, ease(share), 0.4), 1.5 + 0.13 * Math.hypot(x - foot[0], z - foot[2])];
          const upright = spinOf(UPRIGHT, (AT_SEA[man.kind] ?? 0) + (man.white ? 0 : Math.PI));
          figures.push({ shape: man.kind, white: man.white, at: [mix(foot[0], x, gone_), mix(foot[1], y, gone_) + high * 4 * share * (1 - share), mix(foot[2], z, gone_)], spin: between(spin, upright, ease(share * 1.25)), size: SCALE });
        } else figures.push({ shape: man.kind, white: man.white, at: footOf(own), spin: own.spin, size: SCALE });
      }
    }

    /* Screws */
    const holes: number[] = [];
    SCREWS.forEach(([x, z], i) => {
      const comes = calm.matches ? Number(time > SCREWS_AFTER) : within((time - SCREWS_AFTER - 0.16 * i) / 0.75);
      holes.push(x, z, story > 0 ? 1 : ease(comes * 2.2));
      if (gone[i] || comes === 0) return;
      const up = (seen[i] ?? 0) * PITCH - 0.17 * (1 - ease(comes));
      const spin = after(tilt, spinOf(UPRIGHT, 2 * Math.PI * ((seen[i] ?? 0) + 0.8 * ease(comes) + i * 0.13)));
      figures.push({ shape: 'screw', white: true, at: taken(body, [x, up, z]), spin, size: 1, cut: taken(body, [x, -HALF, z])[1] });
    });
    for (const own of screwBodies) figures.push({ shape: 'screw', white: true, at: footOf(own), spin: own.spin, size: 1 });

    /* Light */
    const open = phase === 'king' ? within(rise / 0.12) : 0;
    const fire = story < 0 ? open * (0.5 + 0.9 * within(rise / BLADE) + 0.12 * Math.sin(time * 17)) : 9 * Math.exp(-story * 7);
    const [bx, by, bz] = taken(body, [kingAt[0], 0.32, kingAt[1]]);
    const slot = [kingAt[0], kingAt[1], open > 0 || (story >= 0 && story < 1) ? 0.23 : 0, story < 0 ? open * (0.7 + 0.5 * within(rise / BLADE)) : 3 * Math.exp(-story * 5)];
    const seam = phase === 'king' ? loose * (0.75 + 0.2 * Math.sin(time * 1.9)) : story >= 0 ? Math.exp(-story * 1.6) : 0;
    const reach: Reach =
      story < 0
        ? awake
          ? { side: 6, far: 8.4, near: 8.4, high: phase === 'king' ? 4.4 : 2.4 }
          : { side: 4.55, far: 4.55, near: 4.55, high: 1.7 }
        : { side: 6.2, far: 10.5, near: 10.5, high: mix(9.8, 3, ease((story - SLAMS) / 1.6)) };
    const mood = phase === 'king' ? 0.85 * loose : story < 0 ? 0 : 0.85 * (1 - ease(story / 0.7));
    const { things, hulls } = seaThings();
    scene.draw({
      matrix,
      eye,
      sights,
      figures,
      board: pose,
      reach,
      table,
      holes,
      slot,
      seam,
      beam: [bx, by, bz, fire],
      beamTone: GOLD,
      pool: [mood, kingAt[0], kingAt[1], 3.4],
      feet,
      sea: isWet ? { time: water, swell: slosh(story), things, feet: seaFeet, hulls } : undefined,
    });
  };
  let table = 0;

  /** Puts the places for the finger over what is seen. */
  const reachable = (): void => {
    const box = (element: HTMLElement, x: number, y: number, wide: number, high: number): void => {
      element.style.transform = `translate(${(x - wide / 2).toFixed(1)}px, ${(y - high / 2).toFixed(1)}px)`;
      element.style.width = `${wide.toFixed(1)}px`;
      element.style.height = `${high.toFixed(1)}px`;
    };
    if (phase === 'screws') {
      SCREWS.forEach(([x, z], i) => {
        const element = handles().screws[i];
        // While the page can still be used, they are not in the way of its buttons.
        if (element) box(element, ...onPage([x, 0.1, z]), awake ? 104 : 64, awake ? 104 : 64);
      });
    }
    if (phase === 'king') {
      const [low, top] = [onPage([kingAt[0], rise, kingAt[1]]), onPage([kingAt[0], rise + TALL, kingAt[1]])];
      const wide = Math.abs(onPage([kingAt[0] + 1, 0, kingAt[1]])[0] - onPage([kingAt[0], 0, kingAt[1]])[0]);
      const { king: element } = handles();
      if (element) box(element, (low[0] + top[0]) / 2, (low[1] + top[1]) / 2, Math.max(76, wide * 1.3), Math.abs(low[1] - top[1]) + 44);
    }
  };

  /* Time */

  let dense = Math.min(DENSEST, window.devicePixelRatio);
  let [frames, since, slow] = [0, 0, 0];
  const measure = (at: number, passed: number): void => {
    frames++;
    if (passed > 22) slow++;
    if (since === 0) since = at;
    if (at - since < (story >= 0 && phase === 'flies' ? 400 : 1000)) return;
    const rate = (frames * 1000) / (at - since);
    if (phase === 'flies') slowest = Math.min(slowest, rate);
    if (phase === 'sea') events.speed(Math.round(rate), Math.round(Math.min(slowest, rate)));
    // Not while the board turns: a new size would be a pause of its own.
    if (slow > frames * 0.45 && dense > 1 && phase !== 'flies') {
      dense = Math.max(1, dense * 0.86);
      resize();
    }
    [frames, since, slow] = [0, at, 0];
  };
  const resize = (): void => {
    const [wide, high] = [Math.round(canvas.clientWidth * dense), Math.round(canvas.clientHeight * dense)];
    if (wide === 0 || high === 0 || (wide === canvas.width && high === canvas.height)) return;
    canvas.width = wide;
    canvas.height = high;
    if (begun) stir();
  };

  const fail = (error: unknown): void => {
    if (over || signal.aborted) return;
    over = true;
    console.error(error);
    events.failed(error);
  };
  const tick = (at: number): void => {
    frame = 0;
    if (!scene || signal.aborted || over) return;
    try {
      if (!scene.ready()) return wake();
      if (parts && !isWet) isWet = scene.seaReady();
    } catch (error) {
      return fail(error);
    }
    const whole = at - before;
    const passed = Math.min(calm.matches ? 1000 : 50, whole);
    before = at;
    // Nobody is sent into a sea that is not there yet.
    if (!(phase === 'king' && !isWet && pulled > 0.9)) for (let left = passed / 1000; left > 1e-5; left -= SLICE) advance(Math.min(left, SLICE));
    table = awake ? Math.min(1, table + passed / 700) : 0;
    look();
    paint();
    reachable();
    if (!shownOnce) {
      shownOnce = true;
      events.shown();
    }
    if (whole < 200) measure(at, whole);
    if (!calm.matches || at < until || !isWet) wake();
  };
  let until = 0;
  /** Something has happened: the pictures go on. */
  const stir = (): void => {
    until = performance.now() + CALM_MS;
    if (frame === 0) before = performance.now();
    wake();
  };
  const wake = (): void => {
    if (frame === 0 && begun && !signal.aborted) frame = requestAnimationFrame(tick);
  };

  /* The graphics chip */

  const build = async (): Promise<void> => {
    scene = createScene(canvas);
    if (!scene) throw new Error('No WebGL 2');
    for (const piece of PIECES) {
      scene.shape(piece, await shapeOf(piece, 'board'));
      await pause();
    }
    if (parts) scene.sea(parts);
  };
  let waiting: ReturnType<typeof setTimeout> | undefined;
  canvas.addEventListener(
    'webglcontextlost',
    (event) => {
      event.preventDefault();
      if (signal.aborted) return;
      const wait = (): void => {
        waiting = setTimeout(() => (document.hidden ? wait() : fail('The board was lost')), LOST_MS);
      };
      clearTimeout(waiting);
      wait();
    },
    { signal },
  );
  canvas.addEventListener(
    'webglcontextrestored',
    () => {
      clearTimeout(waiting);
      isWet = false;
      build().then(stir, fail);
    },
    { signal },
  );
  watchSize(canvas, resize, signal);
  /** All that takes long, one thing after the other; the mating move is still on its way when this begins. */
  const prepared = (async (): Promise<void> => {
    await new Promise((done) => setTimeout(done, MATE_MS));
    if (signal.aborted) return;
    await build();
    const made = await makeSea();
    if (signal.aborted) return;
    parts = made;
    scene?.sea(made);
    for (const work of soundWork()) {
      await pause();
      if (signal.aborted) return;
      work();
    }
  })();
  prepared.catch(fail);

  return {
    begin(standing, camera) {
      men = standing.map((man) => ({ ...man }));
      king = men.find(({ kind, white }) => kind === 'k' && white);
      if (king) kingAt = spotOf(king.square, false);
      const { yaw, pitch, zoom, x, z } = camera ?? HOME;
      now.splice(0, 5, yaw, pitch, zoom, x, z);
      goal.splice(0, 5, yaw, pitch, zoom, x, z);
      prepared.then(() => {
        if (signal.aborted || !scene) return;
        const box = place();
        shape = box.width / box.height;
        now[7] = box.width;
        begun = true;
        resize();
        go('screws');
      }, () => undefined);
    },
    wake() {
      awake = true;
      stir();
    },
    touch(screw) {
      if (screw === undefined) letGo = touched === undefined ? -1 : time;
      else [touched, letGo] = [screw, -1];
    },
    turn(screw, by) {
      if (phase !== 'screws' || gone[screw]) return;
      stir();
      const [was, most] = [wanted[screw] ?? 0, TURNS[screw] ?? 1];
      const next = within(was + by, 0, most);
      wanted[screw] = next;
      if (Math.floor(next * 8) === Math.floor(was * 8)) return;
      shake(9);
      if (Math.floor(next * 4) !== Math.floor(was * 4)) flipSound(Math.floor(next * 4) % 2 ? 'creak' : 'creak2');
    },
    hold(on) {
      if (phase !== 'king' || auto >= 0) return;
      stir();
      held = on;
      if (on) flipSound('grab');
      else pulled = 0;
      aside = 0;
    },
    pull(right, up) {
      if (phase !== 'king' || auto >= 0) return;
      stir();
      const [low, top] = [onPage([kingAt[0], 0, kingAt[1]]), onPage([kingAt[0], BLADE, kingAt[1]])];
      // He stays under the finger; on a big screen the arm need not go that far.
      pulled = within(up / within((low[1] - top[1]) * 1.12, 90, 340));
      aside = right / 120;
    },
    draw() {
      if (phase !== 'king' || auto >= 0) return;
      auto = 0;
      stir();
    },
    look(right, down) {
      if (phase === 'flies' || phase === 'king') return;
      stir();
      const [yaw, pitch, zoom, x, z] = goal;
      const next = turnedCamera({ yaw, pitch, zoom, x, z }, right, down);
      // Kept within one turn, or it would come back the long way round.
      now[0] += next.yaw - (yaw - right * Math.PI);
      [goal[0], goal[1]] = [next.yaw, next.pitch];
      quickness = 16;
      told.add('looked');
    },
    close() {
      closing.abort();
      clearTimeout(waiting);
      cancelAnimationFrame(frame);
      scene?.free();
    },
  };
}
