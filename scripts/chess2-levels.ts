// How hard is a level of the campaign? Battles of a stand-in for the player, always the same one, against the bot of the
// level (docs/CHESS2-LEVELS.md, section 7). Reproducible: every battle has its own seed.
//
//   npm run chess2:levels -- [--level 1] [--games 800] [--stand 3] [--without trump|marks] [--easy yes [--whims 0.3]] [--jobs 8]
//
// The stand-in is the captain (3), who does not err; 2 is the boatswain, 1 the ship's boy. "--without trump" plays without
// the kraken, "--without marks" with a stand-in who takes no notice of what the kraken announces, "--easy yes" against the
// bot that errs more, as after two defeats.

import { availableParallelism } from 'node:os';
import { Worker } from 'node:worker_threads';
import { SKILLS, temperOf, type Skill } from '../src/chess2/sea/bot.ts';
import { LEVELS } from '../src/chess2/sea/levels/index.ts';
import type { LevelJob, LevelResult } from './lib/level-match.ts';

function arg(name: string, fallback: string): string {
  const at = process.argv.indexOf(`--${name}`);
  return at >= 0 ? (process.argv[at + 1] ?? fallback) : fallback;
}

/** Victories of the captain out of a hundred that each level should give, and how far off they may be. */
const GOAL: Readonly<Record<number, number>> = { 1: 94, 2: 80, 3: 72, 4: 59, 5: 52, 6: 43, 7: 27 };
const NEAR = 4;
/** Seconds for an order of the player with its animation, in haste and at leisure; for one of the bot that is seen; for a round. */
const [HASTE, LEISURE, SEEN, ROUND] = [7, 12, 2, 1.5];

const number = Number(arg('level', '1'));
if (!LEVELS.some((level) => level.number === number)) throw new Error(`No level ${number}`);
const games = Number(arg('games', '800'));
const stand = Number(arg('stand', '3')) as Skill;
if (!SKILLS.includes(stand)) throw new Error('No such stand-in');
const without = arg('without', 'nothing');
if (!['nothing', 'trump', 'marks'].includes(without)) throw new Error('Without what? The trump or the marks');
const easy = arg('easy', 'no') === 'yes';
/** For choosing how much the easier bot errs: another share of whims than the level has. */
const whims = arg('whims', '');
const workers = Math.max(1, Number(arg('jobs', String(Math.min(8, availableParallelism() - 1)))));

const jobs: LevelJob[] = Array.from({ length: games }, (_, i) => ({
  seed: i + 1,
  level: number,
  stand: without === 'marks' ? { ...temperOf(stand), blind: true } : stand,
  easy,
  ...(whims ? { whims: Number(whims) } : {}),
  trump: without !== 'trump',
}));
const started = performance.now();
const results: LevelResult[] = [];
await Promise.all(
  Array.from({ length: workers }, (_, index) => {
    const levels = jobs.filter((_, i) => i % workers === index);
    return new Promise<void>((resolve, reject) => {
      const worker = new Worker(new URL('./lib/level-match.ts', import.meta.url), { workerData: { levels } });
      worker.on('message', (result: LevelResult) => results.push(result));
      worker.on('error', reject);
      worker.on('exit', () => resolve());
    });
  }),
);
if (results.length !== jobs.length) throw new Error(`Only ${results.length} of ${jobs.length} battles were played`);

const n = results.length;
const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / Math.max(1, values.length);
const part = (values: number[], share: number) => [...values].sort((a, b) => a - b)[Math.min(values.length - 1, Math.floor(values.length * share))] ?? 0;
const share = (test: (result: LevelResult) => boolean) => (100 * results.filter(test).length) / n;
const won = share(({ end }) => end.winner === 0);
const error = Math.sqrt((won * (100 - won)) / n);
const minutes = (order: number) => results.map(({ orders, noticed, end }) => (orders * order + noticed * SEEN + end.round * ROUND) / 60);

const what = [`stand-in ${stand}`, without === 'nothing' ? '' : `without ${without}`, easy ? 'the easier bot' : ''].filter(Boolean).join(', ');
console.log(`Level ${number}, ${n} battles, ${what}`);
const goal = GOAL[number];
const judged = goal !== undefined && stand === 3 && without === 'nothing' && !easy;
console.log(`  the player wins ${won.toFixed(1)} % (error ${error.toFixed(1)})${judged ? `; the goal is ${goal} give or take ${NEAR}: ${Math.abs(won - goal) <= NEAR ? 'good' : 'NOT THERE'}` : ''}`);
const rounds = results.map(({ end }) => end.round);
console.log(`  rounds: ${mean(rounds).toFixed(1)} on average, eight battles of ten between ${part(rounds, 0.1)} and ${part(rounds, 0.9)}`);
const counted = share(({ end }) => end.kind === 'count');
console.log(`  ends: ${(['castle', 'mate', 'bare', 'count'] as const).map((kind) => `${kind} ${share(({ end }) => end.kind === kind).toFixed(0)} %`).join(', ')}${counted > 20 ? '; TOO MANY COUNTS' : ''}`);
console.log(`  minutes: ${part(minutes(HASTE), 0.5).toFixed(0)}, at leisure ${part(minutes(LEISURE), 0.5).toFixed(0)}, one battle of ten longer than ${part(minutes(LEISURE), 0.9).toFixed(0)}`);
console.log(`  landed behind the castle: ${share(({ landed }) => landed > 0).toFixed(0)} %`);
const beaten = results.filter((result) => result.beaten > 0).map((result) => result.beaten);
if (without !== 'trump') {
  console.log(
    `  kraken: came up ${mean(results.map(({ surfaced }) => surfaced)).toFixed(2)} times, struck ${mean(results.map(({ struck }) => struck)).toFixed(2)} times for ${mean(results.map(({ prey }) => prey)).toFixed(1)} points, ` +
      `beaten in ${share((result) => result.beaten > 0).toFixed(0)} % by round ${part(beaten, 0.5)}; medal ${share(({ medal }) => medal).toFixed(0)} %`,
  );
}
const turns = results.reduce((sum, result) => sum + result.turns, 0);
const turn = results.reduce((sum, { spent }) => sum + spent, 0) / turns;
console.log(`  time for a turn: ${turn.toFixed(0)} ms, at most ${Math.round(Math.max(...results.map(({ longest }) => longest)))} ms${turn > 50 ? '; TOO SLOW' : ''}`);
console.log(`${Math.round((performance.now() - started) / 1000)} s`);
