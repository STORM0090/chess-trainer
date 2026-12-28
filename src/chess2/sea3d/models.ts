// Things that no ready-made model shows: pirates, the kraken, shields, shells, ice, what is in a chest.
// They are made with the same tools as the chess pieces, so all of it looks like one set.
// Lengths are those of the pieces: they are drawn at 0.7 of it, if nothing else is said.

import { add, ball, block, join, lathe, madeOf, moved, spun, type Shape, type Vec } from '../../ui/piece3d/shape.ts';
import { STUFF } from '../world/stuff.ts';
import { gold, rolled, stretched, tilted, turnedSmall } from '../world/tools.ts';
import { crystal } from '../world/variations.ts';

const { PI, sin, cos, hypot } = Math;

const around = (count: number, first: number, part: (i: number) => Shape): Shape[] =>
  Array.from({ length: count }, (_, i) => spun(part(i), first + (i / count) * 2 * PI));

/** A round hose along a line of points, thinner and thinner. Its ends are open: the foot is under water, the tip is as thin as a hair. */
function hose(line: readonly { at: Vec; radius: number }[], turns: number): Shape {
  const shape: Shape = { vertices: [], triangles: [] };
  line.forEach(({ at, radius }, k) => {
    const [before, after] = [line[Math.max(0, k - 1)] ?? line[0], line[Math.min(line.length - 1, k + 1)] ?? line[0]] as [{ at: Vec }, { at: Vec }];
    // The line lies in the plane x = 0, so one direction across it is always the same.
    const way = add(after.at, before.at, -1);
    const long = hypot(...way) || 1;
    const over: Vec = [0, -way[2] / long, way[1] / long];
    for (let i = 0; i < turns; i++) {
      const angle = (i / turns) * 2 * PI;
      const up: Vec = [cos(angle), over[1] * sin(angle), over[2] * sin(angle)];
      shape.vertices.push({ at: add(at, up, radius), up, light: 0.7 + 0.3 * Math.min(1, k / 5) });
      if (k + 1 < line.length) {
        const [a, b] = [k * turns + i, k * turns + ((i + 1) % turns)];
        shape.triangles.push(a, a + turns, b, b, a + turns, b + turns);
      }
    }
  });
  return shape;
}

/** A pirate: turned like a pawn, with a hat of three corners and a sabre. */
export function pirate(): Shape {
  const body = lathe(
    'M0 0L.36 0Q.4 0 .4 .04L.4 .1Q.4 .14 .36 .16C.29 .2 .25 .23 .23 .3Q.22 .33 .25 .345L.25 .375Q.2 .39 .185 .45C.165 .56 .2 .68 .245 .745Q.25 .775 .21 .785L.12 .8Q.1 .81 .1 .84L.1 .9',
    44,
    0.06,
  );
  const head = turnedSmall(ball(0.95, 0.165), 32);
  const belt = gold(turnedSmall('M.175 .5L.205 .505Q.215 .53 .208 .555L.18 .56', 32));
  // The brim turns up on three sides.
  const brim = madeOf(
    STUFF.coal,
    join(...around(3, PI / 2, () => moved(tilted(block('M.25 -.05Q.24 .1 0 .15Q-.24 .1 -.25 -.05L.25 -.05', [0, 0], 0.022, 0.01), 0.42), [0, 1.07, -0.135]))),
  );
  const crown = madeOf(STUFF.coal, turnedSmall('M.19 1.0L.2 1.03Q.19 1.06 .165 1.1C.15 1.19 .09 1.23 0 1.23', 28));
  const lace = gold(turnedSmall('M.165 1.07L.185 1.08L.18 1.1L.16 1.11', 28));
  const blade = madeOf(STUFF.iron, block('M.035 0C.05 .2 .03 .42 -.09 .6C-.05 .42 -.04 .2 -.03 0L.035 0', [0, 0], 0.012, 0.006));
  const hilt = gold(join(moved(turnedSmall('M0 -.12L.022 -.12L.022 0L.07 .005L.07 .025L0 .025', 14), [0, 0, 0])));
  const sabre = moved(rolled(join(blade, hilt), -0.42), [0.3, 0.42, 0.13]);
  return join(body, head, belt, brim, crown, lace, sabre);
}

/** The head of the kraken: a tall mantle, two eyes, and the roots of its arms. It looks towards the player. */
export function krakenHead(): Shape {
  const mantle = madeOf(
    STUFF.flesh,
    tilted(stretched(lathe('M0 -.45L.36 -.45C.44 -.25 .4 -.02 .36 .1C.34 .2 .38 .28 .43 .42C.5 .66 .42 .98 .2 1.2Q.1 1.3 0 1.32', 44, 0.07), [1, 1, 1.1]), -0.16),
  );
  const fin = (side: number): Shape => madeOf(STUFF.flesh, moved(rolled(block('M.04 -.2C.24 -.1 .26 .16 .03 .3Q-.06 .05 .04 -.2', [0, 0], 0.03, 0.02), side > 0 ? 0 : PI), [side * 0.33, 0.95 + (side > 0 ? 0 : 0.1), -0.16]));
  const eye = (side: number): Shape =>
    moved(
      spun(join(madeOf(STUFF.flesh, turnedSmall(ball(0, 0.135), 22)), gold(moved(turnedSmall(ball(0, 0.1), 22), [0, 0.01, 0.065])), madeOf(STUFF.coal, moved(stretched(turnedSmall(ball(0, 0.05), 14), [0.55, 1.3, 1]), [0, 0.01, 0.135]))), side * 0.5),
      [side * 0.27, 0.2, 0.33],
    );
  return join(mantle, fin(1), fin(-1), eye(1), eye(-1));
}

/** An arm of the kraken: it comes straight up and curls away, towards the far side. Pale suckers sit on its inner side. */
export function krakenArm(): Shape {
  const COUNT = 26;
  const line: { at: Vec; radius: number }[] = [];
  let at: Vec = [0, -0.7, 0];
  const suckers: Shape[] = [];
  for (let k = 0; k <= COUNT; k++) {
    const share = k / COUNT;
    const radius = 0.012 + 0.135 * (1 - share) ** 0.85;
    line.push({ at, radius });
    const angle = 4.4 * share ** 2.3 - 0.12;
    const [y, z] = [cos(angle), -sin(angle)];
    if (k > 4 && k < COUNT - 1 && k % 2 === 0) {
      const inner: Vec = [0, z, -y];
      suckers.push(madeOf(STUFF.pale, moved(stretched(turnedSmall(ball(0, 1), 9), [radius * 0.55, radius * 0.4, radius * 0.4]), add(at, inner, radius * 0.92))));
    }
    at = add(at, [0, y, z], (2.45 / COUNT) * (1 - 0.25 * share));
  }
  return join(madeOf(STUFF.flesh, hose(line, 14)), ...suckers);
}

/** The shield that stands before a bastion while it can hold a blow. */
export function shield(): Shape {
  const plate = gold(block('M.3 .3Q.15 .25 0 .34Q-.15 .25 -.3 .3C-.32 .03 -.24 -.23 0 -.4C.24 -.23 .32 .03 .3 .3', [0, 0], 0.035, 0.018));
  const cross = block('M.045 .05L.045 .22L-.045 .22L-.045 .05L-.19 .05L-.19 -.045L-.045 -.045L-.045 -.26L.045 -.26L.045 -.045L.19 -.045L.19 .05L.045 .05', [0, 0], 0.055, 0.012);
  return moved(tilted(join(plate, cross), -0.2), [0, 0.42, 0.5]);
}

/** A ball of iron with a burning fuse. */
export function shell(): Shape {
  return join(
    madeOf(STUFF.coal, lathe(ball(0, 0.2), 36, 0.06)),
    gold(turnedSmall('M.03 .185L.065 .18L.065 .24L0 .245', 16)),
    madeOf(STUFF.lightWood, moved(tilted(turnedSmall('M0 0L.014 0L.012 .1L0 .1', 8), 0.4), [0, 0.23, 0])),
  );
}

/** Ice around the foot of who is frozen. */
export const ice = (): Shape =>
  madeOf(STUFF.ice, join(...around(9, 0.3, (i) => moved(crystal(0.085, i % 3 === 0 ? 0.62 : i % 3 === 1 ? 0.4 : 0.5, -0.3), [0, -0.03, -0.42]))));

/** A splinter of ice that flies, its point ahead (towards the far side). */
export const shard = (): Shape => madeOf(STUFF.ice, moved(tilted(crystal(0.07, 0.42), -PI / 2), [0, 0, 0.2]));

/** A thin ring of gold that lies flat; it grows out of what works a wonder. */
export const ring = (): Shape => gold(lathe('M.955 0Q.955 -.03 1 -.03Q1.04 -.03 1.04 0Q1.04 .03 1 .03Q.955 .03 .955 0', 60, 0.1));

/** One for every turn that an ability still rests. */
export const bead = (): Shape => gold(turnedSmall(ball(0.05, 0.055), 16));

/** What a shell leaves of a tree. */
export const stump = (): Shape =>
  join(
    madeOf(STUFF.coal, turnedSmall('M0 0L.075 0Q.05 .04 .045 .1L.04 .17L.015 .2L0 .15', 9)),
    madeOf(STUFF.coal, moved(rolled(turnedSmall('M0 0L.016 0L.008 .13L0 .13', 6), -0.8), [0.03, 0.09, 0])),
  );

/** Coins, heaped up in the open chest. */
export function coins(): Shape {
  const heap = lathe('M.0 0L.13 0Q.12 .04 .07 .065Q.03 .075 0 .075', 20, 0.05);
  const coin = turnedSmall('M0 0L.026 0L.026 .01L0 .01', 12);
  const lying = Array.from({ length: 16 }, (_, i) => {
    const [angle, far] = [i * 2.4, 0.115 * Math.sqrt(i / 16)];
    return moved(spun(tilted(coin, 0.5 - far * 2), angle), [far * cos(angle), 0.072 - far * 0.45, far * sin(angle)]);
  });
  return gold(join(heap, ...lying));
}

/** The box of a chest and its lid; the lid turns around the edge at its back, which is at 0. */
export function opened(chest: Shape, height: number, back: number): { box: Shape; lid: Shape } {
  const [box, lid]: [number[], number[]] = [[], []];
  for (let i = 0; i < chest.triangles.length; i += 3) {
    const corners = chest.triangles.slice(i, i + 3);
    const middle = corners.reduce((sum, index) => sum + (chest.vertices[index]?.at[1] ?? 0), 0) / 3;
    (middle > height ? lid : box).push(...corners);
  }
  return { box: { vertices: chest.vertices, triangles: box }, lid: moved({ vertices: chest.vertices, triangles: lid }, [0, -height, -back]) };
}

/** Half of a bridge. It goes from its hinge, which is at 0, towards the near side; its feet stay in the water under it. */
export const leaf = (bridge: Shape, foot: number, top: number): Shape => stretched(moved(bridge, [0, foot - top, 0.5]), [1, 1, 0.5]);
