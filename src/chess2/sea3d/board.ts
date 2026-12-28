// A sea map in 3D, brought to life: who stands where, what an order looks like, the fog, the camera,
// the fingers. It draws as long as something moves, and nothing at all when nothing does.

import { rayAt, SLOPE, within } from '../../ui/board3d/camera.ts';
import { PIECES } from '../../ui/piece3d/pieces.ts';
import type { Shape, Vec } from '../../ui/piece3d/shape.ts';
import { watchSize } from '../../ui/watch-size.ts';
import { BASTION, BISHOP, FRIGATE, FROST, KING, KNIGHT, KRAKEN, MOCKINGBIRD, PAWN, PETREL, PIRATE, QUEEN, ROOK, SIREN, THUNDERER, baseOf } from '../sea/kinds.ts';
import { BRIDGE, BUSH, ISLAND, ROCK, UNKNOWN, cellsOf, kingCell, plotOf, xOf, type SeaMap } from '../sea/map.ts';
import { isShielded } from '../sea/moves.ts';
import { RAID_NEWS } from '../sea/pirates.ts';
import { passengersOf, pieceAt, type Happening, type Owner, type Piece, type State } from '../sea/state.ts';
import type { MarkKind, Marked } from '../sea/ui/marks.ts';
import { createHaze, type Gone, type Walk } from '../world/haze.ts';
import { createPicture, type Picture, type Puff, type Thing } from '../world/picture.ts';
import { loadProps } from '../world/props.ts';
import { MARK } from '../world/shaders.ts';
import { STYLES, type Style } from '../world/styles.ts';
import { mountainsOf, WATER } from '../world/terrain.ts';
import { dressedShape } from '../world/dressed.ts';
import { VARIATIONS, variationShape } from '../world/variations.ts';
import { coarser } from './coarse.ts';
import { between, cameraFor, SLANT, viewOf, type Eye } from './camera.ts';
import { DECK, decorOf, floorOf, leavesOf, luck, type Decor, type Fixture, type Phase } from './decor.ts';
import { bead, coins, ice, krakenArm, krakenHead, leaf, opened, pirate, ring, shard, shell, shield, stump } from './models.ts';
import { pick, type Body } from './pick.ts';
import { isShip, playOf, type Act, type Arrival, type Loss, type Move, type Sight } from './timeline.ts';

export type BoardState = 'ready' | 'unsupported' | 'failed';

export interface BoardEvents {
  tell(state: BoardState): void;
  /** Pictures in a second, about once in a second; nothing while it rests. */
  speed(frames: number | undefined): void;
  /** The camera has moved. */
  looked(eye: Eye, aspect: number): void;
  tap(cell: number): void;
}

export interface Scene {
  view: State;
  marks: readonly Marked[];
}

export interface Board3d {
  put(scene: Scene, happened: readonly Happening[]): void;
  /** Brings a cell into the picture, if it is not there. */
  show(cell: number): void;
  /** The same distance, but this cell in the middle. */
  goTo(cell: number): void;
  whole(): void;
  above(): void;
  home(): void;
  close(): void;
}

/** As on the board of the trainer. */
const SCALE = 0.7;
const NAMES: Readonly<Record<number, string>> = {
  [PAWN]: 'p',
  [KNIGHT]: 'n',
  [BISHOP]: 'b',
  [ROOK]: 'r',
  [QUEEN]: 'q',
  [KING]: 'k',
  [BASTION]: 'bastion',
  [THUNDERER]: 'thunderer',
  [PETREL]: 'petrel',
  [SIREN]: 'siren',
  [MOCKINGBIRD]: 'mockingbird',
  [FROST]: 'frost',
  [PIRATE]: 'corsair',
};
const FEET: Readonly<Record<number, number>> = { [PAWN]: 0.42, [PIRATE]: 0.4, [KNIGHT]: 0.45, [BISHOP]: 0.5, [ROOK]: 0.47, [QUEEN]: 0.55, [KING]: 0.55 };
const TALL: Readonly<Record<number, number>> = { [PAWN]: 0.75, [PIRATE]: 0.86, [KNIGHT]: 1, [BISHOP]: 1.1, [ROOK]: 0.85, [QUEEN]: 1.2, [KING]: 1.32 };
/** How high a piece stands, for the touch. The sign of a variation sits on top. */
export const tallOf = (kind: number): number => (TALL[baseOf(kind)] ?? 0.8) + (baseOf(kind) === kind ? 0 : 0.16);
/** Horses show their side. */
const SIDEWAYS = 1.15;
/** Passengers on a ship: how small they are, and where they stand along it and above the water. */
const ABOARD = { size: 0.33, along: [0.29, -0.3], high: [0.31, 0.44] } as const;
/** Below so many points of the screen for a cell the pieces have fewer triangles, and small plants are left out. */
const FAR_PX = 25;
/** The name of the coarser shape of a piece. */
const far = (name: string): string => `${name} from afar`;
/** So high a shell waits in the air. */
const HOVER = 1.75;
/** How much haze lies on land that is known but not seen now, and more than that where nobody has been. */
const THIN = 0.55;
/** The colour of the haze. */
const HAZE: Vec = [0.72, 0.76, 0.8];

const TAP_PX = 9;
const DENSEST = 2.25;
const GLIDE_MS = 520;
const SCORCH_MS = 5000;
const [LIVELY_MS, QUIET_MS] = [1000 / 60, 1000 / 30];
/** After the last touch the sea still moves so long, then it comes to rest. */
const [CALM_MS, SETTLE_MS] = [6000, 1500];
const LOST_MS = 2500;

const MARKS: Partial<Record<MarkKind, number>> = {
  go: MARK.target,
  maybe: MARK.maybe,
  hit: MARK.prize,
  use: MARK.use,
  crown: MARK.crown,
  foe: MARK.foe,
  chosen: MARK.chosen,
  last: MARK.last,
  spot: MARK.spot,
};
const TARGETS: readonly MarkKind[] = ['go', 'maybe', 'hit', 'use', 'crown'];

const LOOK: Style = { ...STYLES.study, blackCloth: [0.3, 0.03, 0.024] };

interface Dust {
  at: Vec;
  speed: Vec;
  /** How fast it falls, or rises when it is less than 0. */
  weight: number;
  born: number;
  long: number;
  size: number;
  /** So many times larger at its end. */
  grows: number;
  colour: Vec;
  strength: number;
}

interface Pose {
  x: number;
  y: number;
  z: number;
  size?: number;
  turn?: number;
  tip?: [number, number];
  gone?: number;
  glow?: number;
  shine?: number;
  tired?: number;
  ice?: number;
  /** How wide its foot is on the ground beside it, less while it is in the air. */
  foot?: number;
  /** It stands still in the middle of its cell. */
  still?: number;
  /** How fast a ship goes, for its wake. */
  sailing?: number;
}
interface Figure {
  id: number;
  kind: number;
  owner: Owner;
}

const ease = (share: number): number => share * share * (3 - 2 * share);
const part = (value: number, from: number, to: number): number => within((value - from) / (to - from), 0, 1);
const mix = (a: number, b: number, share: number): number => a + (b - a) * share;
const nearTurn = (from: number, to: number): number => Math.atan2(Math.sin(to - from), Math.cos(to - from));

/** The way of a ship from cell to cell without corners: places close to each other, and how far each is from the start. */
function trackOf(points: readonly [number, number][]): { x: number; z: number; far: number }[] {
  const places: [number, number][] = [points[0] ?? [0, 0]];
  for (let i = 1; i < points.length - 1; i++) {
    const [a, b, c] = [points[i - 1], points[i], points[i + 1]] as [[number, number], [number, number], [number, number]];
    for (let k = 0; k <= 8; k++) {
      const t = k / 8;
      const [p, q, r] = [((1 - t) * (1 - t)) / 2, (1 + 2 * t - 2 * t * t) / 2, (t * t) / 2];
      places.push([p * a[0] + q * b[0] + r * c[0], p * a[1] + q * b[1] + r * c[1]]);
    }
  }
  places.push(points.at(-1) ?? [0, 0]);
  let far = 0;
  return places.map(([x, z], i) => {
    const before = places[i - 1];
    if (before) far += Math.hypot(x - before[0], z - before[1]);
    return { x, z, far };
  });
}

/** `map` as it is at the start of the battle: everybody knows it, the haze lies over it. */
export function openBoard(canvas: HTMLCanvasElement, map: SeaMap, events: BoardEvents): Board3d {
  const camera = cameraFor(map);
  const { middleOf, beginning, isInSight, kept, leaned, pinched, pushed, towards } = camera;
  const cells = cellsOf(map);
  /** The picture counts only the cells of this map. */
  const plot = (cell: number): number => plotOf(map, cell);
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  const closing = new AbortController();
  const { signal } = closing;

  let picture: Picture | undefined;
  let ready = false;
  let broken = false;
  let shapes: Map<string, Shape> | undefined;
  let decor: Decor | undefined;
  let byCell: Fixture[][] = [];
  let bridges: number[] = [];

  let scene: Scene | undefined;
  /** What is played now, and since when. */
  let play: { acts: Act[]; at: number; tracks: Map<number, (Move | Loss | Arrival)[]>; before: State } | undefined;
  /** What goes on when the next order is played already: somebody who falls, smoke. */
  let tails: { act: Loss | Sight; at: number; before: State }[] = [];
  let cues: { at: number; run: (now: number) => void }[] = [];
  let dust: Dust[] = [];
  const trails = new WeakMap<Move, ReturnType<typeof trackOf>>();
  /** Where the ships look; after a voyage they stay as they came. */
  const headings = new Map<number, number>();
  /** Enemies come out of the fog and go into it: how much of them is there. */
  const presence = new Map<number, { piece: Piece; share: number }>();
  let lifted: { id: number; at: number } | undefined;
  const scorched = new Map<number, number>();
  /** What a cell looked like before the order, until the moment it changes. */
  const held = new Map<number, { phase: Phase; until: number }>();
  /** How weary the own pieces look, by id: it comes and goes little by little. */
  const weary = new Map<number, number>();
  /** Since when somebody is in the ice. */
  const frozenAt = new Map<number, number>();
  /** The trees of a wood draw together where somebody stands. */
  const parted = new Map<number, number>();
  /** The shadow of the kraken swims from place to place. */
  let shadow: { x: number; z: number; dark: number } | undefined;

  const haze = createHaze(map.width, map.height);
  /** The picture has got no haze yet. */
  let isBare = true;

  let eye: Eye | undefined;
  let going: { from: Eye; to: Eye; at: number } | undefined;

  let frame = 0;
  let seen = true;
  let touched = performance.now();
  let clock = 0;
  let time = 20;
  let dense = Math.min(DENSEST, window.devicePixelRatio);
  let raised = 0;
  let [frames, since, slow, good] = [0, 0, 0, 0];

  const aspect = (): number => (canvas.clientHeight > 0 ? canvas.clientWidth / canvas.clientHeight : 1);
  const swellAt = (x: number, z: number): number =>
    LOOK.swell * (Math.sin(x * 2.1 + z * 1.3 + time * 1.1) + Math.sin(z * 2.4 - x * 1.2 + time * 1.4) + 0.6 * Math.sin(x * 3.7 + z * 0.6 - time * 1.9));
  const floorAt = (cell: number): number => floorOf(map, cell);
  const isWet = (cell: number): boolean => floorAt(cell) === WATER;

  /* Dust, spray, fire */

  const spray = (at: Vec, many: number, colour: Vec, now: number, more: { wide?: number; up?: number; out?: number; size?: number; grows?: number; long?: number; strength?: number; weight?: number } = {}): void => {
    if (calm.matches) return;
    const { wide = 0.15, up = 0.35, out = 0.5, size = 0.07, grows = 1.6, long = 500, strength = 0.5, weight = 1.4 } = more;
    for (let i = 0; i < many; i++) {
      const angle = (i / many) * 6.283 + Math.random();
      const speed = out * (0.6 + 0.8 * Math.random());
      const far = wide * Math.sqrt(Math.random());
      dust.push({
        at: [at[0] + far * Math.cos(angle), at[1], at[2] + far * Math.sin(angle)],
        speed: [speed * Math.cos(angle), up * (0.5 + Math.random()), speed * Math.sin(angle)],
        weight,
        born: now,
        long: long * (0.7 + 0.6 * Math.random()),
        size: size * (0.7 + 0.6 * Math.random()),
        grows,
        colour,
        strength,
      });
    }
  };
  const SAND: Vec = [0.52, 0.42, 0.28];
  const WOOD: Vec = [0.55, 0.45, 0.33];
  const FOAM: Vec = [0.85, 0.92, 0.95];
  const GOLD: Vec = [1, 0.78, 0.3];
  const placeOf = (cell: number, high = 0): Vec => {
    const [x, z] = middleOf(cell);
    return [x, floorAt(cell) + high, z];
  };
  const splash = (cell: number, many: number, now: number, up = 1.3): void => {
    spray(placeOf(cell), many, FOAM, now, { up, out: 0.55, wide: 0.25, long: 620, strength: 0.6 });
  };
  const sparkle = (cell: number, now: number, many = 9): void => {
    spray(placeOf(cell, 0.1), many, GOLD, now, { up: 0.9, out: 0.12, wide: 0.32, size: 0.045, grows: 0.2, long: 900, strength: 0.9, weight: -0.2 });
  };
  const blast = (cell: number, now: number): void => {
    if (isWet(cell)) {
      splash(cell, 34, now, 2.2);
      spray(placeOf(cell, 0.1), 5, [0.9, 0.95, 1], now, { size: 0.4, out: 0.1, up: 0.5, strength: 0.5, long: 500 });
      return;
    }
    spray(placeOf(cell, 0.25), 3, [1, 0.93, 0.72], now, { size: 0.62, out: 0.05, up: 0.1, grows: 0.7, long: 190, strength: 1 });
    spray(placeOf(cell, 0.15), 14, [1, 0.45, 0.1], now, { size: 0.2, out: 0.9, up: 0.9, grows: 0.9, long: 420, strength: 0.85 });
    spray(placeOf(cell, 0.2), 14, [0.16, 0.14, 0.13], now, { size: 0.24, out: 0.4, up: 0.75, grows: 1.8, long: 1300, strength: 0.5, weight: -0.35 });
    spray(placeOf(cell, 0.1), 16, SAND, now, { size: 0.06, out: 1.5, up: 1.7, long: 700, strength: 0.8, weight: 4 });
  };

  /** What flies about at certain moments of an act. */
  const cue = (act: Act, start: number): void => {
    const at = (after: number, run: (now: number) => void): void => void cues.push({ at: start + act.at + after, run });
    if (act.act === 'move') {
      const goal = act.path.at(-1) as number;
      // Where somebody goes into the fog nobody sees them land.
      const isLost = act.dim.to && (act.edge !== undefined || act.path[0] === goal);
      if (act.way === 'sail') return;
      if (act.lunge) at(act.long * act.lunge.share * 0.9, (now) => spray(placeOf(act.lunge?.cell ?? goal, 0.4), 8, [0.95, 0.85, 0.6], now, { up: 0.7 }));
      if (act.way === 'board') at(act.long, (now) => splash(goal, 10, now, 0.6));
      else if (!isLost) at(act.long, (now) => spray(placeOf(goal, 0.03), act.way === 'soar' ? 22 : 10, isWet(goal) ? FOAM : pieceOnBridge(goal) ? WOOD : SAND, now, { wide: 0.25, out: act.way === 'soar' ? 1 : 0.55 }));
      if (act.way === 'soar') for (let i = 0; i < 6; i++) at(act.long * (0.12 + 0.12 * i), (now) => feathers(act, now));
      if (act.way === 'pull') for (let i = 0; i < 5; i++) at(act.long * 0.2 * i, (now) => sparkleAlong(act, now));
      return;
    }
    if (act.act === 'loss') {
      const { at: cell } = act.piece;
      if (act.how === 'fall') at(0, (now) => spray(placeOf(cell, 0.35), 12, [0.95, 0.85, 0.6], now, { wide: 0.05, up: 0.7 }));
      else if (act.how === 'founder') {
        at(0, (now) => splash(cell, 26, now));
        at(700, (now) => splash(cell, 16, now, 0.8));
      } else at(300, (now) => (isWet(cell) ? splash(cell, 24, now) : spray(placeOf(cell, 0.1), 14, SAND, now)));
      return;
    }
    if (act.act === 'arrival') {
      if (act.how === 'light' || act.how === 'crown') for (let i = 0; i < 6; i++) at(130 * i, (now) => sparkle(act.cell, now));
      if (act.how === 'dock') at(100, (now) => splash(act.cell, 18, now, 0.8));
      if (act.how === 'mist') for (let i = 0; i < 5; i++) at(170 * i, (now) => spray(placeOf(act.cell, 0.25), 5, [0.62, 0.64, 0.68], now, { size: 0.42, out: 0.3, up: 0.1, wide: 0.5, long: 1200, strength: 0.4, weight: 0 }));
      if (act.how === 'rise') {
        const arms = scene?.view.beast?.marks ?? [act.cell];
        arms.forEach((cell, i) => at(90 * i, (now) => (isWet(cell) ? splash(cell, 12, now) : undefined)));
      }
      return;
    }
    const { cell, from } = act;
    switch (act.what) {
      case 'shot':
        at(40, (now) => {
          const muzzle = placeOf(cell, 1.02);
          spray(muzzle, 3, [1, 0.88, 0.55], now, { size: 0.3, out: 0.1, up: 0.6, grows: 0.6, long: 170, strength: 1, wide: 0.02 });
          spray(muzzle, 12, [0.72, 0.72, 0.72], now, { size: 0.15, out: 0.35, up: 0.9, grows: 2, long: 1000, strength: 0.5, weight: -0.1, wide: 0.05 });
        });
        return;
      case 'blast':
        at(260, (now) => {
          blast(cell, now);
          if (!isWet(cell) && !calm.matches) scorched.set(cell, now);
        });
        for (let i = 1; i < 5; i++) at(260 + 180 * i, (now) => (isWet(cell) ? undefined : spray(placeOf(cell, 0.15), 3, [0.2, 0.18, 0.17], now, { size: 0.2, out: 0.12, up: 0.6, grows: 2, long: 1200, strength: 0.4, weight: -0.3 })));
        return;
      case 'shield':
        at(0, (now) => spray(placeOf(cell, 0.45), 20, GOLD, now, { wide: 0.2, up: 0.8, out: 1.1, size: 0.04, grows: 0.3, strength: 0.95, weight: 3 }));
        return;
      case 'frost':
        at(380, (now) => spray(placeOf(cell, 0.4), 18, [0.72, 0.9, 1], now, { wide: 0.2, up: 0.5, out: 0.6, size: 0.07, long: 800, strength: 0.6 }));
        return;
      case 'chest':
        for (let i = 0; i < 7; i++) at(280 + 130 * i, (now) => spray([...chestPlace(cell)], 5, GOLD, now, { wide: 0.08, up: 1, out: 0.2, size: 0.04, grows: 0.2, long: 900, strength: 0.95, weight: 0.4 }));
        return;
      case 'slam':
        (play?.before.beast?.marks ?? []).forEach((arm) => at(400, (now) => (isWet(arm) ? splash(arm, 16, now, 1.7) : spray(placeOf(arm), 12, SAND, now, { out: 0.8 }))));
        return;
      case 'dive':
        at(0, (now) => spray(placeOf(cell, 0.6), 14, [0.5, 0.06, 0.12], now, { up: 0.9, out: 0.7 }));
        at(650, (now) => splash(cell, 30, now, 1.8));
        return;
      case 'echo':
        if (from !== undefined) at(0, (now) => sparkle(from, now, 7));
        return;
      default:
    }
  };
  const pieceOnBridge = (cell: number): boolean => map.terrain[cell] === BRIDGE;
  const chestPlace = (cell: number): Vec => {
    const box = byCell[cell]?.find(({ phase }) => phase === 'full')?.thing;
    return box ? [box.x, box.y + 0.2, box.z] : placeOf(cell, 0.2);
  };
  const airOf = (move: Move, share: number): Vec => {
    const { x, z, y } = flight(move, share);
    return [x, y + 0.4, z];
  };
  const feathers = (move: Move, now: number): void => {
    spray(airOf(move, within((now - (play?.at ?? now) - move.at) / move.long, 0, 1)), 4, GOLD, now, { up: 0.05, out: 0.15, size: 0.05, grows: 0.4, long: 800, strength: 0.8, weight: 0.4, wide: 0.12 });
  };
  const sparkleAlong = (move: Move, now: number): void => {
    spray(airOf(move, within((now - (play?.at ?? now) - move.at) / move.long, 0, 1)), 4, GOLD, now, { up: 0.1, out: 0.25, size: 0.04, grows: 0.4, long: 500, strength: 0.8, wide: 0.2 });
  };

  /* Where somebody is on the way */

  /** On foot or through the air. */
  const flight = (move: Move, share: number): { x: number; y: number; z: number; high: number; tip: [number, number] } => {
    const { path, way, lunge } = move;
    const [from, to] = [path[0] as number, path.at(-1) as number];
    const place = (cell: number): [number, number] => middleOf(cell);
    let [start, end, low, floor, gone] = [place(from), place(to), floorAt(from), floorAt(to), 0];
    if (lunge) {
      const goal = place(lunge.cell);
      const far = Math.hypot(goal[0] - start[0], goal[1] - start[1]) || 1;
      const near: [number, number] = [goal[0] - ((goal[0] - start[0]) / far) * 0.55, goal[1] - ((goal[1] - start[1]) / far) * 0.55];
      const turn = lunge.share * 0.9;
      if (share < turn) [end, floor, gone] = [near, floorAt(from), ease(share / turn) * 0.35 + (share / turn) * 0.65];
      else [start, low, gone] = [near, floorAt(from), ease((share - turn) / (1 - turn))];
    } else gone = way === 'pull' ? ease(share) : ease(share) * 0.35 + share * 0.65;
    const [dx, dz] = [end[0] - start[0], end[1] - start[1]];
    const far = Math.hypot(dx, dz);
    const high = way === 'soar' ? 1.9 : way === 'leap' ? 0.62 + 0.05 * far : way === 'pull' ? 0.3 : 0.4 + 0.05 * far;
    const arch = 4 * gone * (1 - gone);
    // It leans into the jump and straightens before it lands.
    const lean = way === 'pull' ? 0.2 * Math.sin(share * 25) * (1 - share) : 0.34 * Math.sin(share * 6.283);
    const long = far || 1;
    return { x: start[0] + dx * gone, z: start[1] + dz * gone, y: low + (floor - low) * gone + high * arch, high: arch, tip: [(dx / long) * lean, (dz / long) * lean] };
  };
  const voyage = (move: Move, share: number): { x: number; z: number; turn: number; sailing: number } => {
    let track = trails.get(move);
    if (!track) trails.set(move, (track = trackOf(move.path.map(middleOf))));
    const gone = ease(share);
    const total = track.at(-1)?.far ?? 0;
    const at = (far: number): [number, number] => {
      const next = track.findIndex((place) => place.far >= far);
      const [b, a] = [track[next < 0 ? track.length - 1 : next], track[Math.max(0, (next < 0 ? track.length - 1 : next) - 1)]] as [{ x: number; z: number; far: number }, { x: number; z: number; far: number }];
      const share_ = b.far === a.far ? 1 : within((far - a.far) / (b.far - a.far), 0, 1);
      return [mix(a.x, b.x, share_), mix(a.z, b.z, share_)];
    };
    const [x, z] = at(total * gone);
    // It looks a little ahead, so it swings before the bend.
    const [bx, bz] = at(Math.max(0, Math.min(total * gone, total - 0.25)));
    const [ax, az] = at(Math.min(total, Math.max(total * gone, 0) + 0.25));
    const start = headings.get(move.id) ?? 0;
    const turn = start + nearTurn(start, Math.atan2(ax - bx, az - bz)) * ease(Math.min(1, share * 3));
    return { x, z, turn, sailing: 4 * share * (1 - share) };
  };

  /* What stands where at this moment */

  let isFar = false;
  let things: Thing[] = [];
  // By the numbers of the picture.
  const feet = new Float32Array(cells.length);
  const marks = new Uint16Array(cells.length);
  const burnt = new Float32Array(cells.length);
  const mark = (cell: number, bit: number): void => {
    marks[plot(cell)] = (marks[plot(cell)] ?? 0) | bit;
  };
  let walking: number[] = [];
  let hulls: number[] = [];
  /** Ships, and how much of them is there: the bridges make room for them. */
  let ships: [x: number, z: number, there: number][] = [];
  /** Everything that throws a shadow and can move: where it is, and a line that changes when its shadow does. */
  let casts = new Map<string, { x: number; z: number; sign: string }>();
  let nextCasts = new Map<string, { x: number; z: number; sign: string }>();
  const cast = (key: string, x: number, z: number, ...signs: number[]): void => {
    nextCasts.set(key, { x, z, sign: signs.map((value) => Math.round(value * 200)).join() });
  };

  /** A piece on its foot, with what shows how it is. */
  const figure = ({ id, kind, owner }: Figure, pose: Pose): void => {
    const { x, y, z, size = SCALE, tip, gone = 0, glow = 0, foot, still, sailing: _, ...more } = pose;
    if (gone >= 1) return;
    const base = baseOf(kind);
    // The cross of a king leans away from the player, whose king it ever is.
    const turn = pose.turn ?? (owner === 1 && base !== KING ? Math.PI : 0) + (base === KNIGHT ? SIDEWAYS : 0);
    const name = NAMES[kind] ?? 'p';
    things.push({ shape: isFar ? far(name) : name, x, y, z, size, white: owner === 0, nobody: owner === 2, seed: (id % 23) / 23, glow, gone, ...(tip ? { tip } : {}), ...more, turn });
    const wide = (FEET[base] ?? 0.42) * size;
    // Whoever dissolves leaves no shade on the ground.
    if (still !== undefined) feet[plot(still)] = wide * (1 - gone);
    else if (foot) walking.push(x, z, wide * foot * (1 - gone));
    cast(`p${id} ${kind}`, x, z, x, y, z, size, turn, tip?.[0] ?? 0, tip?.[1] ?? 0, gone);
  };
  /** A ship on the swell, with those it carries. */
  const vessel = ({ id, kind, owner }: Figure, pose: Pose, crew: readonly (Figure & { size?: number })[]): void => {
    const { x, y, z, gone = 0, glow = 0, sailing = 0, tip: more, turn: way, foot: _, still: __, ...rest } = pose;
    if (gone >= 1) return;
    const turn = way ?? headings.get(id) ?? 0;
    const [bow, side] = [
      [Math.sin(turn), Math.cos(turn)],
      [Math.cos(turn), -Math.sin(turn)],
    ] as [[number, number], [number, number]];
    // Its bow and its sides are at different heights.
    const at = (ahead: number, across: number): number => swellAt(x + bow[0] * ahead + side[0] * across, z + bow[1] * ahead + side[1] * across);
    const [nod, roll] = [(at(0.4, 0) - at(-0.4, 0)) * 1.6, (at(0, 0.25) - at(0, -0.25)) * 2.2 + 0.035 * Math.sin(time * 0.9 + id)];
    const tip: [number, number] = [-bow[0] * nod - side[0] * roll + (more?.[0] ?? 0), -bow[1] * nod - side[1] * roll + (more?.[1] ?? 0)];
    const high = WATER - 0.03 + swellAt(x, z) * 1.3 + y;
    things.push({ shape: kind === FRIGATE ? 'ship' : 'pirate', x, y: high, z, size: 1, turn, white: owner === 0, nobody: owner === 2, seed: (id % 23) / 23, tip, gone, glow, ...rest });
    crew.forEach(({ kind: who, id: number, size = 1 }, place) => {
      const [ahead, up] = [ABOARD.along[place % 2] ?? 0, ABOARD.high[place % 2] ?? 0.3];
      things.push({
        shape: far(NAMES[who] ?? 'p'),
        x: x + bow[0] * ahead + tip[0] * up,
        y: high + up - (bow[0] * tip[0] + bow[1] * tip[1]) * ahead,
        z: z + bow[1] * ahead + tip[1] * up,
        size: ABOARD.size * size,
        turn: (owner === 1 ? Math.PI : 0) + (baseOf(who) === KNIGHT ? SIDEWAYS : 0),
        white: owner === 0,
        seed: (number % 23) / 23,
        tip,
        gone,
        wide: 0.4,
      });
    });
    const there = 1 - gone;
    hulls.push(x, z, bow[0] * (1 + sailing) * there, bow[1] * (1 + sailing) * there);
    ships.push([x, z, there]);
    cast(`s${id}`, x, z, x, y, z, turn, more?.[0] ?? 0, more?.[1] ?? 0, gone, crew.length);
  };
  /** The head and the arms; `up` says how far they are out of the water, `slam` how far the arms have come down. */
  const beast = (at: number, held_: readonly number[], up: (lag: number) => number, slam = 0, glow = 0, shake = 0): void => {
    const [x, z] = middleOf(at);
    const top = up(0);
    if (top > 0.01) {
      const nod: [number, number] = [0.05 * Math.sin(time * 0.8) + shake, 0.06 * Math.sin(time * 0.63) + 0.35 * slam];
      things.push({ shape: 'head', x, y: WATER - 0.02 - (1 - top) * 1.35 - 0.3 * slam, z, size: 0.86, turn: 0.12 * Math.sin(time * 0.4), white: false, seed: 0.3, tip: nod, glow, wide: 1.6 });
      hulls.push(x, z, 0.4, 0.4);
    }
    cast('beast', x, z, top, slam, shake);
    held_.forEach((cell, i) => {
      if (cell === at) return;
      const out = up(0.12 + 0.05 * ((i * 5) % 8));
      if (out <= 0.01) return;
      const [cx, cz] = middleOf(cell);
      const [dx, dz] = [cx - x, cz - z];
      const far = Math.hypot(dx, dz);
      // An arm comes up beside the one it wants, bends over them, and falls on them.
      const [ax, az] = [x + (dx / far) * (far === 1 ? 0.6 : 0.8), z + (dz / far) * (far === 1 ? 0.6 : 0.8)];
      const fall = 0.12 + 1.05 * ease(slam);
      things.push({
        shape: 'arm',
        x: ax,
        y: WATER - 0.05 - (1 - out) * 1.9,
        z: az,
        size: 0.8 + 0.14 * luck(cell, 2),
        turn: Math.atan2(-dx, -dz) + 0.35 * (luck(cell, 4) - 0.5),
        white: false,
        seed: luck(cell, 1),
        tip: [(dx / far) * fall, (dz / far) * fall],
        bend: 1.1,
        glow,
        wide: 1.6,
      });
      cast(`a${cell}`, ax, az, out, slam);
    });
  };

  /** What an own or a foreign piece looks like while it only stands there. */
  const standing = (view: State, piece: Piece, now: number, gone = 0): void => {
    const { id, at, kind, owner, frozen, rest } = piece;
    const [x, z] = middleOf(at);
    if (kind === KRAKEN) return beast(at, view.beast?.marks ?? [], () => 1);
    const own = lifted?.id === id ? ease(within((now - lifted.at) / 130, 0, 1)) : 0;
    const tired = weary.get(id) ?? 0;
    const cold = frozen > 0 ? part(now, frozenAt.get(id) ?? -1e6, (frozenAt.get(id) ?? -1e6) + 420) : 0;
    if (isShip(kind)) {
      vessel(piece, { x, y: 0, z, gone, glow: own, tired, ice: cold }, crewOf(view, piece));
    } else figure(piece, { x, y: floorAt(at) + 0.11 * own, z, gone, glow: own, tired, ice: cold, ...(own > 0.5 ? {} : { still: at }) });
    const y = isShip(kind) ? WATER : floorAt(at);
    if (cold > 0) things.push({ shape: 'ice', x, y: y - 0.3 * (1 - cold), z, size: (isShip(kind) ? 1 : 0.86) * (0.5 + 0.5 * cold), turn: id, white: true, seed: 0.2, gone });
    if (isShielded(view, piece)) things.push({ shape: 'shield', x, y: y + 0.11 * own, z, size: SCALE, turn: owner === 0 ? 0.62 : 0.3, white: true, seed: 0.5, gone });
    // One bead for every turn that the ability still rests.
    if (rest > 0 && owner === 0 && !play) for (let i = 0; i < rest; i++) {
      const angle = Math.PI / 2 + (i - (rest - 1) / 2) * 0.36;
      things.push({ shape: 'bead', x: x + 0.44 * Math.cos(angle), y, z: z + 0.44 * Math.sin(angle), size: 1, turn: 0, white: true, seed: 0.1, wide: 0.1 });
    }
  };

  /** Those on board, without the ones who are still on their way there; with those who have not jumped off yet. */
  const crewOf = (view: State, ship: Piece): Figure[] => {
    const crew: Figure[] = passengersOf(view, ship);
    if (!play) return crew;
    const t = clock - play.at;
    const late = (way: Move['way']): Set<number> =>
      new Set((play?.acts ?? []).flatMap((act) => (act.act === 'move' && act.way === way && t < act.at + (way === 'board' ? act.long : 0) ? [act.id] : [])));
    const [boarding, leaving] = [late('board'), late('land')];
    const waiting = passengersOf(play.before, ship).filter(({ id }) => leaving.has(id));
    return [...crew.filter(({ id }) => !boarding.has(id)), ...waiting.filter(({ id }) => !crew.some((one) => one.id === id))];
  };

  /** A piece that has something to do in the play. False when it stands where it stands. */
  const acting = (view: State, id: number, now: number): boolean => {
    const track = play?.tracks.get(id);
    if (!play || !track) return false;
    const t = now - play.at;
    let current: Move | Loss | Arrival | undefined;
    let next: Move | Loss | Arrival | undefined;
    for (const act of track) {
      if (act.at <= t) current = act;
      else next ??= act;
    }
    const old = play.before.pieces[id];
    if (current && t < current.at + current.long) {
      perform(current, (t - current.at) / current.long);
      return true;
    }
    if (next) {
      // It waits for its turn, as it stood before or where the last act has left it.
      const who = old ?? view.pieces[id];
      if (!who) return true;
      if (next.act === 'arrival' && next.how !== 'crown') return true;
      if (next.act === 'move' && (next.way === 'land' || (next.dim.from && !current))) return true;
      const at = next.act === 'move' ? (next.path[0] as number) : next.act === 'loss' ? next.piece.at : next.cell;
      const kind = next.act === 'arrival' && next.was !== undefined ? next.was : next.act === 'move' ? next.kind : who.kind;
      standing(play.before, { ...who, at, kind, ship: 0 }, now);
      return true;
    }
    // All is done: it stands where the battle says, or it is gone.
    return view.pieces[id] === undefined || view.pieces[id]?.ship !== 0;
  };

  const perform = (act: Move | Loss | Arrival, share: number): void => {
    if (act.act === 'move') return march(act, share);
    if (act.act === 'arrival') arrive(act, share);
  };

  /** How much of somebody is dissolved who comes out of the fog or goes into it. */
  const lostIn = ({ dim, edge, path }: Move, share: number, x: number, z: number): number => {
    if (edge !== undefined) {
      // At the border of the cell in the fog nothing is left.
      const [ex, ez] = middleOf(edge);
      return 1 - part(Math.max(Math.abs(x - ex), Math.abs(z - ez)), 0.55, 0.95);
    }
    // On the spot it comes down out of nothing, or it is gone before it comes down again.
    const isJump = path[0] === path.at(-1) && path.length === 2;
    return Math.max(dim.from ? 1 - (isJump ? part(share, 0.35, 0.7) : part(share, 0.02, 0.4)) : 0, dim.to ? (isJump ? part(share, 0.12, 0.5) : part(share, 0.62, 0.98)) : 0);
  };
  const march = (move: Move, share: number): void => {
    const { id, kind, owner, way } = move;
    const who = { id, kind, owner };
    if (way === 'sail') {
      const { x, z, turn, sailing } = voyage(move, share);
      const gone = lostIn(move, share, x, z);
      const ship = scene?.view.pieces[id] ?? play?.before.pieces[id];
      return vessel(who, { x, y: 0, z, turn, sailing, gone }, ship && scene ? crewOf(scene.view, ship) : []);
    }
    if (way === 'board' || way === 'land') {
      const [from, to] = [move.path[0] as number, move.path.at(-1) as number];
      const sea = way === 'board' ? to : from;
      const ship = scene && pieceAt(scene.view, sea);
      const turn = ship ? (headings.get(ship.id) ?? 0) : 0;
      const [sx, sz] = middleOf(sea);
      const [lx, lz] = middleOf(way === 'board' ? from : to);
      const deck: Vec = [sx + ABOARD.along[0] * Math.sin(turn), WATER + ABOARD.high[0], sz + ABOARD.along[0] * Math.cos(turn)];
      const land: Vec = [lx, floorAt(way === 'board' ? from : to), lz];
      const [a, b] = way === 'board' ? [land, deck] : [deck, land];
      const gone_ = ease(share) * 0.35 + share * 0.65;
      const arch = 4 * gone_ * (1 - gone_);
      const small = way === 'board' ? 1 - ease(share) : ease(share);
      const lean = 0.3 * Math.sin(share * 6.283);
      const long = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1;
      const [x, z] = [mix(a[0], b[0], gone_), mix(a[2], b[2], gone_)];
      return figure(who, {
        x,
        y: mix(a[1], b[1], gone_) + 0.7 * arch,
        z,
        size: mix(ABOARD.size, SCALE, small),
        tip: [((b[0] - a[0]) / long) * lean, ((b[2] - a[2]) / long) * lean],
        gone: lostIn(move, share, x, z),
        foot: small * (1 - 0.7 * arch),
      });
    }
    const { x, y, z, high, tip } = flight(move, share);
    figure(who, { x, y, z, tip, gone: lostIn(move, share, x, z), foot: Math.max(0.2, 1 - 0.7 * high), glow: way === 'pull' ? 0.55 * (1 - share) : 0 });
  };

  const lose = (act: Loss, passed: number, before: State | undefined): void => {
    const { piece, how, by } = act;
    const { at, kind } = piece;
    const [x, z] = middleOf(at);
    let way: [number, number] = [Math.cos(luck(at) * 6.28), Math.sin(luck(at) * 6.28)];
    if (by !== undefined && by !== at) {
      const [bx, bz] = middleOf(by);
      const far = Math.hypot(x - bx, z - bz);
      way = [(x - bx) / far, (z - bz) / far];
    }
    const push = 1 - Math.exp(-passed / 170);
    if (how === 'drag') {
      // An arm pulls it towards the head and down.
      const down = ease(part(passed, 250, 1250));
      const pull = by === undefined || by === at ? 0 : 0.75 * down;
      const shake = 0.16 * Math.sin(passed / 38) * (1 - down);
      const pose: Pose = { x: x - way[0] * pull, y: -1.35 * down * down, z: z - way[1] * pull, tip: [-way[0] * 0.8 * down + shake, -way[1] * 0.8 * down], glow: -0.4 * (1 - down), gone: part(passed, 1000, 1300) };
      if (isShip(kind)) vessel(piece, pose, before ? passengersOf(before, piece) : []);
      else figure(piece, { ...pose, y: floorAt(at) + pose.y });
      return;
    }
    if (how === 'founder') {
      // It heels over and goes down by the bow.
      const down = ease(within(passed / 1700, 0, 1));
      vessel(piece, { x: x + way[0] * 0.18 * push, y: -1.15 * down * down, z: z + way[1] * 0.18 * push, tip: [way[0] * 0.75 * down + 0.4 * down, way[1] * 0.75 * down], glow: -0.35 * (1 - down), gone: part(passed, 1500, 1900) }, before ? passengersOf(before, piece) : []);
      return;
    }
    // It tips over, falls faster and faster, and jumps once when it hits the ground.
    const fall = within(passed / 430, 0, 1);
    const bounce = passed > 430 ? 0.16 * Math.exp(-(passed - 430) / 130) * Math.abs(Math.sin((passed - 430) / 62)) : 0;
    const angle = 1.5 * fall * fall - bounce;
    const foot = (FEET[baseOf(kind)] ?? 0.4) * SCALE;
    figure(piece, {
      x: x + way[0] * 0.42 * push,
      y: floorAt(at) + foot * 0.55 * Math.sin(angle),
      z: z + way[1] * 0.42 * push,
      tip: [way[0] * angle, way[1] * angle],
      gone: part(passed, 900, 1800),
      glow: -0.5 * Math.exp(-passed / 220),
    });
  };

  const arrive = (act: Arrival, share: number): void => {
    const { id, cell, how, was } = act;
    const view = scene?.view;
    const piece = view?.pieces[id] ?? play?.before.pieces[id];
    if (!view || !piece) return;
    const [x, z] = middleOf(cell);
    switch (how) {
      case 'rise':
        return beast(cell, view.beast?.marks ?? [cell], (lag) => {
          const rise = part(share, lag, lag + 0.55);
          return ease(rise) + 0.12 * Math.sin(rise * Math.PI) * rise;
        });
      case 'light':
        figure(piece, { x, y: floorAt(cell) + 0.7 * (1 - ease(share)) ** 2, z, gone: 1 - part(share, 0.05, 0.6), shine: 0.9 * (1 - ease(share)), foot: ease(share) });
        return;
      case 'crown': {
        // The pawn turns to gold and is gone; out of the light comes somebody else.
        const spin = 5 * share * share;
        if (share < 0.5 && was !== undefined) figure({ ...piece, kind: was }, { x, y: floorAt(cell) + 0.25 * ease(share * 2), z, turn: spin * 2, shine: 1.1 * ease(share * 2), gone: part(share, 0.2, 0.5) });
        if (share > 0.32) {
          const rise = part(share, 0.32, 0.95);
          figure(piece, { x, y: floorAt(cell) + 0.25 * (1 - ease(rise)), z, gone: 1 - part(rise, 0, 0.6), shine: 1.1 * (1 - ease(rise)), foot: ease(rise) });
        }
        return;
      }
      default: {
        // From the dock, or out of the mist beyond the edge of the map.
        const turn = headings.get(id) ?? 0;
        const back = (how === 'mist' ? 0.15 : 0.45) * (1 - ease(share));
        vessel(piece, { x: x - Math.sin(turn) * back, y: 0, z: z - Math.cos(turn) * back, gone: 1 - part(share, 0.05, 0.85), sailing: 1.2 * (1 - share), ...(how === 'dock' ? { shine: 0.5 * (1 - ease(share)) } : {}) }, []);
      }
    }
  };

  /** What flies, glows or opens, for as long as it lasts. */
  const sight = (act: Sight, passed: number, before: State): void => {
    const { cell, from } = act;
    const share = within(passed / act.long, 0, 1);
    const [x, z] = middleOf(cell);
    switch (act.what) {
      case 'shell': {
        // Up out of the barrel, and slowly to the place above its goal.
        const [sx, sz] = from === undefined ? [x, z] : middleOf(from);
        const gone = ease(share);
        const low = from === undefined ? 4.5 : floorAt(from) + 1;
        const y = mix(low, floorAt(cell) + HOVER, gone) + (from === undefined ? 0 : 1.2 * Math.sin(Math.PI * gone));
        things.push({ shape: 'shell', x: mix(sx, x, gone), y, z: mix(sz, z, gone), size: 0.9, turn: passed / 200, white: true, seed: 0.5, gone: from === undefined ? 1 - part(share, 0, 0.4) : 0 });
        cast(`b${cell}`, mix(sx, x, gone), mix(sz, z, gone), passed);
        return;
      }
      case 'blast':
        if (passed < 260) {
          things.push({ shape: 'shell', x, y: floorAt(cell) + 0.1 + HOVER * (1 - (passed / 260) ** 2), z, size: 0.9, turn: passed / 90, white: true, seed: 0.5 });
          cast(`b${cell}`, x, z, passed);
        }
        return;
      case 'shield': {
        const grow = 1 + 0.55 * ease(part(share, 0, 0.35));
        things.push({ shape: 'shield', x, y: floorAt(cell), z, size: SCALE * grow, turn: facing(cell, from), white: true, seed: 0.5, shine: 1.2 * (1 - share), gone: part(share, 0.45, 1) });
        return;
      }
      case 'frost': {
        if (from === undefined || share > 0.36) return;
        const gone = part(share, 0, 0.35);
        const [sx, sz] = middleOf(from);
        for (let i = -1; i <= 1; i++) {
          const beside = i * 0.12 * Math.sin(Math.PI * gone);
          const [dx, dz] = [x - sx, z - sz];
          const far = Math.hypot(dx, dz) || 1;
          things.push({ shape: 'shard', x: mix(sx, x, gone) - (dz / far) * beside * 2, y: 0.75 - 0.25 * gone + 0.12 * Math.abs(i), z: mix(sz, z, gone) + (dx / far) * beside * 2, size: 1, turn: Math.atan2(-dx, -dz), white: true, seed: 0.4, shine: 0.15 });
        }
        return;
      }
      case 'song': {
        // Rings go out from the horn to the one who has to follow.
        if (from === undefined) return;
        const [sx, sz] = middleOf(from);
        for (let i = 0; i < 4; i++) {
          const gone = part(passed, i * 170, i * 170 + 620);
          if (gone <= 0 || gone >= 1) continue;
          things.push({ shape: 'ring', x: mix(sx, x, gone), y: floorAt(cell) + 0.55, z: mix(sz, z, gone), size: 0.16 + 0.26 * gone, turn: 0, white: true, seed: 0.4, tip: [0.25 * Math.sin(passed / 90), 0.25 * Math.cos(passed / 90)], shine: 0.6, gone: 0.75 * part(gone, 0.6, 1) });
        }
        return;
      }
      case 'echo': {
        if (from === undefined) return;
        const [sx, sz] = middleOf(from);
        const gone = ease(share);
        things.push({ shape: 'ring', x: mix(sx, x, gone), y: floorAt(cell) + 0.08 + 0.75 * Math.sin(Math.PI * gone), z: mix(sz, z, gone), size: 0.42 - 0.08 * gone, turn: 0, white: true, seed: 0.4, shine: 0.7, gone: part(share, 0.8, 1) });
        return;
      }
      case 'chest': {
        const box = byCell[cell]?.find(({ phase }) => phase === 'empty')?.thing;
        if (!box) return;
        things.push({ ...box, shape: 'coins', y: box.y + 0.1 + 0.05 * share, shine: 0.5 + 0.3 * Math.sin(passed / 60), gone: part(share, 0.6, 1) });
        // Gold flies out of it, high enough to be seen over whoever opens it.
        for (let i = 0; i < 9; i++) {
          const gone = part(passed, 260 + 70 * i, 1060 + 70 * i);
          if (gone <= 0 || gone >= 1) continue;
          const angle = i * 2.4;
          things.push({ shape: 'bead', x: box.x + 0.42 * gone * Math.cos(angle), y: box.y + 0.2 + 4 * (0.85 + 0.1 * (i % 3)) * gone * (1 - gone), z: box.z + 0.1 + 0.42 * gone * Math.sin(angle), size: 1.1, turn: 0, white: true, seed: 0.1, wide: 0.1, shine: 0.45, gone: part(gone, 0.8, 1) });
        }
        return;
      }
      case 'slam': {
        const arms = before.beast?.marks ?? [];
        const [raise, fall, sink] = [part(passed, 0, 250), part(passed, 250, 420), part(passed, 800, 1700)];
        beast(cell, arms, (lag) => 1 + 0.12 * raise * (1 - fall) - ease(within(sink * 1.2 - lag * 0.4, 0, 1)), fall - 0.25 * raise * (1 - fall));
        return;
      }
      case 'dive': {
        const arms = before.beast?.marks ?? [];
        const sink = part(passed, 450, 1500);
        beast(cell, arms, (lag) => 1 - ease(within(sink * 1.25 - lag * 0.5, 0, 1)), 0, -0.7 * Math.exp(-passed / 300), 0.22 * Math.sin(passed / 45) * Math.exp(-passed / 350));
        return;
      }
      default:
    }
  };
  /** From a cell to the place where a blow came from; towards the player when nobody knows. */
  const facing = (cell: number, from: number | undefined): number => {
    if (from === undefined || from === cell) return 0;
    const [[x, z], [fx, fz]] = [middleOf(cell), middleOf(from)];
    return Math.atan2(fx - x, fz - z);
  };

  const phaseOf = (terrain: number): Phase | undefined => (terrain === BUSH ? 'wood' : terrain === ISLAND ? 'full' : terrain === ROCK ? 'empty' : undefined);
  const phaseAt = (view: State, cell: number, now: number): Phase => {
    const wait = held.get(cell);
    if (wait && now < wait.until) return wait.phase;
    if (wait) held.delete(cell);
    const ground = view.terrain[cell] ?? UNKNOWN;
    // Where nobody has been the map tells of the wood; whether it still stands, and what is in a chest, nobody knows.
    if (ground === UNKNOWN) return map.terrain[cell] === BUSH ? 'wood' : 'coal';
    // What was a wood and is one no more has burnt.
    return phaseOf(ground) ?? 'coal';
  };

  /** How many points of the screen a cell takes. */
  const cellSize = (at: Eye): number => canvas.clientHeight / (2 * at.far * SLOPE);

  const arrange = (now: number, at: Eye): void => {
    things = [];
    [walking, hulls, ships] = [[], [], []];
    feet.fill(0);
    marks.fill(0);
    burnt.fill(0);
    nextCasts = new Map();
    isFar = cellSize(at) < FAR_PX;
    if (!scene || !decor) return;
    const { view } = scene;

    for (const { cell, kind } of scene.marks) {
      const isTaken = view.board[cell] !== 0 && cell !== view.beast?.at;
      const bit = kind === 'use' && isTaken ? MARK.grip : MARKS[kind];
      if (!bit) continue;
      mark(cell, bit);
    }
    for (const { at: cell } of view.shells) mark(cell, MARK.danger);
    if (view.beast) for (const cell of view.beast.marks) mark(cell, MARK.arms);

    // Those who are there, and those who are just leaving.
    for (const piece of view.pieces) {
      if (!piece) continue;
      if (acting(view, piece.id, now)) continue;
      if (piece.ship !== 0) continue;
      const share = piece.owner === 0 || piece.kind === KRAKEN ? 1 : (presence.get(piece.id)?.share ?? 1);
      standing(view, piece, now, 1 - share);
    }
    if (play) for (const id of play.tracks.keys()) if (!view.pieces[id]) acting(view, id, now);
    for (const [id, { piece, share }] of presence) if (!view.pieces[id] && share > 0) standing(play?.before ?? view, piece, now, 1 - share);
    for (const { act, at: start, before } of tails) {
      const passed = now - start;
      if (passed < 0) {
        // Until the blow the head is where it was.
        if (act.act === 'sight' && (act.what === 'dive' || act.what === 'slam')) beast(act.cell, before.beast?.marks ?? [], () => 1);
        continue;
      }
      if (act.act === 'loss') lose(act, passed, before);
      else sight(act, passed, before);
    }

    // Shells that wait in the air for their turn.
    for (const { at: cell } of view.shells) {
      if (tails.some(({ act }) => act.act === 'sight' && act.what === 'shell' && act.cell === cell)) continue;
      const [x, z] = middleOf(cell);
      things.push({ shape: 'shell', x, y: floorAt(cell) + HOVER + 0.05 * Math.sin(time * 2 + cell), z, size: 0.9, turn: time * 0.7, white: true, seed: 0.5 });
      cast(`b${cell}`, x, z, 0);
    }
    // Where the pirates will come from: a barrel with a black flag.
    const { raid, round } = view;
    if (raid && !raid.out && round >= raid.round - RAID_NEWS) {
      const [x, z] = middleOf(raid.at);
      const [y, tip] = [WATER + swellAt(x, z), [0.12 * Math.sin(time * 1.1), 0.1 * Math.sin(time * 0.9)] as [number, number]];
      things.push({ shape: 'barrel', x, y: y - 0.05, z, size: 1.5, turn: 0.4, white: false, nobody: true, seed: 0.3, tip });
      things.push({ shape: 'flag', x, y: y + 0.32, z, size: 1.7, turn: 0.5, white: false, nobody: true, seed: 0.3, tip });
      hulls.push(x, z, 0.25, 0.25);
    }

    // The land itself: it is always the same, so everybody knows it, also where nobody has been.
    for (const cell of cells) {
      const list = byCell[cell];
      if (!list) continue;
      const phase = phaseAt(view, cell, now);
      if (phase === 'coal' && map.terrain[cell] === BUSH) burnt[plot(cell)] = 1;
      // A chest comes out of the haze when it is found.
      const gone = phase === 'full' || phase === 'empty' ? part(haze.at(plot(cell)), THIN, 1) : 0;
      const aside = 1 - 0.42 * (parted.get(cell) ?? 0);
      for (const { thing, phase: only, small } of list) {
        if ((only && only !== phase) || (small && isFar)) continue;
        const fade = only && gone > 0 ? { gone } : {};
        if (only === 'empty') {
          const opening = tails.find(({ act }) => act.act === 'sight' && act.what === 'chest' && act.cell === cell);
          const open = opening ? ease(part(now - opening.at, 0, 480)) : 1;
          const [s, c] = [Math.sin(thing.turn), Math.cos(thing.turn)];
          things.push({ ...thing, shape: 'lid', y: thing.y + LID.high * thing.size, x: thing.x + s * LID.back * thing.size, z: thing.z + c * LID.back * thing.size, tip: [-s * 1.75 * open, -c * 1.75 * open], ...fade });
        }
        if (only === 'wood' && aside < 1) things.push({ ...thing, size: thing.size * aside });
        else things.push(only && gone > 0 ? { ...thing, gone } : thing);
      }
      cast(`f${cell}`, ...middleOf(cell), Math.ceil(gone * 5), phase.length, aside);
    }
    for (const cell of bridges) {
      const [x, z] = middleOf(cell);
      // It opens for a ship that comes, and closes behind it. For one in the fog it does not: that would tell of it.
      const open = Math.max(0, ...ships.map(([sx, sz, there]) => there * (1 - ease(part(Math.hypot(sx - x, sz - z), 0.6, 1.25)))));
      things.push(...leavesOf(camera, cell, open));
      cast(`l${cell}`, x, z, open);
    }
    for (const [cell, start] of scorched) {
      const share = 1 - (now - start) / SCORCH_MS;
      if (share <= 0) scorched.delete(cell);
      else burnt[plot(cell)] = Math.max(burnt[plot(cell)] ?? 0, Math.min(1, share * 2));
    }
  };
  /** The hinge of the lid of a chest. */
  const LID = { high: 0.185, back: -0.14 };

  const fly = (now: number, seconds: number): Puff[] => {
    dust = dust.filter(({ born, long }) => now - born < long);
    return dust.map((one) => {
      const share = (now - one.born) / one.long;
      one.speed[1] -= one.weight * seconds;
      for (const k of [0, 1, 2] as const) {
        one.speed[k] *= Math.exp(-2.2 * seconds);
        one.at[k] += one.speed[k] * seconds;
      }
      one.at[1] = Math.max(one.at[1], WATER);
      return { at: one.at, size: one.size * mix(1, 1 + one.grows, share), colour: one.colour, strength: one.strength * (1 - share) };
    });
  };

  /* The fog */

  /** Who of the own side goes where in this play: the haze opens around them, and closes where they are missed. */
  const lookouts = (acts: readonly Act[], now: number): { walks: Walk[]; gone: Gone[] } => {
    const [walks, gone]: [Walk[], Gone[]] = [[], []];
    for (const act of acts) {
      const from = now + act.at;
      if (act.act === 'loss') {
        const [x, z] = middleOf(act.piece.at);
        if (act.piece.owner === 0) gone.push({ x, z, at: from });
      } else if (act.act === 'move' && act.owner === 0) {
        const STEPS = 16;
        const place = (share: number): { x: number; z: number } => {
          if (act.way === 'sail') return voyage(act, share);
          if (act.way !== 'board' && act.way !== 'land') return flight(act, share);
          const [[ax, az], [bx, bz]] = [middleOf(act.path[0] as number), middleOf(act.path.at(-1) as number)];
          return { x: mix(ax, bx, share), z: mix(az, bz, share) };
        };
        walks.push({
          places: Array.from({ length: STEPS + 1 }, (_, i) => {
            const { x, z } = place(i / STEPS);
            return { x, z, at: from + (act.long * i) / STEPS };
          }),
        });
      } else if (act.act === 'arrival' && (scene?.view.pieces[act.id]?.owner ?? 1) === 0) {
        const [x, z] = middleOf(act.cell);
        walks.push({ places: [{ x, z, at: from }] });
      }
    }
    return { walks, gone };
  };
  const veil = (view: State, now: number, isDawn: boolean): void => {
    const goal = cells.map((cell) => {
      // Around somebody who must be seen the haze is thin.
      const isKnown = view.terrain[cell] !== UNKNOWN || pieceAt(view, cell) !== undefined;
      return view.seen[0][cell] || view.round >= view.rules.dawn ? 0 : isKnown ? THIN : 1;
    });
    const { walks, gone } = lookouts(play?.at === now ? play.acts : [], now);
    if (isDawn) {
      const [x, z] = middleOf(view.map.castles[0][4] ?? 0);
      walks.push({ places: [{ x, z, at: now }], pace: 75 });
    }
    haze.settle(Float32Array.from(goal), now, walks, gone);
  };
  const blow = (now: number): boolean => {
    if (!isBare && !calm.matches) return haze.blow(now);
    const isNew = isBare || haze.moves;
    haze.jump();
    isBare = false;
    return isNew;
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

  const settle = (now: number): void => {
    if (!play) return;
    const t = now - play.at;
    if (play.acts.some((act) => (act.act === 'move' || act.act === 'arrival') && t < act.at + act.long)) return;
    if ([...play.tracks.values()].flat().some((act) => t < act.at + act.long)) return;
    for (const act of play.acts) land(act);
    play = undefined;
  };
  /** What an act leaves behind for good. */
  const land = (act: Act): void => {
    if (act.act !== 'move' || act.way !== 'sail') return;
    const { turn } = voyage(act, 1);
    headings.set(act.id, turn);
  };

  const tick = (now: number): void => {
    frame = 0;
    if (!picture || !ready || !scene || !eye || !seen || signal.aborted) return;
    if (!able()) return broken ? undefined : wake();
    const isBusy = play !== undefined || tails.length > 0 || cues.length > 0 || dust.length > 0 || going !== undefined || haze.moves || fingers.size > 0 || scorched.size > 0 || now - touched < 900;
    const least = isBusy ? LIVELY_MS : QUIET_MS;
    // A screen of 120 pictures in a second gets every second one.
    if (now - clock < least - 4) return wake();
    const passed = Math.min(100, now - clock);
    clock = now;
    const idle = isBusy ? 0 : now - touched;
    const pace = calm.matches ? 0 : 1 - part(idle, CALM_MS, CALM_MS + SETTLE_MS);
    time += (passed / 1000) * pace;

    if (going) {
      const share = calm.matches ? 1 : within((now - going.at) / GLIDE_MS, 0, 1);
      eye = share >= 1 ? going.to : between(going.from, going.to, ease(share));
      if (share >= 1) going = undefined;
      events.looked(eye, aspect());
    }
    const due = cues.filter(({ at }) => at <= now);
    if (due.length > 0) {
      cues = cues.filter(({ at }) => at > now);
      for (const { run } of due) run(now);
    }
    tails = tails.filter(({ act, at }) => now - at < act.long);
    settle(now);
    for (const [id, one] of presence) {
      const wanted = scene.view.pieces[id] ? 1 : 0;
      one.share = calm.matches ? wanted : wanted ? Math.min(1, one.share + passed / 420) : Math.max(0, one.share - passed / 420);
      if (one.share === wanted && !wanted) presence.delete(id);
    }
    if (blow(now)) picture.haze(haze.data);
    const { view } = scene;
    let settling = false;
    const towardsGoal = (list: Map<number, number>, key: number, goal: number, pace_: number): void => {
      const is = list.get(key) ?? 0;
      const next = calm.matches ? goal : is < goal ? Math.min(goal, is + passed / pace_) : Math.max(goal, is - passed / pace_);
      if (next === 0) list.delete(key);
      else list.set(key, next);
      if (next !== goal) settling = true;
    };
    for (const piece of view.pieces) if (piece?.owner === 0) towardsGoal(weary, piece.id, !play && view.side === 0 && piece.done && !view.end ? 0.36 : 0, 900);
    // The trees also make room for a mark, or nobody would see it.
    const wanted = new Set(scene.marks.filter(({ kind }) => TARGETS.includes(kind)).map(({ cell }) => cell));
    for (const cell of cells) {
      if (map.terrain[cell] !== BUSH) continue;
      const isFull = view.board[cell] !== 0 || wanted.has(cell);
      if (isFull || parted.has(cell)) towardsGoal(parted, cell, isFull ? 1 : 0, 350);
    }
    const lurks = view.beast && view.beast.marks.length === 0;
    if (view.beast) {
      const [x, z] = middleOf(view.beast.at);
      shadow ??= { x, z, dark: 0 };
      const step = calm.matches ? 1 : 1 - Math.exp(-passed / 350);
      shadow = { x: mix(shadow.x, x, step), z: mix(shadow.z, z, step), dark: mix(shadow.dark, lurks ? 0.95 : 0.5, step) };
    } else if (shadow) shadow = shadow.dark < 0.03 || calm.matches ? undefined : { ...shadow, dark: shadow.dark * Math.exp(-passed / 250) };

    arrange(now, eye);
    const stirred: [number, number][] = [];
    for (const [key, one] of nextCasts) {
      const old = casts.get(key);
      if (old?.sign === one.sign) continue;
      stirred.push([one.x, one.z]);
      if (old) stirred.push([old.x, old.z]);
    }
    for (const [key, { x, z }] of casts) if (!nextCasts.has(key)) stirred.push([x, z]);
    casts = nextCasts;
    const wall = scene.marks.find(({ kind }) => kind === 'walls');
    picture.draw(things, {
      view: viewOf(eye, canvas.width / canvas.height),
      style: LOOK,
      time,
      feet,
      marks,
      burnt,
      walking,
      hulls,
      puffs: fly(now, passed / 1000),
      stirred,
      ...(shadow ? { beast: [shadow.x, shadow.z, shadow.dark, time * 0.12] } : {}),
      ...(wall ? { walls: [...middleOf(wall.cell), 2.45] } : {}),
    });

    measure(now, passed, least);
    const isDone = !isBusy && !settling && (calm.matches || idle > CALM_MS + SETTLE_MS) && ![...presence.values()].some(({ share }) => share < 1);
    if (isDone) rest();
    else wake();
  };

  /** Nothing moves any more: not a single picture is drawn until something happens. The tests wait for this too. */
  const rest = (): void => {
    canvas.dataset.rest = JSON.stringify(eye);
    [frames, since, slow] = [0, 0, 0];
    events.speed(undefined);
  };

  /** Counts pictures, and makes them coarser when the phone does not keep up. */
  const measure = (now: number, passed: number, least: number): void => {
    frames++;
    if (passed > least * 1.35 && passed < 100) slow++;
    if (since === 0) since = now;
    if (now - since < 1000) return;
    events.speed(Math.round((frames * 1000) / (now - since)));
    const isSlow = slow > frames * 0.4;
    good = isSlow || slow > frames * 0.05 ? 0 : good + 1;
    if (isSlow && dense > 1) {
      dense = Math.max(1, dense * 0.86);
      resize();
    } else if (good > 6 && raised < 2 && least === LIVELY_MS && dense < Math.min(DENSEST, window.devicePixelRatio)) {
      // It was only a moment: once or twice it may try to be finer again.
      raised++;
      good = 0;
      dense = Math.min(DENSEST, window.devicePixelRatio, dense / 0.86);
      resize();
    }
    [frames, since, slow] = [0, now, 0];
  };

  const wake = (): void => {
    if (frame !== 0 || signal.aborted || !seen) return;
    delete canvas.dataset.rest;
    frame = requestAnimationFrame(tick);
  };
  const stir = (): void => {
    touched = performance.now();
    wake();
  };

  const start = (): Eye | undefined => {
    if (!scene || canvas.clientHeight === 0) return undefined;
    const own = scene.view.pieces.filter((piece) => piece?.owner === 0 && piece.ship === 0) as Piece[];
    const king = kingCell(map, 0);
    // The big map has no room for the ship in this picture. On a small one it stands close to the army.
    if (map.alike) return beginning(own.filter(({ kind }) => kind !== FRIGATE).map(({ at }) => at), king, aspect());
    return beginning(own.map(({ at }) => at), king, aspect(), 1.3);
  };
  const resize = (): void => {
    const [wide, high] = [Math.round(canvas.clientWidth * dense), Math.round(canvas.clientHeight * dense)];
    if (wide === 0 || high === 0) return;
    if (wide !== canvas.width || high !== canvas.height) {
      canvas.width = wide;
      canvas.height = high;
    }
    eye = eye ? kept(eye, aspect()) : start();
    if (eye) events.looked(eye, aspect());
    wake();
  };

  const look = (next: Eye | undefined): void => {
    if (!next || !eye) return;
    going = { from: eye, to: kept(next, aspect()), at: performance.now() };
    stir();
  };

  /* Fingers */

  interface Finger {
    x: number;
    y: number;
  }
  const fingers = new Map<number, Finger>();
  let down: Finger | undefined;
  let lastTap: { x: number; y: number; cell: number; behind: number } | undefined;
  const inPicture = ({ x, y }: Finger): [number, number] => {
    const box = canvas.getBoundingClientRect();
    return [(x - box.left) / box.width, (y - box.top) / box.height];
  };
  const bodies = (view: State): Body[] =>
    view.pieces.flatMap((piece): Body[] => {
      if (!piece || piece.ship !== 0) return [];
      const { at, kind } = piece;
      const [x, z] = middleOf(at);
      if (kind === KRAKEN) return [{ cell: at, x, z, low: WATER, tall: 1.05, wide: 0.42 }];
      if (isShip(kind)) return [{ cell: at, x, z, low: WATER, tall: 1, wide: 0.36 }];
      return [{ cell: at, x, z, low: floorAt(at), tall: tallOf(kind), wide: 0.29 }];
    });
  const tap = (finger: Finger): void => {
    if (!scene || !eye) return;
    const targets = new Set(scene.marks.filter(({ kind }) => TARGETS.includes(kind)).map(({ cell }) => cell));
    const { cell, behind } = pick(rayAt(viewOf(eye, aspect()), ...inPicture(finger)), bodies(scene.view), targets, camera);
    const again = lastTap && Math.hypot(lastTap.x - finger.x, lastTap.y - finger.y) < 2 * TAP_PX && lastTap.cell === cell && cell !== behind && behind >= 0;
    const meant = again ? behind : cell;
    lastTap = again || cell < 0 ? undefined : { ...finger, cell, behind };
    if (meant >= 0) events.tap(meant);
  };
  const listen = <Name extends keyof HTMLElementEventMap>(name: Name, react: (event: HTMLElementEventMap[Name]) => void, passive = true): void =>
    canvas.addEventListener(name, react as EventListener, { signal, passive });
  listen('pointerdown', (event) => {
    if (event.button !== 0 || fingers.size === 2) return;
    canvas.setPointerCapture(event.pointerId);
    fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    down = fingers.size === 1 ? { x: event.clientX, y: event.clientY } : undefined;
    going = undefined;
    stir();
  });
  listen('pointermove', (event) => {
    const was = fingers.get(event.pointerId);
    if (!was || !eye) return;
    const now = { x: event.clientX, y: event.clientY };
    if (down) {
      if (Math.hypot(now.x - down.x, now.y - down.y) < TAP_PX) return;
      // From here on the map goes with the finger, without a jump over the first pixels.
      down = undefined;
      lastTap = undefined;
      fingers.set(event.pointerId, now);
      return;
    }
    const other = [...fingers].find(([id]) => id !== event.pointerId)?.[1];
    fingers.set(event.pointerId, now);
    if (other) {
      const line = (finger: Finger): [number, number] => [finger.x - other.x, finger.y - other.y];
      const [a, b] = [line(was), line(now)];
      const [far, near] = [Math.max(24, Math.hypot(...a)), Math.max(24, Math.hypot(...b))];
      const spin = nearTurn(Math.atan2(a[1], a[0]), Math.atan2(b[1], b[0]));
      const [from, to] = [was, now].map((finger) => inPicture({ x: (finger.x + other.x) / 2, y: (finger.y + other.y) / 2 })) as [[number, number], [number, number]];
      const [dx, dy] = [now.x - was.x, now.y - was.y];
      // Fingers side by side that go up or down together, without turning or parting, tilt the map.
      const isFlat = Math.abs(b[0]) > Math.abs(b[1]) * 1.4;
      const side = other === lean?.other && Math.sign(lean.dy) === Math.sign(dy) && isFlat && performance.now() - lean.at < 90;
      lean = { other: now, dy, at: performance.now() };
      if (side && Math.abs(dy) > Math.abs(dx) * 1.2) eye = leaned(eye, aspect(), (dy + (lastDy ?? 0)) / 2 / canvas.clientHeight);
      else eye = pinched(eye, aspect(), near / far, spin, from, to);
      lastDy = dy;
    } else eye = pushed(eye, aspect(), inPicture(was), inPicture(now));
    events.looked(eye, aspect());
    stir();
  });
  /** Of two fingers: the one that moved last, and how. */
  let lean: { other: Finger; dy: number; at: number } | undefined;
  let lastDy: number | undefined;
  const release = (event: PointerEvent, counts: boolean): void => {
    if (!fingers.delete(event.pointerId)) return;
    if (counts && down) tap(down);
    down = undefined;
    lean = undefined;
    stir();
  };
  listen('pointerup', (event) => release(event, true));
  listen('pointercancel', (event) => release(event, false));
  listen(
    'wheel',
    (event) => {
      event.preventDefault();
      if (!eye) return;
      const place = inPicture({ x: event.clientX, y: event.clientY });
      going = undefined;
      eye = event.shiftKey ? kept({ ...eye, yaw: eye.yaw + (event.deltaY + event.deltaX) / 600 }, aspect()) : pinched(eye, aspect(), Math.exp(-event.deltaY * (event.ctrlKey ? 0.01 : 0.0016)), 0, place, place);
      events.looked(eye, aspect());
      stir();
    },
    false,
  );

  /* The graphics chip */

  const give = (state: BoardState, error?: unknown): void => {
    if (signal.aborted) return;
    if (error !== undefined) console.error(error);
    events.tell(state);
  };
  const build = (): boolean => {
    if (!decor || !shapes) return false;
    const { land, posts } = decor;
    picture = createPicture(canvas, land, { shadow: 4096, fine: 20, haze: HAZE });
    if (!picture) return false;
    for (const [name, shape] of shapes) picture.shape(name, shape);
    for (const cell of cells) {
      if (!byCell[cell]?.some(({ thing }) => thing.shape === `mountain ${cell}`)) continue;
      const [x, z] = middleOf(cell);
      const shape = mountainsOf(land, plot(cell));
      picture.shape(`mountain ${cell}`, { ...shape, vertices: shape.vertices.map((point) => ({ ...point, at: [point.at[0] - x, point.at[1], point.at[2] - z] as Vec })) });
    }
    picture.ground(posts);
    casts = new Map();
    isBare = true;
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
  calm.addEventListener('change', stir, { signal });
  let near = true;
  const show = (): void => {
    seen = near && !document.hidden;
    if (seen) stir();
    else {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  };
  const watcher = new IntersectionObserver((entries) => {
    near = entries.at(-1)?.isIntersecting ?? false;
    show();
  });
  watcher.observe(canvas);
  document.addEventListener('visibilitychange', show, { signal });
  watchSize(canvas, resize, signal);

  const load = async (): Promise<Map<string, Shape>> => {
    const [props, ...pieces] = await Promise.all([
      loadProps(),
      ...PIECES.map(async (name) => [name, await dressedShape(name)] as const),
      ...VARIATIONS.map(async (name) => [name, await variationShape(name)] as const),
    ]);
    const all = new Map<string, Shape>([...props, ...pieces]);
    const [chest, bridge] = [props.get('chest'), props.get('bridge')];
    if (chest) {
      const { box, lid } = opened(chest, LID.high, LID.back);
      all.set('box', box);
      all.set('lid', lid);
    }
    if (bridge) all.set('leaf', leaf(bridge, DECK.foot, DECK.top));
    const own: [string, () => Shape][] = [
      ['corsair', pirate],
      ['head', krakenHead],
      ['arm', krakenArm],
      ['shield', shield],
      ['shell', shell],
      ['ice', ice],
      ['shard', shard],
      ['ring', ring],
      ['bead', bead],
      ['stump', stump],
      ['coins', coins],
    ];
    for (const [name, make] of own) all.set(name, make());
    for (const name of Object.values(NAMES)) {
      const shape = all.get(name);
      if (shape) all.set(far(name), coarser(shape, 0.07));
    }
    return all;
  };
  const begin = (): void => {
    decor = decorOf(map);
    byCell = [];
    for (const one of decor.fixtures) (byCell[one.cell] ??= []).push(one);
    bridges = cells.filter((cell) => map.terrain[cell] === BRIDGE);
    load()
      .then(async (all) => {
        shapes = all;
        if (signal.aborted) return;
        if (!build()) return give('unsupported');
        while (!able()) {
          if (signal.aborted || broken) return;
          await new Promise((done) => setTimeout(done, 16));
        }
        ready = true;
        resize();
        give('ready');
        stir();
      })
      .catch((error: unknown) => give('failed', error));
  };

  const put = (next: Scene, happened: readonly Happening[]): void => {
    const old = scene?.view;
    const { view } = next;
    scene = next;
    if (!decor) begin();
    for (const piece of view.pieces) {
      if (piece && isShip(piece.kind) && !headings.has(piece.id)) headings.set(piece.id, piece.owner === 0 ? Math.PI - 0.35 : piece.owner === 1 ? 0.35 : xOf(piece.at) < map.width / 2 ? Math.PI / 2 : -Math.PI / 2);
    }
    const now = performance.now();
    const chosen = next.marks.find(({ kind }) => kind === 'chosen');
    const who = chosen && pieceAt(view, chosen.cell);
    if (!who) lifted = undefined;
    else if (lifted?.id !== who.id) lifted = { id: who.id, at: calm.matches ? -1e6 : now };
    if (view !== old) {
      // The last order is played to its end at once; only what falls goes on falling.
      if (play) {
        for (const act of play.acts) land(act);
        play = undefined;
        cues = [];
      }
      if (old && ready && !calm.matches && happened.length > 0) {
        const { acts } = playOf(happened, old, view, map.terrain);
        const tracks = new Map<number, (Move | Loss | Arrival)[]>();
        for (const act of acts) {
          if (act.act === 'sight') {
            tails.push({ act, at: now + act.at, before: old });
            continue;
          }
          const id = act.act === 'loss' ? act.piece.id : act.id;
          if (act.act === 'loss') {
            // Until the blow it stands there; then it falls, whatever happens next.
            tails.push({ act, at: now + act.at, before: old });
            tracks.set(id, [...(tracks.get(id) ?? []), { ...act, long: 0 }]);
          } else tracks.set(id, [...(tracks.get(id) ?? []), act]);
        }
        play = { acts, at: now, tracks, before: old };
        for (const act of acts) cue(act, now);
        for (const act of acts) {
          if (act.act !== 'sight' || (act.what !== 'blast' && act.what !== 'chest')) continue;
          const phase = phaseOf(old.terrain[act.cell] ?? 0);
          if (phase) held.set(act.cell, { phase, until: now + act.at + (act.what === 'blast' ? 260 : 0) });
        }
      } else if (old && calm.matches) for (const act of playOf(happened, old, view, map.terrain).acts) land(act);
      for (const list of [old?.pieces ?? [], view.pieces]) {
        for (const piece of list) {
          if (!piece || piece.owner === 0 || piece.kind === KRAKEN || piece.ship !== 0) continue;
          const known = presence.get(piece.id);
          if (known) known.piece = piece;
          else if (!old?.pieces[piece.id] && old && !play?.tracks.has(piece.id)) presence.set(piece.id, { piece, share: 0 });
          else presence.set(piece.id, { piece, share: 1 });
        }
      }
      // Whoever was taken or has walked away before our eyes is no ghost.
      for (const { id = 0, what } of happened) if (['hit', 'sink', 'go', 'board'].includes(what) && !view.pieces[id]) presence.delete(id);
      for (const piece of view.pieces) {
        if (!piece?.frozen) {
          if (piece) frozenAt.delete(piece.id);
        } else if (!frozenAt.has(piece.id)) {
          const frost = play?.acts.find((act) => act.act === 'sight' && act.what === 'frost' && act.id === piece.id);
          frozenAt.set(piece.id, frost ? now + frost.at + 380 : -1e6);
        }
      }
      veil(view, now, happened.some(({ what }) => what === 'dawn'));
    }
    if (!eye) resize();
    stir();
  };

  /** Where the eye is, or where it is just going. */
  const aim = (): Eye | undefined => going?.to ?? eye;
  return {
    put,
    show(cell) {
      const now = aim();
      if (now && !isInSight(now, aspect(), cell)) look(towards(now, aspect(), cell));
    },
    goTo(cell) {
      const now = aim();
      if (now) look(towards(now, aspect(), cell));
    },
    whole() {
      look(camera.whole(aspect(), 0, SLANT));
    },
    above() {
      const now = aim();
      if (now) look({ ...now, yaw: 0, pitch: now.pitch > 1.45 ? SLANT : Math.PI / 2 - 0.02 });
    },
    home() {
      if (scene) look({ ...towards({ x: 0, z: 0, yaw: 0, pitch: SLANT, far: 24 }, aspect(), kingCell(scene.view.map, 0)), yaw: 0 });
    },
    close() {
      closing.abort();
      watcher.disconnect();
      cancelAnimationFrame(frame);
      clearTimeout(waiting);
      picture?.free();
    },
  };
}
