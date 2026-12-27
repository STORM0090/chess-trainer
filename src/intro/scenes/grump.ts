// The first world: the title CHESS TRAINER like a gate in a gloomy hall, behind it the king who hates chess.
// A double bongcloud stands on his table, and a stopwatch runs for 2.13 seconds.

import { after as then, spinOf, type Spin } from '../../chess2/flip/space.ts';
import type { Piece } from '../../ui/piece3d/pieces.ts';
import type { Vec } from '../../ui/piece3d/shape.ts';
import { kingBodies } from '../king.ts';
import { after, along, ease, lotOf, mix, part, slowDown, speedUp, tremble } from '../moves.ts';
import { ROOM } from '../props.ts';
import type { Score } from '../score.ts';
import type { Body, Glow, Light, Shot } from '../stage.ts';
import { dimmed, tone } from '../tones.ts';
import { edgesAt, reach, tallness, viewOf, type Eye } from '../view.ts';
import { lineBodies, wideOf } from '../words.ts';

const unit = (v: Vec): Vec => {
  const long = Math.hypot(...v);
  return [v[0] / long, v[1] / long, v[2] / long];
};
const [X, Y, Z]: [Vec, Vec, Vec] = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];

const LIGHT: Light = {
  key: unit([-0.66, 0.5, 0.52]),
  keyTone: [1.32, 1.48, 1.72],
  soft: 0.05,
  sky: [0.095, 0.13, 0.19],
  ground: [0.035, 0.04, 0.055],
  rim: unit([0.72, 0.42, -0.5]),
  rimTone: [1.7, 0.85, 0.3],
  haze: { tone: [0.06, 0.09, 0.14], thick: 0.032, from: 1.5, low: 0.5 },
  panes: { wall: -ROOM.wide, z: ROOM.panes.z, y: ROOM.panes.y, wide: ROOM.panes.wide, high: ROOM.panes.high, step: ROOM.panes.step, rows: ROOM.panes.rows, veil: 0.12 },
};
const IVORY = tone('#f6eedb');
const BRASS = tone('#d6a04a');
const RED = tone('#e0321f');
const DARK_RED = tone('#8c160e');
const LIGHT_PIECES = tone('#f3e6c8');
const DARK_PIECES = tone('#4a2a1a');
const GLOOM = { high: tone('#0b1018'), middle: tone('#1a2432'), low: tone('#0b0f16'), soft: 0.5 };

/** Where the title stands, and the height of the eye. */
const GATE = 4.2;
const SIGHT = 2.35;

const eyeAt = (score: Score, time: number, tall: number): Eye => {
  const { open, words, cover } = score;
  const first = words[0] ?? 0;
  const z = along(time, [
    [open - 0.2, 12.6],
    [open + 0.18, mix(11.2, 11.7, tall)],
    [first - 0.12, mix(8.6, 9.3, tall)],
    [first + 0.05, 5.2],
    [first + 0.3, mix(2.4, 0.9, tall)],
    [cover - 0.4, mix(1.1, -0.75, tall)],
    [cover + 0.1, mix(-0.4, -1.9, tall)],
  ]);
  const settle = ease(part(time, first - 0.1, first + 0.5));
  const y = mix(SIGHT, mix(2.05, 2.2, tall), settle);
  // Each word shakes the room.
  const shake = words.reduce((sum, moment, i) => sum + tremble(time, moment, 0.05, 75, i), 0);
  return {
    at: [0.35 * Math.sin(time * 1.3) * (1 - settle) + 0.03 * shake, y + 0.05 * shake, z],
    to: [0, mix(SIGHT, mix(2.65, 3.35, tall), settle) + 0.03 * shake, z - 8],
    field: 40,
    roll: 0.012 * shake + 0.02 * Math.sin(time * 2.1),
  };
};

/** How long the watch has run, and whether it stands. */
export const watchAt = ({ clock: [start, stop] }: Score, time: number): { seconds: number; stopped: boolean } => ({
  seconds: Math.min(stop, Math.max(start, time)) - start,
  stopped: time >= stop,
});

/** The pieces of 1.e4 e5 2.Ke2 Ke7, rank by rank from white's side; a cloud lies under both kings. */
const RANKS = ['RNBQ.BNR', 'PPPPKPPP', '........', '....P...', '....p...', '........', 'ppppkppp', 'rnbq.bnr'];
const BOARD: { piece: Piece; dark: boolean; at: Vec }[] = RANKS.flatMap((row, rank) =>
  [...row].flatMap((sign, file) => (sign === '.' ? [] : [{ piece: sign.toLowerCase() as Piece, dark: sign === sign.toLowerCase(), at: [file - 3.5, 0, 3.5 - rank] as Vec }])),
);

/** `beside`: how far the board is from the middle of the table. */
function tableBodies(at: Vec, spin: Spin, big: number, beside: number, time: number, score: Score): Body[] {
  const size = 0.158;
  const put = (local: Vec): Vec => {
    const [c, s] = [1 - 2 * spin[1] * spin[1], 2 * spin[1] * spin[3]];
    return [at[0] + local[0] * c + local[2] * s, at[1] + local[1], at[2] + local[2] * c - local[0] * s];
  };
  const jump = (seed: number): number => score.words.reduce((sum, moment) => sum + Math.max(0, tremble(time, moment, 0.06, 40, seed)), 0);
  const bodies: Body[] = [
    { mesh: 'table', at, spin, size: big },
    { mesh: 'board', at: put([beside, 0.075, 0]), spin, size, mirrored: false },
  ];
  BOARD.forEach(({ piece, dark, at: field }, i) => {
    const isKing = piece === 'k';
    const float = isKing ? 0.62 + 0.1 * Math.sin(time * 5 + i) : 0;
    const p = put([beside + field[0] * size, 0.078 + (float + 0.25 * jump(i)) * size, field[2] * size]);
    const turn = then(spin, spinOf(Y, dark ? 0.3 : Math.PI + 0.3));
    bodies.push({ mesh: `small ${piece}`, at: p, spin: isKing ? then(turn, spinOf(Z, 0.09 * Math.sin(time * 4 + i))) : turn, size: size * (isKing ? 1.12 : 0.92), tone: dark ? DARK_PIECES : LIGHT_PIECES, mirrored: false });
    if (isKing) bodies.push({ mesh: 'cloud', at: put([beside + field[0] * size, 0.078 + 0.34 * size, field[2] * size]), spin: turn, size: size * 1.05, tone: [0.95, 0.97, 1], glow: 0.05, mirrored: false });
  });
  return bodies;
}

const DIGIT = 0.62;
function watchBodies(at: Vec, spin: Spin, size: number, seconds: number, stopped: number): Body[] {
  const [s, c] = [2 * spin[1] * spin[3], 1 - 2 * spin[1] * spin[1]];
  const put = ([x, y, z]: Vec): Vec => [at[0] + (x * c + z * s) * size, at[1] + y * size, at[2] + (z * c - x * s) * size];
  // The digits stand still: each has a place of its own width.
  const text = (Math.floor(seconds * 100 + 1e-6) / 100).toFixed(2);
  const bodies: Body[] = [
    { mesh: 'watch', at, spin, size },
    { mesh: 'hand', at: put([0, 0.36, 0.19]), spin: then(spin, spinOf(Z, -((seconds % 1) * 2 * Math.PI))), size: size * 0.32, cast: false },
  ];
  const slots = [-0.55, -0.23, 0.1, 0.53];
  [...text].forEach((sign, i) => {
    bodies.push({ mesh: `flat ${sign}`, at: put([(slots[i] ?? 0) * 1.02, -0.5, 0.2]), spin, size: size * DIGIT, tone: stopped > 0 ? RED : tone('#1b1d24'), side: DARK_RED, glow: 0.35 * stopped, cast: false });
  });
  return bodies;
}

export function grumpShot(score: Score, time: number, aspect: number): Shot {
  const tall = tallness(aspect);
  const { open, words, clock } = score;
  const [first = 0, second = 0, third = 0] = words;
  const eye = eyeAt(score, time, tall);
  const bodies: Body[] = [{ mesh: 'room', at: [0, 0, 0], cast: false }];
  const glows: Glow[] = [];

  /* The title is a gate: its two lines come together, stand, and make way */
  // As wide as the picture just before the eye flies through.
  const wide = Math.min(5.3, 1.94 * reach(eye.field, eyeAt(score, open + 0.5, tall).at[2] - GATE, aspect)[0]);
  const [upper, lower] = [wide / wideOf('CHESS'), wide / wideOf('TRAINER')];
  if (eye.at[2] > GATE - 1.5) {
    const opened = speedUp(part(time, first - 0.2, first + 0.12), 1.7);
    // Right before the eye the letters are in the shade: big white stripes that rush past would flicker.
    const shade = mix(1, 0.4, ease(part(time, first - 0.3, first - 0.1)));
    const line = (text: string, y: number, size: number, way: number, seed: number): void => {
      bodies.push(
        ...lineBodies({
          text,
          at: [0, y + way * 3.1 * opened, GATE],
          size,
          tone: dimmed(IVORY, shade),
          side: dimmed(BRASS, shade),
          each: (i, count) => {
            // They fly in from both sides of the eye and hit their places one after the other.
            const come = part(time, open - 0.1 + 0.02 * i, open + 0.13 + 0.02 * i);
            const left = 1 - slowDown(come, 2.4);
            const off = i - (count - 1) / 2;
            return {
              by: [off * 0.5 * left, way * left * 0.9 + 0.16 * way * opened * Math.abs(off), left * (2.2 + lotOf(i, seed)) + opened * lotOf(i, seed + 3)],
              spin: then(spinOf(X, -way * (0.9 * left + 0.75 * opened)), spinOf(Y, off * 0.22 * (left + opened))),
              glow: 0.25 * after(time, open + 0.13 + 0.02 * i, 0.07),
            };
          },
        }),
      );
    };
    line('CHESS', SIGHT + 0.11, upper, 1, 1);
    line('TRAINER', SIGHT - 0.11 - lower, lower, -1, 2);
  }

  /* The king: he leans with his back against the wall and says it word by word */
  const kingAt: Vec = [mix(-2.35, 0, tall), 0, mix(-6.6, -6.75, tall)];
  const shout = words.reduce((most, moment, i) => Math.max(most, time < moment - 0.05 ? 0 : ease(part(time, moment - 0.05, moment)) * (1 - ease(part(time, moment + (i === 2 ? 0.16 : 0.07), moment + (i === 2 ? 0.28 : 0.15))))), 0);
  const hop = words.reduce((sum, moment) => sum + Math.max(0, Math.sin(part(time, moment - 0.1, moment) * Math.PI)) * 0.16, 0);
  const squash = words.reduce((sum, moment) => sum - 0.13 * after(time, moment, 0.05) * Math.cos((time - moment) * 40), 0);
  const tired = ease(part(time, third + 0.25, third + 0.5));
  const looks = ease(part(time, clock[1] - 0.02, clock[1] + 0.06));
  bodies.push(
    ...kingBodies({
      at: [kingAt[0], hop, kingAt[2]],
      size: 1.4,
      spin: then(spinOf(Y, mix(0.22, 0.05, tall) + 0.1 * Math.sin(time * 1.7)), spinOf(X, -0.07 + 0.16 * shout)),
      stretch: 1 + squash + 0.05 * hop,
      bend: 0.05 + 0.04 * tired,
      way: Math.PI / 2,
      face: {
        shut: mix(mix(0.42, 0.18, shout), 0.62, tired * (1 - looks)),
        look: [mix(0, mix(0.7, -0.55, tall), looks), mix(0.05, -0.55, looks)],
        brow: mix(0.75, 1, shout),
        lift: -0.5 * shout + 0.7 * looks,
        mouth: 0.9,
        shout,
      },
    }),
  );

  /* The words hit the wall */
  const wall = ROOM.back + 0.32;
  const say = (text: string, moment: number, x: number, y: number, size: number): void => {
    const come = part(time, moment - 0.1, moment);
    if (come <= 0) return;
    const near = 1 - speedUp(come, 1.6);
    bodies.push(
      ...lineBodies({
        text,
        at: [x, y + near * 0.6, wall + 6.5 * near],
        size: size * (1 + 0.5 * near),
        // Out of the shade behind the eye, and alight when it hits.
        tone: dimmed(RED, mix(1, 0.3, near)),
        side: dimmed(DARK_RED, mix(1, 0.3, near)),
        glow: 0.16 * (1 - near) + 0.6 * after(time, moment, 0.06),
        each: (i) => ({ spin: spinOf(Z, 0.05 * (lotOf(i, moment) - 0.5) + 0.05 * tremble(time, moment, 0.08, 60, i)), by: [0, 0, 0.06 * tremble(time, moment, 0.07, 70, i + 4)] }),
      }),
    );
    // Plaster flies off around it.
    const age = time - moment;
    const half = (wideOf(text) * size) / 2;
    if (age >= 0 && age < 0.7) {
      for (let k = 0; k < 14; k++) {
        const [a, r] = [lotOf(k, moment) * 2 * Math.PI, 0.6 + lotOf(k, moment + 1)];
        const spread = slowDown(age / 0.7, 2);
        glows.push({
          kind: 'smoke',
          at: [x + Math.cos(a) * (half * 0.9 + spread * r), y + size / 2 + Math.sin(a) * (size * 0.5 + spread * r * 0.8) - 0.3 * age, wall - 0.12],
          size: 0.25 + 0.75 * spread,
          tone: [0.5, 0.56, 0.64],
          thick: 0.7 * (1 - age / 0.7),
        });
      }
    }
  };
  const iHate = (middle: number, y: number, size: number): void => {
    const [one, two] = [wideOf('I') * size, wideOf('HATE') * size];
    const left = middle - (one + 0.5 + two) / 2;
    say('I', first, left + one / 2, y, size);
    say('HATE', second, left + one + 0.5 + two / 2, y, size);
  };
  if (tall <= 0.5) {
    iHate(1.2, 3.78, 1.62);
    say('CHESS', third, 1.2, 2.14, 1.46);
  } else if (aspect < 0.66) {
    say('I', first, 0, 6.24, 1.12);
    say('HATE', second, 0, 4.74, 1.36);
    say('CHESS', third, 0, 3.46, 1.14);
  } else {
    // A tablet has room for two lines only.
    iHate(0, 4.74, Math.min(1.36, edgesAt(eyeAt(score, clock[1] + 0.05, tall), wall, aspect)[1] - 4.84));
    say('CHESS', third, 0, 3.46, 1.14);
  }
  // His rating, on a small plate of brass.
  const plate: Vec = [kingAt[0] + mix(-1.7, 1.62, tall), mix(2.5, 2.45, tall), ROOM.back + 0.05];
  bodies.push({ mesh: 'plate', at: plate, size: 1.02, tone: BRASS, mirrored: false });
  for (const [text, y] of [['ELO', 0.05], ['2785', -0.33]] as const) {
    bodies.push(...lineBodies({ text, at: [plate[0], plate[1] + y, plate[2] + 0.075], size: 0.29, tone: tone('#2a1a0c'), side: tone('#2a1a0c'), flat: true }));
  }

  /* His table: the double bongcloud, and the watch */
  const top = 1.075;
  const tableAt: Vec = [mix(0.95, 0.42, tall), top, mix(-3.3, -4, tall)];
  bodies.push(...tableBodies(tableAt, spinOf(Y, mix(-0.12, -0.16, tall)), mix(1.02, 0.88, tall), mix(-0.4, 0.16, tall), time, score));
  const { seconds, stopped } = watchAt(score, time);
  const ring = stopped ? after(time, clock[1], 0.12) : 0;
  const big = mix(0.44, 0.36, tall) * (1 + 0.24 * ring + 0.12 * ease(part(time, clock[1], clock[1] + 0.08)));
  const watchSpot: Vec = [mix(1.62, -0.34, tall) + 0.02 * tremble(time, clock[1], 0.2, 130), top + big * 0.98 + 0.05 * ring, mix(-2.85, -3.35, tall)];
  bodies.push(...watchBodies(watchSpot, spinOf(Y, mix(-0.3, 0.16, tall) + 0.08 * tremble(time, clock[1], 0.2, 110)), big, seconds, stopped ? 1 : 0));

  /* Around them: a lamp, old score sheets on the floor and in the air */
  const lampAt: Vec = [mix(3.95, 1.62, tall), mix(3.9, 3.75, tall), mix(-5.6, -4.9, tall)];
  const swing = spinOf(Z, 0.05 * Math.sin(time * 2.2) + words.reduce((sum, moment) => sum + 0.05 * tremble(time, moment, 0.4, 9), 0));
  bodies.push({ mesh: 'lamp', at: lampAt, spin: swing, size: 0.95, cast: false });
  glows.push({ kind: 'soft', at: [lampAt[0], lampAt[1] + 0.05, lampAt[2] + 0.1], size: 1.9, tone: [0.55, 0.3, 0.1] });
  glows.push({ kind: 'beam', at: [lampAt[0], lampAt[1] + 0.1, lampAt[2]], way: [0, -3.2, 0], size: 1.05, tone: [0.2, 0.11, 0.035] });
  for (let i = 0; i < 11; i++) {
    const [a, r] = [lotOf(i, 21) * 2 * Math.PI, 0.9 + 1.5 * lotOf(i, 22)];
    bodies.push({ mesh: 'crumple', at: [kingAt[0] + Math.cos(a) * r, 0.12, kingAt[2] + 0.75 + Math.abs(Math.sin(a)) * r * 0.8], spin: spinOf(unit([lotOf(i, 1) - 0.5, lotOf(i, 2) - 0.5, 0.3]), i), size: 0.13 + 0.05 * lotOf(i, 3) });
  }
  for (let i = 0; i < 22; i++) {
    const z = 6.8 - 11 * lotOf(i, 31);
    const side = i % 2 === 0 ? 1 : -1;
    const x = side * (1.15 + 1.9 * lotOf(i, 32));
    const y = 0.6 + 4.6 * lotOf(i, 33) - 0.55 * (time - open);
    // The gate opens: the draught carries them along.
    const wind = speedUp(part(time, first - 0.2, first + 0.7), 1.2);
    const spin = then(spinOf(Y, time * (1 + 2 * lotOf(i, 34)) + 6 * lotOf(i, 35)), spinOf(X, 1.1 * Math.sin(time * 2 + i) + 0.8));
    bodies.push({ mesh: 'paper', at: [x + side * 0.7 * wind, Math.max(0.05, y + 0.5 * wind * Math.sin(i)), z + 1.6 * wind], spin, size: 0.34 + 0.14 * lotOf(i, 36) });
  }

  /* The light from the windows stands in the air */
  const { key } = LIGHT;
  for (let i = 0; i < ROOM.windows; i++) {
    for (let k = 0; k < 2; k++) {
      const z = ROOM.panes.z + i * ROOM.panes.step + ROOM.panes.wide * (0.25 + 0.5 * k);
      glows.push({ kind: 'beam', at: [-ROOM.wide + 0.1, ROOM.panes.y + ROOM.panes.high * 0.62, z], way: [-key[0] * 13, -key[1] * 13, -key[2] * 13], size: 0.95, tone: dimmed([0.62, 0.78, 1], 0.075) });
    }
  }
  for (let i = 0; i < 90; i++) {
    const [x, y, z] = [mix(-4.5, 3.5, lotOf(i, 41)), 5.6 * lotOf(i, 42), 9 - 15 * lotOf(i, 43)];
    glows.push({ kind: 'soft', at: [x + 0.15 * Math.sin(time * 0.9 + i), y + 0.12 * Math.sin(time * 0.7 + i * 2), z], size: 0.018 + 0.03 * lotOf(i, 44), tone: dimmed([0.8, 0.9, 1], 0.35 * lotOf(i, 45)) });
  }

  const past = ease(part(time, first - 0.1, first + 0.2));
  return {
    view: viewOf(eye, aspect),
    light: { ...LIGHT, fill: { tone: dimmed([1.15, 1.08, 0.95], mix(1, 0.42, past)), far: 8 } },
    back: GLOOM,
    bodies,
    floor: { bodies: [{ mesh: 'floor', at: [0, 0, 0], cast: false }], mirror: 0.42 },
    glows,
    cast: { at: [0, 2, eye.at[2] > GATE - 1 ? 1.5 : -4], reach: 7.5 },
  };
}
