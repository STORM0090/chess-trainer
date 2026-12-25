// Brings the 3D sea map to life: time, touches, moves, the demonstration. It draws as long as somebody
// looks at it, calmly when nothing happens, and falls asleep when nobody has touched it for long.

import { between, groundOf, kept, pinched, rayAt, turned, viewOf, type Camera, type Ray } from '../../ui/board3d/camera.ts';
import { PIECES, shapeOf, type Piece } from '../../ui/piece3d/pieces.ts';
import type { Vec } from '../../ui/piece3d/shape.ts';
import { watchSize } from '../../ui/watch-size.ts';
import { baseOf, cellOf, decorOf, floorOf, FOG, LAND, movesOf, nameOf, SCRIPT, TROOPS, type Man, type Sort, type Step, type TroopName } from './diorama.ts';
import { createPicture, type Picture, type Puff, type Thing } from './picture.ts';
import { loadProps } from './props.ts';
import { MARK } from './shaders.ts';
import { mixed, STYLES, type Style, type StyleName } from './styles.ts';
import { cellAt, isWet, middleOf, mountainsOf, WATER } from './terrain.ts';
import { VARIATIONS, variationShape } from './variations.ts';

export type ShowState = 'ready' | 'unsupported' | 'failed';

export interface ShowEvents {
  tell(state: ShowState): void;
  /** Whether the demonstration runs. */
  playing(on: boolean): void;
  /** Pictures in a second and how fine they are, about once in a second. */
  speed(frames: number, dense: number): void;
  /** Who is chosen now. */
  chosen(sort: Sort | undefined): void;
  /** The demonstration needs the chess pieces, and calls them itself. */
  troop(name: TroopName): void;
}

export interface Show {
  style(name: StyleName): void;
  play(on: boolean): void;
  /** Who stands on the map. */
  troop(name: TroopName): void;
  /** Lets the fog come back or go away. */
  fog(on: boolean): void;
  home(): void;
  close(): void;
}

export const START: Camera = { yaw: 0.22, pitch: 0.84, zoom: 1, x: 0, z: 0 };

/** As on the board of the trainer. */
const SCALE = 0.7;
const FEET = { p: 0.42, n: 0.45, b: 0.5, r: 0.47, q: 0.55, k: 0.55, ship: 0 };
/** Heights, for the touch. */
const TALL = { p: 0.75, n: 1, b: 1.1, r: 0.85, q: 1.2, k: 1.32, ship: 1 };
/** What stands on top of a variation, for the touch. */
const TALLER = 0.16;
/** Horses show their side. A bird that sits on a bishop shows it a little. */
const TURN: Partial<Record<Piece | 'ship', number>> = { n: 1.15 };
const TAP_PX = 9;
const DENSEST = 2.25;
const STYLE_MS = 900;
const HOME_MS = 500;
/** Not more pictures in a second than this, and fewer when nothing but the wind moves. */
const [LIVELY_MS, QUIET_MS] = [1000 / 60, 1000 / 30];
/** After this time without a touch it draws fewer pictures, and then none. */
const [REST_MS, SLEEP_MS] = [12_000, 150_000];
const LOST_MS = 2500;

interface Flight {
  man: Man;
  from: number;
  to: number;
  at: number;
  long: number;
  /** Who is hit. */
  prey: Man | undefined;
  landed: boolean;
}
interface Fallen {
  man: Man;
  at: number;
  /** The way of the blow. */
  way: [number, number];
}
interface Dust {
  at: Vec;
  speed: Vec;
  born: number;
  long: number;
  size: number;
  colour: Vec;
  strength: number;
}

const within = (value: number, low: number, high: number): number => Math.min(high, Math.max(low, value));
const ease = (share: number): number => share * share * (3 - 2 * share);

export function openShow(canvas: HTMLCanvasElement, first: StyleName, events: ShowEvents): Show {
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  const closing = new AbortController();
  const { signal } = closing;
  const decor = decorOf();
  let picture: Picture | undefined;
  let ready = false;
  let broken = false;
  let props: Awaited<ReturnType<typeof loadProps>> | undefined;
  let shapes: [Sort, Awaited<ReturnType<typeof shapeOf>>][] = [];

  let camera = kept(START);
  let going: { from: Camera; at: number } | undefined;
  let look: Style = STYLES[first];
  let turning: { from: Style; to: Style; at: number } | undefined;

  let troop: TroopName = 'chess';
  let men: Man[] = TROOPS[troop].map((one) => ({ ...one }));
  let flight: Flight | undefined;
  let fallen: Fallen[] = [];
  let dust: Dust[] = [];
  let last: [number, number] | undefined;
  let chosen: { id: number; at: number } | undefined;
  const choose = (man: Man | undefined, now = 0): void => {
    chosen = man && { id: man.id, at: now };
    events.chosen(man?.sort);
  };
  /** Where the ships look; after a voyage they stay as they came. */
  const headings = new Map(TROOPS.chess.filter(({ sort }) => sort === 'ship').map(({ id, white }) => [id, white ? 0.55 : Math.PI + 0.7]));
  const anchored = new Map(headings);
  /** Every piece goes back to its place. */
  let returning: { at: number; from: Map<number, number> } | undefined;

  const { width, height, kinds } = LAND;
  const count = width * height;
  const veil = new Float32Array(count);
  let hidden = new Set(FOG.map(cellOf));
  for (const cell of hidden) veil[cell] = 1;
  let veiled = true;
  const veiledDecor = decor.things.filter(({ x, z }) => hidden.has(cellAt(LAND, x, z)));

  let playing = false;
  let step = 0;
  let pause = 0;
  let frame = 0;
  let touched = performance.now();
  let clock = 0;
  let before = 0;
  /** The time of the picture stands still while it sleeps. */
  let time = 20;
  let dense = Math.min(DENSEST, window.devicePixelRatio);
  let [frames, since, slow] = [0, 0, 0];

  const aspect = (): number => (canvas.height > 0 ? canvas.width / canvas.height : 1);
  const swellAt = (x: number, z: number): number =>
    look.swell * (Math.sin(x * 2.1 + z * 1.3 + time * 1.1) + Math.sin(z * 2.4 - x * 1.2 + time * 1.4) + 0.6 * Math.sin(x * 3.7 + z * 0.6 - time * 1.9));

  /* What happens */

  const puff = (at: Vec, many: number, colour: Vec, wide: number, now: number, up = 0.35): void => {
    if (calm.matches) return;
    for (let i = 0; i < many; i++) {
      const angle = (i / many) * 6.283 + Math.random();
      const speed = 0.35 + 0.5 * Math.random();
      dust.push({
        at: [at[0] + wide * Math.cos(angle), at[1] + 0.03, at[2] + wide * Math.sin(angle)],
        speed: [speed * Math.cos(angle), up * (0.4 + Math.random()), speed * Math.sin(angle)],
        born: now,
        long: 420 + 380 * Math.random(),
        size: 0.06 + 0.06 * Math.random(),
        colour,
        strength: 0.5,
      });
    }
  };

  const go = (man: Man, to: number, now: number): void => {
    const [[x, z], [tx, tz]] = [middleOf(LAND, man.cell), middleOf(LAND, to)];
    const far = Math.hypot(tx - x, tz - z);
    const long = calm.matches ? 1 : man.sort === 'ship' ? 700 + 420 * far : 380 + 95 * far;
    flight = { man, from: man.cell, to, at: now, long, prey: men.find((one) => one.cell === to), landed: false };
    last = [man.cell, to];
    choose(undefined);
  };

  const reset = (now: number): void => {
    const from = new Map(men.map((one) => [one.id, one.cell]));
    men = TROOPS[troop].map((one) => ({ ...one }));
    returning = { at: now, from };
    fallen = [];
    last = undefined;
    flight = undefined;
    choose(undefined);
    hidden = new Set(veiled ? FOG.map(cellOf) : []);
  };

  const direct = (now: number): void => {
    if (!playing || flight || returning || now < pause) return;
    const next: Step | undefined = SCRIPT[step];
    if (!next) {
      step = 0;
      pause = now + 900;
      reset(now);
      return;
    }
    step++;
    if ('wait' in next) pause = now + next.wait;
    else if ('clear' in next) {
      for (const name of next.clear) hidden.delete(cellOf(name));
      pause = now + 1200;
    } else {
      const man = men.find((one) => one.cell === cellOf(next.move));
      if (man) go(man, cellOf(next.to), now);
      pause = now + 250;
    }
  };

  /** Hands over what stands where at this moment. */
  const arrange = (now: number): { things: Thing[]; feet: Float32Array; marks: Uint8Array; walking: number[]; hulls: number[] } => {
    const things: Thing[] = [];
    const feet = new Float32Array(count);
    const marks = new Uint8Array(count);
    const walking: number[] = [];
    const hulls: number[] = [];
    const add = (man: Man, x: number, y: number, z: number, more: Partial<Thing> = {}, sailing = 0, way?: number): void => {
      const cell = cellAt(LAND, x, z);
      if (cell >= 0 && (veil[cell] ?? 0) > 0.55) return;
      const { sort, white, id } = man;
      if (sort === 'ship') {
        const turn = way ?? headings.get(id) ?? 0;
        const [bow, side] = [
          [Math.sin(turn), Math.cos(turn)],
          [Math.cos(turn), -Math.sin(turn)],
        ] as [[number, number], [number, number]];
        // The ship lies on the swell: its bow and its sides are at different heights.
        const at = (along: number, across: number): number => swellAt(x + bow[0] * along + side[0] * across, z + bow[1] * along + side[1] * across);
        const [nod, roll] = [(at(0.4, 0) - at(-0.4, 0)) * 1.6, (at(0, 0.25) - at(0, -0.25)) * 2.2 + 0.035 * Math.sin(time * 0.9 + id)];
        const tip: [number, number] = [-bow[0] * nod - side[0] * roll, -bow[1] * nod - side[1] * roll];
        things.push({ shape: white ? 'ship' : 'pirate', x, y: WATER - 0.03 + swellAt(x, z) * 1.3 + y, z, size: 1, turn, white, seed: id / 20, tip, ...more });
        if (hulls.length < 16) hulls.push(x, z, bow[0] * (1 + sailing), bow[1] * (1 + sailing));
        return;
      }
      const turn = (white ? 0 : Math.PI) + (TURN[baseOf(sort)] ?? 0);
      things.push({ shape: sort, x, y, z, size: SCALE, turn, white, seed: id / 20, ...more });
    };

    // What stands in the fog comes out of it with the land.
    for (const thing of veiledDecor) {
      const fog = veil[cellAt(LAND, thing.x, thing.z)] ?? 0;
      if (fog < 0.6) things.push(fog > 0 ? { ...thing, gone: fog / 0.6 } : thing);
    }
    if (last) for (const cell of last) marks[cell] = (marks[cell] ?? 0) | MARK.last;
    const picked = chosen && men.find(({ id }) => id === chosen?.id);
    if (picked) {
      marks[picked.cell] = (marks[picked.cell] ?? 0) | MARK.chosen;
      for (const cell of movesOf(men, picked)) marks[cell] = (marks[cell] ?? 0) | (men.some((one) => one.cell === cell) ? MARK.prize : MARK.target);
    }

    const back = returning ? within((now - returning.at) / 900, 0, 1) : 1;
    for (const man of men) {
      if (flight?.man === man) continue;
      const [x, z] = middleOf(LAND, man.cell);
      const y = floorOf(man.cell);
      const start = returning?.from.get(man.id);
      if (returning && back < 1 && start === undefined) {
        // It was taken before: it comes together again.
        add(man, x, y, z, { gone: 1 - back });
        continue;
      }
      if (returning && back < 1 && start !== undefined && start !== man.cell) {
        const [sx, sz] = middleOf(LAND, start);
        const share = ease(back);
        const lift = man.sort === 'ship' ? 0 : 0.7 * 4 * share * (1 - share);
        const [was, home] = [headings.get(man.id) ?? 0, anchored.get(man.id) ?? 0];
        add(man, sx + (x - sx) * share, floorOf(start) + (y - floorOf(start)) * share + lift, sz + (z - sz) * share, {}, 0, was + (home - was) * share);
        continue;
      }
      const own = picked === man ? ease(within((now - (chosen?.at ?? 0)) / 130, 0, 1)) : 0;
      if (man.sort !== 'ship' && own === 0) feet[man.cell] = FEET[baseOf(man.sort)] * SCALE;
      add(man, x, (man.sort === 'ship' ? 0 : y) + 0.11 * own, z, { glow: own });
    }
    if (returning && back >= 1) {
      returning = undefined;
      for (const [id, way] of anchored) headings.set(id, way);
    }

    if (flight) {
      const { man, from, to, at, long, prey } = flight;
      const [[x, z], [tx, tz]] = [middleOf(LAND, from), middleOf(LAND, to)];
      const share = within((now - at) / long, 0, 1);
      const far = Math.hypot(tx - x, tz - z);
      const way: [number, number] = [(tx - x) / far, (tz - z) / far];
      if (man.sort === 'ship') {
        // It gathers way and loses it again; the one that is hit goes down before the bow gets there.
        const gone = ease(share);
        const turn = Math.atan2(way[0], way[1]);
        const start = headings.get(man.id) ?? 0;
        const near = Math.atan2(Math.sin(turn - start), Math.cos(turn - start));
        const swing = start + near * ease(Math.min(1, share * 2.5));
        if (share >= 1) headings.set(man.id, swing);
        add(man, x + (tx - x) * gone, 0, z + (tz - z) * gone, {}, 4 * share * (1 - share), swing);
        if (prey && gone > 0.62 && men.includes(prey)) strike(prey, way, now);
      } else {
        const gone = ease(share) * 0.35 + share * 0.65;
        const high = (baseOf(man.sort) === 'n' ? 0.62 : 0.4) + 0.05 * far;
        const [px, pz] = [x + (tx - x) * gone, z + (tz - z) * gone];
        const [low, end] = [floorOf(from), floorOf(to)];
        // It leans into the jump and straightens before it lands.
        const lean = 0.34 * Math.sin(share * 6.283) * (prey ? 1.5 : 1);
        add(man, px, low + (end - low) * gone + high * 4 * gone * (1 - gone), pz, { tip: [way[0] * lean, way[1] * lean] });
        walking.push(px, pz, FEET[baseOf(man.sort)] * SCALE * (1 - 0.7 * 4 * gone * (1 - gone)));
        if (prey && gone > 0.8 && men.includes(prey)) strike(prey, way, now);
      }
      if (share >= 1) {
        man.cell = to;
        const wet = isWet(kinds[to] ?? 0);
        if (man.sort !== 'ship') puff([tx, floorOf(to), tz], prey ? 14 : 9, wet ? [0.55, 0.45, 0.33] : dustOf(), 0.2, now);
        flight = undefined;
        if (man.sort !== 'ship') feet[to] = FEET[baseOf(man.sort)] * SCALE;
        landedAt = { id: man.id, at: now, way };
        const [dx, dz] = middleOf(LAND, to);
        if (man.sort !== 'ship') walking.push(dx, dz, FEET[baseOf(man.sort)] * SCALE);
      }
    }
    // After the landing it rocks once.
    if (landedAt) {
      const since_ = (now - landedAt.at) / 300;
      const thing = things.find(({ seed, shape }) => seed === (landedAt?.id ?? 0) / 20 && shape !== 'ship' && shape !== 'pirate');
      if (since_ >= 1 || calm.matches) landedAt = undefined;
      else if (thing) {
        const rock = -0.085 * Math.sin(since_ * 6.283) * (1 - since_);
        thing.tip = [landedAt.way[0] * rock, landedAt.way[1] * rock];
      }
    }

    fallen = fallen.filter(({ at }) => now - at < 1900 && !calm.matches);
    for (const { man, at, way } of fallen) {
      const passed = now - at;
      const [x, z] = middleOf(LAND, man.cell);
      const push = 1 - Math.exp(-passed / 170);
      const gone = within((passed - 900) / 900, 0, 1);
      if (man.sort === 'ship') {
        // It heels over and goes down by the bow.
        const down = ease(within(passed / 1700, 0, 1));
        add(man, x + way[0] * 0.18 * push, -0.85 * down * down, z + way[1] * 0.18 * push, { tip: [way[0] * 0.75 * down + 0.4 * down, way[1] * 0.75 * down], glow: -0.35 * (1 - down) });
        continue;
      }
      // It tips over, falls faster and faster, and jumps once when it hits the ground.
      const fall = within(passed / 430, 0, 1);
      const bounce = passed > 430 ? 0.16 * Math.exp(-(passed - 430) / 130) * Math.abs(Math.sin((passed - 430) / 62)) : 0;
      const angle = 1.5 * fall * fall - bounce;
      const foot = FEET[baseOf(man.sort)] * SCALE;
      add(man, x + way[0] * 0.42 * push, floorOf(man.cell) + foot * 0.55 * Math.sin(angle), z + way[1] * 0.42 * push, {
        tip: [way[0] * angle, way[1] * angle],
        gone,
        glow: -0.5 * Math.exp(-passed / 220),
      });
    }
    while (walking.length < 9) walking.push(0);
    while (hulls.length < 16) hulls.push(0);
    return { things, feet, marks, walking: walking.slice(0, 9), hulls: hulls.slice(0, 16) };
  };
  let landedAt: { id: number; at: number; way: [number, number] } | undefined;
  const dustOf = (): Vec => [0.62 * Math.sqrt(look.sand[0] * 1.6), 0.58 * Math.sqrt(look.sand[1] * 1.8), 0.5 * Math.sqrt(look.sand[2] * 2)];
  const strike = (prey: Man, way: [number, number], now: number): void => {
    men = men.filter((one) => one !== prey);
    fallen.push({ man: prey, at: now, way });
    const [x, z] = middleOf(LAND, prey.cell);
    if (prey.sort === 'ship') puff([x, WATER, z], 26, [0.85, 0.92, 0.95], 0.18, now, 1.3);
    else puff([x, floorOf(prey.cell) + 0.3, z], 12, [0.95, 0.85, 0.6], 0.05, now, 0.7);
  };

  const fly = (now: number, seconds: number): Puff[] => {
    dust = dust.filter(({ born, long }) => now - born < long);
    return dust.map((one) => {
      const share = (now - one.born) / one.long;
      one.speed[1] -= 1.4 * seconds;
      for (const k of [0, 1, 2] as const) {
        one.speed[k] *= Math.exp(-2.2 * seconds);
        one.at[k] += one.speed[k] * seconds;
      }
      one.at[1] = Math.max(one.at[1], WATER);
      return { at: one.at, size: one.size * (1 + 1.6 * share), colour: one.colour, strength: one.strength * (1 - share) };
    });
  };

  /** Small lights at the gates and on the ships, when it gets dark. */
  const lanterns = (things: readonly Thing[]): Puff[] => {
    if (look.lamps < 0.02) return [];
    const ships = things.filter(({ shape }) => shape === 'ship' || shape === 'pirate');
    const places: Vec[] = [
      ...decor.lamps.filter(([x, , z]) => (veil[cellAt(LAND, x, z)] ?? 0) < 0.4),
      ...ships.map(({ x, y, z, turn }): Vec => [x - 0.3 * Math.sin(turn), y + 0.42, z - 0.3 * Math.cos(turn)]),
    ];
    return places.flatMap((at, i) => {
      const flicker = look.lamps * (0.86 + 0.14 * Math.sin(time * 7 + i * 2.1) * Math.sin(time * 4.3 + i));
      return [
        { at, size: 0.34, colour: [1, 0.55, 0.18] as Vec, strength: 0.4 * flicker },
        { at, size: 0.05, colour: [1, 0.93, 0.66] as Vec, strength: flicker },
      ];
    });
  };

  /* Time */

  /** Whether the chip has made all that a picture needs. When it refuses something, there will be none. */
  const able = (): boolean => {
    try {
      return picture?.ready() ?? false;
    } catch (error) {
      ready = false;
      broken = true;
      give('failed', error);
      return false;
    }
  };

  const tick = (now: number): void => {
    frame = 0;
    if (!picture || !ready || signal.aborted) return;
    if (!able()) return broken ? undefined : wake();
    const quiet = !playing && !flight && !returning && !turning && !going && fallen.length === 0 && dust.length === 0 && now - touched > 1500;
    if (!playing && now - touched > SLEEP_MS) {
      rest();
      return;
    }
    const least = quiet && now - touched > REST_MS ? QUIET_MS : LIVELY_MS;
    // A screen of 120 pictures in a second gets every second one.
    if (now - clock < least - 4) return wake();
    const passed = Math.min(100, now - clock);
    clock = now;
    if (!calm.matches) time += passed / 1000;

    if (going) {
      const share = calm.matches ? 1 : within((now - going.at) / HOME_MS, 0, 1);
      camera = between(going.from, START, ease(share));
      if (share >= 1) going = undefined;
    }
    if (turning) {
      const share = calm.matches ? 1 : within((now - turning.at) / STYLE_MS, 0, 1);
      look = share >= 1 ? turning.to : mixed(turning.from, turning.to, ease(share));
      if (share >= 1) turning = undefined;
    }
    direct(now);
    let changed = before === 0;
    for (let cell = 0; cell < count; cell++) {
      const [is, wanted] = [veil[cell] ?? 0, hidden.has(cell) ? 1 : 0];
      if (is === wanted) continue;
      veil[cell] = calm.matches ? wanted : is < wanted ? Math.min(1, is + passed / 1300) : Math.max(0, is - passed / 1300);
      changed = true;
    }
    if (changed) picture.fog(veil);
    before = 1;
    const { things, feet, marks, walking, hulls } = arrange(now);
    picture.draw(things, { view: viewOf(camera, aspect()), style: { ...look }, time, feet, marks, walking, hulls, puffs: [...lanterns(things), ...fly(now, passed / 1000)] });

    measure(now, passed, least);
    if (calm.matches && !flight && !returning && !turning && !going && !changed && !playing) rest();
    else wake();
  };

  /** Nothing moves any more. The browser tests wait for that, and learn where everything stands. */
  const rest = (): void => {
    canvas.dataset.rest = JSON.stringify({ camera, men: men.map(({ sort, white, cell }) => `${white ? 'w' : 'b'} ${sort} ${nameOf(cell)}`) });
  };

  /** Counts pictures, and makes them coarser when the phone does not keep up. */
  const measure = (now: number, passed: number, least: number): void => {
    frames++;
    if (passed > least * 1.35 && passed < 100) slow++;
    if (since === 0) since = now;
    if (now - since < 1000) return;
    events.speed(Math.round((frames * 1000) / (now - since)), Math.round(dense * 100) / 100);
    if (slow > frames * 0.45 && dense > 1) {
      dense = Math.max(1, dense * 0.86);
      resize();
    }
    [frames, since, slow] = [0, now, 0];
  };

  const wake = (): void => {
    if (frame !== 0 || signal.aborted) return;
    delete canvas.dataset.rest;
    frame = requestAnimationFrame(tick);
  };
  const stir = (): void => {
    touched = performance.now();
    wake();
  };

  const resize = (): void => {
    const [wide, high] = [Math.round(canvas.clientWidth * dense), Math.round(canvas.clientHeight * dense)];
    if (wide === 0 || high === 0 || (wide === canvas.width && high === canvas.height)) return;
    canvas.width = wide;
    canvas.height = high;
    wake();
  };

  /* Fingers */

  interface Finger {
    x: number;
    y: number;
  }
  const fingers = new Map<number, Finger>();
  let down: Finger | undefined;
  const inPicture = ({ x, y }: Finger): [number, number] => {
    const box = canvas.getBoundingClientRect();
    return [(x - box.left) / box.width, (y - box.top) / box.height];
  };
  /** The nearest piece that a line of sight goes through. */
  const manAt = ({ from, way }: Ray): Man | undefined => {
    let best: { man: Man; far: number } | undefined;
    for (const man of men) {
      if ((veil[man.cell] ?? 0) > 0.5) continue;
      const [x, z] = middleOf(LAND, man.cell);
      const low = floorOf(man.cell);
      const base = baseOf(man.sort);
      const tall = TALL[base] + (base === man.sort ? 0 : TALLER);
      for (let i = 0; i <= 6; i++) {
        const at: Vec = [x, low + (tall * i) / 6, z];
        const off = at.map((value, k) => value - (from[k] ?? 0)) as Vec;
        const [long, along] = [Math.hypot(...way), off[0] * way[0] + off[1] * way[1] + off[2] * way[2]];
        const far = along / long;
        const beside = Math.sqrt(Math.max(0, off[0] ** 2 + off[1] ** 2 + off[2] ** 2 - far * far));
        const wide = man.sort === 'ship' ? 0.34 : 0.27 - 0.1 * (i / 6);
        if (beside < wide && (!best || far < best.far)) best = { man, far };
      }
    }
    return best?.man;
  };
  const tap = (finger: Finger): void => {
    if (!ready || flight || returning) return;
    const now = performance.now();
    if (playing) return stop();
    const ray = rayAt(viewOf(camera, aspect()), ...inPicture(finger));
    const picked = chosen && men.find(({ id }) => id === chosen?.id);
    const ground = groundOf(ray);
    const cell = ground ? cellAt(LAND, ...ground) : -1;
    const man = manAt(ray);
    if (picked) {
      const moves = movesOf(men, picked);
      const goal = man && moves.includes(man.cell) ? man.cell : moves.includes(cell) ? cell : -1;
      if (goal >= 0) return go(picked, goal, now);
    }
    const next = man ?? men.find((one) => one.cell === cell && (veil[cell] ?? 0) < 0.5);
    choose(next !== picked ? next : undefined, now);
  };
  const listen = <Name extends keyof HTMLElementEventMap>(name: Name, react: (event: HTMLElementEventMap[Name]) => void, passive = true): void =>
    canvas.addEventListener(name, react as EventListener, { signal, passive });
  listen('pointerdown', (event) => {
    if (event.button !== 0 || fingers.size === 2) return;
    canvas.setPointerCapture(event.pointerId);
    fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    down = fingers.size === 1 ? { x: event.clientX, y: event.clientY } : undefined;
    stir();
  });
  listen('pointermove', (event) => {
    const was = fingers.get(event.pointerId);
    if (!was) return;
    const now = { x: event.clientX, y: event.clientY };
    if (down && Math.hypot(now.x - down.x, now.y - down.y) < TAP_PX) return;
    const start = down ?? was;
    down = undefined;
    going = undefined;
    const other = [...fingers].find(([id]) => id !== event.pointerId)?.[1];
    fingers.set(event.pointerId, now);
    if (other) {
      const [far, near] = [was, now].map((finger) => Math.max(20, Math.hypot(finger.x - other.x, finger.y - other.y))) as [number, number];
      const [from, to] = [was, now].map((finger) => inPicture({ x: (finger.x + other.x) / 2, y: (finger.y + other.y) / 2 })) as [[number, number], [number, number]];
      camera = pinched(camera, aspect(), near / far, from, to);
    } else camera = turned(camera, (now.x - start.x) / canvas.clientWidth, (now.y - start.y) / canvas.clientWidth);
    stir();
  });
  const release = (event: PointerEvent, counts: boolean): void => {
    if (!fingers.delete(event.pointerId)) return;
    if (counts && down) tap(down);
    down = undefined;
    stir();
  };
  listen('pointerup', (event) => release(event, true));
  listen('pointercancel', (event) => release(event, false));
  listen(
    'wheel',
    (event) => {
      event.preventDefault();
      const place = inPicture({ x: event.clientX, y: event.clientY });
      camera = pinched(camera, aspect(), Math.exp(-event.deltaY * (event.ctrlKey ? 0.01 : 0.0016)), place, place);
      going = undefined;
      stir();
    },
    false,
  );

  /* The graphics chip */

  const give = (state: ShowState, error?: unknown): void => {
    if (signal.aborted) return;
    if (error !== undefined) console.error(error);
    events.tell(state);
  };
  const build = (): boolean => {
    picture = createPicture(canvas, LAND);
    if (!picture || !props) return false;
    for (const [name, shape] of shapes) picture.shape(name, shape);
    for (const [name, shape] of props) picture.shape(name, shape);
    picture.shape('mountains', mountainsOf(LAND));
    picture.settle([...decor.things.filter((thing) => !veiledDecor.includes(thing)), { shape: 'mountains', x: 0, y: 0, z: 0, size: 1, turn: 0, white: true, seed: 0 }], decor.posts);
    before = 0;
    return true;
  };
  let waiting: ReturnType<typeof setTimeout> | undefined;
  canvas.addEventListener(
    'webglcontextlost',
    (event) => {
      event.preventDefault();
      const wait = (): void => {
        waiting = setTimeout(() => (document.hidden ? wait() : give('failed', 'The 3D map was lost')), LOST_MS);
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
      try {
        build();
        stir();
      } catch (error) {
        give('failed', error);
      }
    },
    { signal },
  );
  calm.addEventListener('change', wake, { signal });
  document.addEventListener('visibilitychange', () => !document.hidden && stir(), { signal });

  const stop = (): void => {
    if (!playing) return;
    playing = false;
    events.playing(false);
  };

  watchSize(canvas, resize, signal);
  Promise.all([
    loadProps(),
    ...PIECES.map(async (name) => [name, await shapeOf(name, 'board')] as [Sort, Awaited<ReturnType<typeof shapeOf>>]),
    ...VARIATIONS.map(async (name) => [name, await variationShape(name)] as [Sort, Awaited<ReturnType<typeof shapeOf>>]),
  ])
    .then(async ([models, ...pieces]) => {
      props = models;
      shapes = pieces;
      if (signal.aborted) return;
      if (!build()) return give('unsupported');
      while (!able()) {
        if (signal.aborted || broken) return;
        await new Promise((done) => setTimeout(done, 16));
      }
      ready = true;
      give('ready');
      stir();
    })
    .catch((error: unknown) => give('failed', error));

  return {
    style(name) {
      turning = { from: look, to: STYLES[name], at: performance.now() };
      stir();
    },
    play(on) {
      if (on === playing) return;
      if (on) {
        if (troop !== 'chess') events.troop((troop = 'chess'));
        reset(performance.now());
        step = 0;
        pause = performance.now() + 900;
        playing = true;
        events.playing(true);
      } else stop();
      stir();
    },
    troop(name) {
      if (name === troop) return;
      stop();
      troop = name;
      reset(performance.now());
      stir();
    },
    fog(on) {
      veiled = on;
      hidden = new Set(on ? FOG.map(cellOf) : []);
      stir();
    },
    home() {
      going = { from: camera, at: performance.now() };
      stir();
    },
    close() {
      closing.abort();
      cancelAnimationFrame(frame);
      clearTimeout(waiting);
      picture?.free();
    },
  };
}
