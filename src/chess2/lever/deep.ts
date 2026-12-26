// The lever under the king of the 3D board: a part of its scene, with the same light and shadows. The king
// falls over the edge of his foot, those who stand in his way hop aside, and a square of the board opens.

import type { Square } from 'chess.js';
import { spotOf, type Man } from '../../ui/board3d/men.ts';
import type { Figure } from '../../ui/board3d/scene.ts';
import type { Act, Stage } from '../../ui/board3d/stage.ts';
import type { Look } from '../../ui/piece3d/renderer.ts';
import { ball, join, lathe, loft, madeOf, type Shape, type Vec, type Vertex } from '../../ui/piece3d/shape.ts';
import type { Body, Point } from './king.ts';
import { angleOf } from './picture.ts';
import { hopOf, STANDS, tilted, type Pose } from './times.ts';

/* The shapes */

const [WELL, LEVER, LID] = [1, 2, 3];
/** The floor of the opening is so deep under the board. */
const DEEP = 0.27;
/** From the joint, which lies on the floor, to the middle of the ball, in squares. */
const TALL = 1.32;
const BALL = 0.2;
const THICK = 0.05;

/** A flat piece with four corners, counter-clockwise seen from where it looks. Less light comes to what is deep. */
const sheet = (corners: Vec[], up: Vec): Shape => ({
  vertices: corners.map((at): Vertex => ({ at, up, light: at[1] < 0 ? 0.6 : 0.9 })),
  triangles: [0, 1, 2, 0, 2, 3],
});

function well(): Shape {
  const [h, y] = [0.5, -DEEP];
  const walls = [0, 1, 2, 3].map((quarter): Shape => {
    const turn = ([x, up, z]: Vec): Vec => [[x, up, z], [z, up, -x], [-x, up, -z], [-z, up, x]][quarter] as Vec;
    return sheet(([[-h, 0, -h], [-h, y, -h], [h, y, -h], [h, 0, -h]] as Vec[]).map(turn), turn([0, 0, 1]));
  });
  const floor = sheet([[-h, y, h], [h, y, h], [h, y, -h], [-h, y, -h]], [0, 1, 0]);
  return madeOf(WELL, join(floor, ...walls));
}

const shaft = (): Shape =>
  madeOf(
    LEVER,
    lathe(
      `M0 -.05L.07 -.05L.07 .06L.05 .08L.045 ${TALL - 0.38}L.075 ${TALL - 0.36}L.08 ${TALL - 0.24}L.06 ${TALL - 0.2}L.06 ${TALL - BALL}${ball(TALL, BALL).replace(/^M[^C]*/, '')}`,
      40,
      0.06,
    ),
  );

/** It lies in the square; its hinge is at 0, and it reaches to the player. */
function lid(): Shape {
  const line = (inset: number, y: number): Vec[] => [[0.5 - inset, y, 1 - inset], [0.5 - inset, y, inset], [inset - 0.5, y, inset], [inset - 0.5, y, 1 - inset]];
  const up = (points: Vec[], normal: Vec): Shape => ({
    vertices: points.map((at) => ({ at, up: normal, light: 1 })),
    triangles: normal[1] > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2],
  });
  const walls = loft([line(0.004, -THICK), line(0.004, -0.006), line(0.01, 0)].map((points) => ({ points, light: 1 })));
  return madeOf(LID, join(up(line(0.01, 0), [0, 1, 0]), up(line(0.004, -THICK), [0, -1, 0]), walls));
}

/** What they are made of. The lines of the plate are those of the drawing in picture.ts. */
const CODE = `
/** Whether the lid belongs to a dark square. */
uniform float dark;
void brass(inout Surface s, float worn) {
  s = Surface(vec3(.05, .026, .006), mix(vec3(.92, .64, .27), vec3(.8, .5, .19), worn), s.up, 0., .2, 0.);
}
void iron(inout Surface s, float worn) {
  s = Surface(vec3(.016, .017, .021) * (.7 + .6 * worn), vec3(.17, .175, .2), s.up, 0., .5, 0.);
}
float boxed(vec2 p, vec2 size, float corner) {
  vec2 q = abs(p) - size + corner;
  return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - corner;
}
void adorn(inout Surface s) {
  float worn = noise(wood * 21.);
  if (stuff == ${WELL}) {
    iron(s, worn);
    if (straight.y < .5) return;
    vec2 p = wood.xz, corner = abs(p) - .3;
    float fine = fwidth(p.x) + fwidth(p.y), rim = boxed(p, vec2(.4), .07);
    if (rim > 0.) return;
    brass(s, worn);
    // The edge of the plate is round, and so is the edge of the slot.
    float slot = boxed(p, vec2(.075, .29), .075), screw = length(corner);
    vec2 away = normalize(p + 1e-4);
    s.up = normalize(s.up + vec3(away.x, 0, away.y) * .8 * smoothstep(-.03, 0., rim) - vec3(sign(p.x), 0, 0) * .7 * smoothstep(.03, 0., slot));
    // One line at the far end, two at the near one.
    float lines = p.y < 0. ? abs(p.x - .2) : abs(abs(p.x - .2) - .025);
    float ink = smoothstep(.011 + fine, .011 - fine, max(lines, (abs(abs(p.y) - .15) - .06) * .9));
    float cut = smoothstep(.011 + fine, .011 - fine, abs(corner.x * .8 + corner.y * .6)) * step(screw, .03);
    float dug = max(max(ink, cut), smoothstep(fine, -fine, abs(screw - .036) - .005));
    s.base *= 1. - .8 * dug;
    s.metal *= 1. - .85 * dug;
    if (slot < 0.) s = Surface(vec3(.002), vec3(0), s.up, 0., 1., 0.);
  } else if (stuff == ${LEVER}) {
    // What has not come out yet is not seen under the board.
    if (place.y < ${(-DEEP).toFixed(3)}) discard;
    if (wood.y > ${(TALL - BALL).toFixed(3)} && length(wood - vec3(0, ${TALL}, 0)) < ${(BALL + 0.01).toFixed(3)}) {
      s.base = vec3(.075, .016, .4);
      s.lacquer = 1.6;
    } else if (wood.y > ${(TALL - 0.39).toFixed(3)}) brass(s, worn);
    else s = Surface(vec3(.03), vec3(.62, .66, .72), s.up, 0., .13, 0.);
  } else if (stuff == ${LID}) {
    if (straight.y < -.5) {
      iron(s, worn);
      vec2 p = vec2(wood.x, wood.z - .5), rivet = abs(abs(p) - vec2(.41));
      float frame = max(abs(p.x), abs(p.y));
      if (frame > .37) brass(s, worn);
      s.up = normalize(s.up + vec3(sign(p.x), 0, sign(p.y)) * .5 * smoothstep(.012, 0., abs(frame - .37)));
      float head = length(rivet);
      if (head < .035) s.up = normalize(s.up + vec3(sign(abs(p.x) - .41) * rivet.x, 0, sign(abs(p.y) - .41) * rivet.y) * 24.);
    } else {
      float rough, grain = plank(vec3(wood.x, wood.z, wood.y) * .8 + 2.3, rough);
      s.base = mix(mix(vec3(.43, .275, .135), vec3(.31, .18, .078), grain), mix(vec3(.152, .061, .023), vec3(.085, .031, .012), grain), dark);
      s.lacquer = .4;
    }
  }
}`;

let shapes: Record<string, Shape> | undefined;

/* What is played */

type Flat = readonly [x: number, z: number];
const by = ([x, z]: Flat, much: number): [number, number] => [x * much, z * much];

/** The foot of the king in squares, and the place where he lies at last: his crown is narrower than his foot. */
const FOOT = 0.4;
const LIES = (98 * Math.PI) / 180;
const HEIGHT = 1.37;

export function deepBody(stage: Stage, canvas: HTMLElement, square: Square, black: boolean): Body {
  const at = spotOf(square, black);
  let pose: Pose = STANDS;

  const onPage = (place: Vec): Point => {
    const box = canvas.getBoundingClientRect();
    const [across, down] = stage.seen(place);
    return { x: box.left + across * box.width, y: box.top + down * box.height };
  };
  const SIDES: Flat[] = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  /** The side of the board that lies in this direction of the page. The board may be turned. */
  const towards = (right: number, down: number): Flat => {
    const middle = onPage([at[0], 0, at[1]]);
    const share = ([x, z]: Flat): number => {
      const end = onPage([at[0] + x, 0, at[1] + z]);
      return ((end.x - middle.x) * right + (end.y - middle.y) * down) / Math.hypot(end.x - middle.x, end.y - middle.y);
    };
    return SIDES.reduce((best, one) => (share(one) > share(best) ? one : best));
  };
  const near = towards(0, 1);
  const right = towards(1, 0);

  /** Who stands where the king will lie, and where they go. */
  const makeWay = (men: readonly Man[], figures: Figure[], king: number, aside: Flat): void => {
    const share = Math.min(1, pose.fallen * 1.5);
    if (share === 0) return;
    const places = men.map((man) => spotOf(man.square, black));
    men.forEach((man, i) => {
      const [figure, place] = [figures[i], places[i]];
      if (i === king || man.taken || !figure || !place) return;
      const [x, z] = [place[0] - at[0], place[1] - at[1]];
      const [ahead, across] = [x * aside[0] + z * aside[1], Math.abs(x * near[0] + z * near[1])];
      if (across > 0.5 || ahead < 0.5 || ahead > 2.5) return;
      const isFree = (way: Flat): boolean => !places.some((other) => Math.hypot(other[0] - place[0] - way[0], other[1] - place[1] - way[1]) < 0.5);
      // The nearest one goes to the player, or away when somebody is there; the next one only a little farther.
      const way = ahead > 1.5 ? by(aside, 0.28) : by(near, isFree(near) ? 0.62 : isFree(by(near, -1) as Flat) ? -0.62 : 0.5);
      figure.x += way[0] * share;
      figure.z += way[1] * share;
      figure.y += 0.3 * Math.sin(Math.PI * share);
    });
  };

  const act: Act = {
    shapes: (shapes ??= { 'lever-well': well(), 'lever-shaft': shaft(), 'lever-lid': lid() }),
    look: { name: 'lever', code: CODE, values: { dark: [(at[0] + at[1]) % 2 === 0 ? 0 : 1] }, pictures: {} } satisfies Look,
    play(men, figures) {
      const { fallen, side, hatch, rise, lever, hop } = pose;
      const king = men.findIndex(({ kind, white, taken }) => kind === 'k' && white !== black && !taken);
      const figure = figures[king];
      if (hop !== undefined) figures.forEach((one) => (one.y += hopOf(hop, Math.hypot(one.x - at[0], one.z - at[1])) * 1.6));
      if (figure) {
        const over = tilted(pose, LIES);
        const way = by(right, over < 0 ? -1 : 1);
        const angle = Math.abs(over);
        // He turns over the edge of his foot.
        const slides = FOOT * (1 - Math.cos(angle)) + 0.1 * fallen;
        figure.x += way[0] * slides;
        figure.z += way[1] * slides;
        figure.y += FOOT * Math.sin(angle);
        figure.lean = by(way, angle);
        // The snow falls off, and nobody is chosen or in check any more.
        figure.snow *= 1 - fallen;
        figure.glow *= 1 - fallen;
      }
      makeWay(men, figures, king, by(right, side));
      if (hatch === 0) return undefined;
      const turn = Math.atan2(near[0], near[1]);
      const own = { white: true, size: 1, turn, snow: 0, glow: 0 };
      figures.push(
        { ...own, shape: 'lever-well', x: at[0], y: 0, z: at[1] },
        { ...own, shape: 'lever-lid', x: at[0] - near[0] / 2, y: 0, z: at[1] - near[1] / 2, lean: by(near, -hatch * 1.78) },
      );
      if (rise > 0) figures.push({ ...own, shape: 'lever-shaft', x: at[0], y: -DEEP - (1 - rise) * (TALL + 0.25), z: at[1], lean: by(near, angleOf(lever)) });
      return at;
    },
  };

  /** A layer for the fingers only: the camera stays where it is. */
  const over = document.createElement('div');
  over.className = 'lever-stage';
  const knobAt = (lever: number): Vec => {
    const [up, ahead] = [Math.cos(angleOf(lever)) * TALL, Math.sin(angleOf(lever)) * TALL];
    return [at[0] + near[0] * ahead, up - DEEP, at[1] + near[1] * ahead];
  };
  return {
    king: () => {
      const [foot, head] = [onPage([at[0], 0, at[1]]), onPage([at[0], HEIGHT, at[1]])];
      const beside = onPage([at[0] + right[0], 0, at[1] + right[1]]);
      return { foot, head, size: Math.hypot(beside.x - foot.x, beside.y - foot.y) };
    },
    ready: stage.act(act),
    over,
    knob: (lever) => onPage(knobAt(lever)),
    joint: () => onPage([at[0], -DEEP, at[1]]),
    room: (side) => Math.max(Math.abs(at[0] + right[0] * side), Math.abs(at[1] + right[1] * side)) < 4,
    show(next) {
      pose = next;
      stage.renew();
    },
    free() {
      over.remove();
      void stage.act(undefined);
    },
  };
}
