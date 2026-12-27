// The intro as a function of the time: any picture of it can be drawn alone, forwards, backwards or not at all.

import { TALL } from './king.ts';
import { after, ease, mix, part, speedUp } from './moves.ts';
import { propsOfAll } from './props.ts';
import { coverLens } from './scenes/cover.ts';
import { logoShot } from './scenes/finale.ts';
import { grumpShot } from './scenes/grump.ts';
import { heartOf, hordeShot } from './scenes/horde.ts';
import { seaShot } from './scenes/sea.ts';
import { seaHole, slamShot } from './scenes/slam.ts';
import { aloneShot, latheAt, standing, startShot, startView } from './scenes/start.ts';
import { scoreOf, storyAt, type Score } from './score.ts';
import { kingSign } from './sign.ts';
import { createStage, type Finish, type Frame, type Stage, type Stuff } from './stage.ts';
import { turnedAt } from './turnery.ts';
import { seenAt } from './view.ts';

/** So long the window grows until it is all there is. */
const OPENING = 0.34;

/** The scenes of the story, one after the other. */
function sceneAt(score: Score, story: number, aspect: number): Pick<Frame, 'shot' | 'through' | 'lens'> {
  if (story < score.open) return { shot: startShot(score, story, aspect) };
  const near = coverLens(story - score.cover, aspect);
  const lens = near ? { lens: near } : {};
  if (story < score.cover) return { shot: grumpShot(score, story, aspect), ...lens };
  if (story < score.heart) {
    const shot = hordeShot(score, story, aspect);
    const heart = heartOf(score, story);
    if (!heart) return { shot, ...lens };
    // As long as they have not met, the two horses are only a part of the horde.
    if (heart.hole.length === 0) return { shot: { ...shot, bodies: [...shot.bodies, ...heart.front] }, ...lens };
    return { shot, through: { shot: slamShot(score, story, aspect), ...heart }, ...lens };
  }
  if (story < score.dive) {
    const shot = slamShot(score, story, aspect);
    const hole = seaHole(score, story);
    return hole.length > 0 ? { shot, through: { shot: seaShot(score, story, aspect), hole, front: [] } } : { shot };
  }
  return { shot: seaShot(score, story, aspect) };
}

/** What is seen at a time of the film. */
export function frameAt(score: Score, time: number, aspect: number): Frame {
  const { open, cover, heart, slam, dive, back, dark, bolt, end } = score;
  const seed = time;
  if (time >= bolt) {
    return {
      shot: logoShot(score, time, aspect),
      finish: { bloom: 0.5 * after(time, bolt, 0.25), corners: 0, grain: 0, colour: 0, flash: { tone: [1, 1, 1], much: 0.9 * after(time, bolt, 0.05) }, dark: ease(part(time, end - 0.3, end)) },
      seed,
    };
  }
  if (time >= dark) return { shot: aloneShot(time - dark, aspect), finish: { bloom: 0.7, corners: 0.4, grain: 0.03, colour: 0 }, seed };

  const story = storyAt(score, time);
  const finish: Finish = { bloom: 0.7, corners: 0.45, grain: 0.03, colour: 1.16 };
  if (story >= open && story < open + OPENING) {
    // The king becomes a window: he keeps his place in the picture, then he grows until he is all there is.
    const { matrix } = startView(open, aspect);
    const [x, foot] = seenAt(matrix, standing.foot);
    const tall = seenAt(matrix, standing.tip)[1] - foot;
    const grown = part(story, open, open + OPENING);
    const high = tall * Math.exp(3.4 * speedUp(grown, 1.5));
    const middle = mix(foot + (tall * 1.42) / TALL, 0.5, grown);
    finish.window = { x, y: middle - (high * 1.42) / TALL, high, edge: 1 - grown * 0.6, echo: 0.02 + 0.6 * grown, rays: 1 - grown, echoes: 1 - 0.5 * grown };
  }
  if (time >= back) {
    // Everything is taken back: the picture is pulled into its middle and loses its colours and its light. If the
    // bright scenes stayed bright, light and dark would take turns ten times a second, and such a flicker is dangerous.
    const gone = part(time, back, dark);
    const torn = ease(gone / 0.25);
    return {
      ...sceneAt(score, story, aspect),
      finish: { ...finish, pull: { x: 0.5, y: 0.5, much: 0.5 * torn * (1 - ease(part(gone, 0.86, 1))) }, apart: torn * (1 - gone), colour: mix(1.16, 0, ease(gone)), grain: 0.06, dark: 0.6 * ease(part(story, dive, heart - 0.2)) + 0.08 * part(story, cover, open) },
      seed,
    };
  }
  // A blow lights the picture up for a moment, each in the colour of what comes.
  const lit: readonly (readonly [moment: number, much: number, tone: [number, number, number]])[] = [
    [open, 0.27, [1, 1, 1]], [cover, 0.12, [1, 0.62, 0.25]], [heart, 0.16, [0.75, 0.7, 1]], [slam, 0.18, [1, 0.95, 0.8]], [dive, 0.2, [0.72, 1, 1]],
  ];
  const last = [...lit].reverse().find(([moment]) => time >= moment);
  if (last) finish.flash = { tone: last[2], much: last[1] * after(time, last[0], 0.04) };
  // The eye is pulled forward where it flies fastest: through the title, through the heart, into the sea.
  const gate = (score.words[0] ?? 0) - 0.05;
  const rush = Math.max(
    0.8 * ease(part(time, gate - 0.17, gate)) * (1 - ease(part(time, gate, gate + 0.12))),
    ease(part(time, heart - 0.14, heart)) * (time < heart ? 1 : after(time, heart, 0.05)),
    ease(part(time, dive - 0.14, dive)) * (time < dive ? 1 : after(time, dive, 0.06)),
  );
  if (rush > 0.02) finish.pull = { x: 0.5, y: 0.5, much: 0.28 * rush };
  return { ...sceneAt(score, story, aspect), finish, seed };
}

export interface Film {
  readonly score: Score;
  readonly stage: Stage;
  /** `share`: how fine the scene is; 1 is as fine as the canvas. */
  draw(time: number, share?: number): void;
}

const TURNED: Stuff[] = [{ tint: [1, 1, 1], gloss: 0.9, skin: 0.5 }];

/** Makes everything; `rest` lets the page breathe between two shapes. */
export async function createFilm(canvas: HTMLCanvasElement, found: boolean, rest: () => Promise<void> = () => Promise.resolve()): Promise<Film | undefined> {
  const stage = createStage(canvas);
  if (!stage) return undefined;
  for (const { name, make, stuff } of await propsOfAll()) {
    stage.shape(name, await make(), stuff);
    await rest();
  }
  const sign = kingSign();
  stage.outline(sign.wide, sign.high, sign.distances, sign.size);
  stage.shape('lathe', turnedAt(0), TURNED);
  while (!stage.ready()) await new Promise((resolve) => setTimeout(resolve, 16));
  const score = scoreOf(found);
  return {
    score,
    stage,
    draw(time, share = 1) {
      const spinning = latheAt(score, storyAt(score, time));
      if (spinning !== undefined) stage.shape('lathe', turnedAt(spinning), TURNED);
      stage.draw(frameAt(score, time, canvas.width / canvas.height), share);
    },
  };
}
