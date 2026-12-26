// The pieces as real things: thrown up, they turn over in the air, hit the table, knock against each
// other, roll and come to rest. Only numbers: the same start gives the same fall, so it can be tested.
//
// A body is a stick through the middle of its mass with balls on it: a ring of small ones at the foot,
// and what is widest above it. Balls against the table are exact; two pieces meet with a few big balls.

import type { Piece } from '../../ui/piece3d/pieces.ts';
import type { Vec } from '../../ui/piece3d/shape.ts';
import { after, cross, dot, lot, turned, unit, type Spin } from './space.ts';

/** The table, and half of the board with some room around it, in squares. */
export const TABLE = -0.3;
export const BOARD = 4.44;
const FENCE = BOARD + 0.06;
/** As on the board of the trainer: a king is 1.9 high in its own units. */
export const SCALE = 0.72;
/** Half of the foot, and how much the piece is turned to the side: as on the 3D board of the trainer (stage.ts). */
export const FEET: Record<Piece, number> = { p: 0.42, n: 0.45, b: 0.5, r: 0.47, q: 0.55, k: 0.55 };
export const TURNED: Partial<Record<Piece, number>> = { n: 0.5 };

const GRAVITY = 23;
/** Steps in a second. */
const FINE = 240;
const [BOUNCE, GRIP] = [0.34, 0.42];

export type Kind = Piece | 'screw';

interface Ball {
  /** From the middle of the mass, along the axes of the body. */
  at: Vec;
  r: number;
}
interface Make {
  /** How high the middle of the mass is over the foot. */
  middle: number;
  mass: number;
  /** How hard it is to turn: across the axis, and around it. */
  across: number;
  around: number;
  balls: Ball[];
  /** For meeting other bodies. */
  lumps: Ball[];
}

const ring = (y: number, reach: number, r: number, count: number): Ball[] =>
  Array.from({ length: count }, (_, i) => ({ at: [(reach - r) * Math.cos((i / count) * 6.2832), y, (reach - r) * Math.sin((i / count) * 6.2832)] as Vec, r }));

/** The foot, the height, and what is widest up there: how high, how wide. */
const SIZES: Record<Piece, { foot: number; tall: number; wide: [y: number, reach: number]; top: [y: number, r: number] }> = {
  p: { foot: 0.42, tall: 1.05, wide: [0.67, 0.22], top: [0.86, 0.195] },
  n: { foot: 0.45, tall: 1.38, wide: [0.9, 0.3], top: [1.16, 0.2] },
  b: { foot: 0.5, tall: 1.59, wide: [1.05, 0.28], top: [1.5, 0.09] },
  r: { foot: 0.47, tall: 1.15, wide: [1.13, 0.335], top: [1, 0.15] },
  q: { foot: 0.55, tall: 1.67, wide: [1.41, 0.4], top: [1.57, 0.1] },
  k: { foot: 0.55, tall: 1.9, wide: [1.33, 0.38], top: [1.82, 0.08] },
};

function make(kind: Kind): Make {
  if (kind === 'screw') {
    const middle = -0.14;
    const from = (balls: Ball[]): Ball[] => balls.map(({ at, r }) => ({ at: [at[0], at[1] - middle, at[2]], r }));
    return { middle, mass: 0.12, across: 0.0045, around: 0.0016, balls: from([...ring(0.035, 0.25, 0.035, 8), { at: [0, -0.67, 0], r: 0.09 }, { at: [0, 0.07, 0], r: 0.07 }]), lumps: from([{ at: [0, 0, 0], r: 0.2 }]) };
  }
  const { foot, tall, wide, top } = SIZES[kind];
  const middle = tall * 0.34 * SCALE;
  const from = (balls: Ball[]): Ball[] => balls.map(({ at, r }) => ({ at: [at[0] * SCALE, at[1] * SCALE - middle, at[2] * SCALE], r: r * SCALE }));
  const mass = foot * foot * tall * 4;
  const [thick, long] = [foot * 0.72 * SCALE, tall * SCALE];
  return {
    middle,
    mass,
    across: (mass * (3 * thick * thick + long * long)) / 12,
    around: (mass * thick * thick) / 2,
    balls: from([...ring(0.03, foot, 0.03, 12), ...ring(wide[0], wide[1], 0.05, 8), { at: [0, top[0], 0], r: top[1] }]),
    lumps: from([{ at: [0, 0.26, 0], r: foot * 0.86 }, { at: [0, wide[0], 0], r: Math.max(wide[1], 0.2) }]),
  };
}
const MAKES = new Map<Kind, Make>();
const makeOf = (kind: Kind): Make => {
  const known = MAKES.get(kind) ?? make(kind);
  MAKES.set(kind, known);
  return known;
};

export interface Body {
  kind: Kind;
  /** The middle of its mass. */
  at: Vec;
  spin: Spin;
  speed: Vec;
  /** How it turns: the axis, as long as radians in a second. */
  whirl: Vec;
  /** For so many seconds it has hardly moved. */
  calm: number;
  asleep: boolean;
}

/** The foot of a body: where a picture puts the shape. */
export function footOf({ kind, at, spin }: Body): Vec {
  const down = turned(spin, [0, -makeOf(kind).middle, 0]);
  return [at[0] + down[0], at[1] + down[1], at[2] + down[2]];
}

/** A body that stands with its foot at a place. */
export function bodyAt(kind: Kind, foot: Readonly<Vec>, spin: Readonly<Spin>): Body {
  const up = turned(spin, [0, makeOf(kind).middle, 0]);
  return { kind, at: [foot[0] + up[0], foot[1] + up[1], foot[2] + up[2]], spin: [...spin], speed: [0, 0, 0], whirl: [0, 0, 0], calm: 0, asleep: false };
}

/** Something was hit: how hard, and by what. */
export interface Hit {
  kind: Kind;
  hard: number;
  at: Vec;
  /** Against another piece, not against the table. */
  piece: boolean;
}

/** What the board does to those who are near it. */
export type Fence =
  /** Nothing. */
  | 'none'
  /** It comes down: the air drives everybody from under it. */
  | 'comes'
  /** It lies there: nobody gets in, and the sea spits out who has fallen into it. */
  | 'lies';

export function throwSpeed(from: Readonly<Vec>, to: Readonly<Vec>, seconds: number): Vec {
  return [(to[0] - from[0]) / seconds, (to[1] - from[1]) / seconds + (GRAVITY * seconds) / 2, (to[2] - from[2]) / seconds];
}

/**
 * Throws everything on the board up and off it: those of the near half come down in front of it, the
 * others behind it. There a phone held upright has room, beside the board it has none.
 */
export function scatter(bodies: readonly Body[], seed: number): void {
  const random = lot(seed);
  for (const body of bodies) {
    const [x, , z] = body.at;
    const front = z > -0.6;
    const to: Vec = [x * 0.86 + 1.5 * (random() - 0.5), TABLE + 0.3, front ? 5.5 + 3 * random() + 0.12 * z : -5.7 - 3.6 * random()];
    const seconds = 0.86 + 0.44 * random();
    body.speed = throwSpeed(body.at, to, seconds);
    // It turns over the way it flies, more or less.
    const tumble = (front ? 1 : -1) * (3.5 + 6 * random());
    body.whirl = [tumble, 5 * (random() - 0.5), 5 * (random() - 0.5)];
    body.asleep = false;
    body.calm = 0;
  }
}

export interface World {
  bodies: Body[];
  fence: Fence;
  /** Goes on by so many seconds, and tells what was hit. */
  step(seconds: number): Hit[];
  /** Whether everything lies still. */
  readonly still: boolean;
}

export function createWorld(bodies: Body[] = []): World {
  let left = 0;
  const heard = new Map<Body, number>();
  let clock = 0;

  /** A push at a place, `arm` from the middle of the mass. */
  const push = (body: Body, { mass, across, around }: Make, arm: Vec, by: Vec): void => {
    for (const k of [0, 1, 2] as const) body.speed[k] += by[k] / mass;
    const twist = cross(arm, by);
    const axis = turned(body.spin, [0, 1, 0]);
    const along = dot(axis, twist) * (1 / around - 1 / across);
    for (const k of [0, 1, 2] as const) body.whirl[k] += twist[k] / across + axis[k] * along;
  };
  /** How little the body gives way at a place in a direction. */
  const yields = (body: Body, { mass, across, around }: Make, arm: Vec, way: Vec): number => {
    const twist = cross(arm, way);
    const along = dot(turned(body.spin, [0, 1, 0]), twist);
    return 1 / mass + dot(twist, twist) / across + along * along * (1 / around - 1 / across);
  };
  const speedAt = (body: Body, arm: Vec): Vec => {
    const by = cross(body.whirl, arm);
    return [body.speed[0] + by[0], body.speed[1] + by[1], body.speed[2] + by[2]];
  };

  /** A ball has gone into something that does not move. */
  const meet = (body: Body, own: Make, arm: Vec, normal: Vec, bounce: number): number => {
    const speed = speedAt(body, arm);
    const into = dot(speed, normal);
    if (into >= 0) return 0;
    const much = (-(1 + (into < -1.2 ? bounce : 0)) * into) / yields(body, own, arm, normal);
    push(body, own, arm, [normal[0] * much, normal[1] * much, normal[2] * much]);
    // It rubs, but it does not push back more than it was pressed.
    const now = speedAt(body, arm);
    const straight = dot(now, normal);
    const slide: Vec = [now[0] - normal[0] * straight, now[1] - normal[1] * straight, now[2] - normal[2] * straight];
    const fast = Math.hypot(...slide);
    if (fast > 1e-4) {
      const way: Vec = [slide[0] / fast, slide[1] / fast, slide[2] / fast];
      const rub = -Math.min(GRIP * much, fast / yields(body, own, arm, way));
      push(body, own, arm, [way[0] * rub, way[1] * rub, way[2] * rub]);
    }
    return -into;
  };

  const tell = (hits: Hit[], body: Body, hard: number, piece: boolean): void => {
    if (hard < 1.1 || clock - (heard.get(body) ?? -1) < 0.07) return;
    heard.set(body, clock);
    hits.push({ kind: body.kind, hard, at: [...body.at], piece });
  };

  const world: World = {
    bodies,
    fence: 'none',
    get still() {
      return world.bodies.every(({ asleep }) => asleep);
    },
    step(seconds) {
      const hits: Hit[] = [];
      left = Math.min(left + seconds, 0.1);
      const dt = 1 / FINE;
      for (; left >= dt; left -= dt) {
        clock += dt;
        for (const body of world.bodies) {
          const [ax, az] = [Math.abs(body.at[0]), Math.abs(body.at[2])];
          const over = Math.max(ax, az) < FENCE + 0.3;
          if (over && world.fence !== 'none') body.asleep = false;
          if (body.asleep) continue;
          const own = makeOf(body.kind);
          body.speed[1] -= GRAVITY * dt;
          if (over && world.fence !== 'none') {
            // Out over the nearest edge in front or behind; there it is seen.
            const side = body.at[2] >= 0 ? 1 : -1;
            const gust = (world.fence === 'comes' ? 34 : 26) * dt;
            body.speed[2] += side * gust;
          }
          for (const k of [0, 1, 2] as const) body.at[k] += body.speed[k] * dt;
          const { whirl, spin } = body;
          const by = after([whirl[0] * dt * 0.5, whirl[1] * dt * 0.5, whirl[2] * dt * 0.5, 0], spin);
          body.spin = unit([spin[0] + by[0], spin[1] + by[1], spin[2] + by[2], spin[3] + by[3]]);

          let [deepest, hardest, touches] = [0, 0, false];
          let out = 0;
          for (const { at, r } of own.balls) {
            const arm = turned(body.spin, at);
            const [x, y, z] = [body.at[0] + arm[0], body.at[1] + arm[1], body.at[2] + arm[2]];
            const deep = TABLE + r - y;
            if (deep > 0) {
              touches = true;
              deepest = Math.max(deepest, deep);
              hardest = Math.max(hardest, meet(body, own, [arm[0], arm[1] - r, arm[2]], [0, 1, 0], BOUNCE));
            }
            // The board that lies there is a wall in front and behind; who is over it falls on the sea.
            if (world.fence === 'lies' && Math.abs(x) < FENCE && Math.abs(z) < FENCE + r && y < 0.05) {
              const side = body.at[2] >= 0 ? 1 : -1;
              if (Math.abs(body.at[2]) > FENCE - 0.5 && y < -0.02) {
                out = Math.max(out, FENCE + r - Math.abs(z));
                meet(body, own, arm, [0, 0, side], 0.2);
              } else {
                deepest = Math.max(deepest, 0.05 + r - y);
                meet(body, own, [arm[0], arm[1] - r, arm[2]], [0, 1, 0], 0.1);
              }
            }
          }
          body.at[1] += deepest * 0.5;
          if (out > 0) body.at[2] += (body.at[2] >= 0 ? 1 : -1) * Math.min(out, 0.06);
          if (touches) {
            // The cloth of the table takes the swing out of what rolls.
            const [slow, less] = [Math.exp(-1.1 * dt), Math.exp(-2.8 * dt)];
            for (const k of [0, 1, 2] as const) {
              body.speed[k] *= slow;
              body.whirl[k] *= less;
            }
          }
          tell(hits, body, hardest, false);
          const quiet = touches && Math.hypot(...body.speed) < 0.3 && Math.hypot(...body.whirl) < 0.75;
          body.calm = quiet ? body.calm + dt : 0;
          if (body.calm > 0.2) {
            body.asleep = true;
            body.speed = [0, 0, 0];
            body.whirl = [0, 0, 0];
          }
        }
        // Those who meet push each other away.
        for (let i = 0; i < world.bodies.length; i++) {
          const a = world.bodies[i] as Body;
          for (let j = i + 1; j < world.bodies.length; j++) {
            const b = world.bodies[j] as Body;
            if (a.asleep && b.asleep) continue;
            if (Math.abs(a.at[0] - b.at[0]) > 1.6 || Math.abs(a.at[2] - b.at[2]) > 1.6 || Math.abs(a.at[1] - b.at[1]) > 1.6) continue;
            const [mine, other] = [makeOf(a.kind), makeOf(b.kind)];
            for (const one of mine.lumps) {
              for (const two of other.lumps) {
                const [p, q] = [turned(a.spin, one.at), turned(b.spin, two.at)];
                const off: Vec = [a.at[0] + p[0] - b.at[0] - q[0], a.at[1] + p[1] - b.at[1] - q[1], a.at[2] + p[2] - b.at[2] - q[2]];
                const far = Math.hypot(...off);
                const deep = one.r + two.r - far;
                if (deep <= 0 || far < 1e-5) continue;
                const n: Vec = [off[0] / far, off[1] / far, off[2] / far];
                const [armA, armB]: [Vec, Vec] = [[p[0] - n[0] * one.r, p[1] - n[1] * one.r, p[2] - n[2] * one.r], [q[0] + n[0] * two.r, q[1] + n[1] * two.r, q[2] + n[2] * two.r]];
                const [va, vb] = [speedAt(a, armA), speedAt(b, armB)];
                const into = dot(va, n) - dot(vb, n);
                const share = 0.25 * deep;
                for (const k of [0, 1, 2] as const) {
                  a.at[k] += n[k] * share;
                  b.at[k] -= n[k] * share;
                }
                if (into >= 0) continue;
                const much = (-1.3 * into) / (yields(a, mine, armA, n) + yields(b, other, armB, n));
                push(a, mine, armA, [n[0] * much, n[1] * much, n[2] * much]);
                push(b, other, armB, [-n[0] * much, -n[1] * much, -n[2] * much]);
                if (into < -0.4) {
                  a.asleep = b.asleep = false;
                  a.calm = b.calm = 0;
                }
                tell(hits, a, -into, true);
              }
            }
          }
        }
      }
      return hits;
    },
  };
  return world;
}
