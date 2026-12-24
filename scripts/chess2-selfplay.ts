// Matches of the Chess 2 bots against each other: how duels end, how long they last, whether the
// first order is worth something. The numbers go into docs/CHESS2.md, section 8. Reproducible:
// every game has its own seed, and the bots have no limit of time here.
//
//   npm run chess2:selfplay -- [--games 300] [--banners 30,20] [--pairs 3-3] [--jobs 6]
//
// A pair is White's bot and Black's. In a pair of two different bots the colours alternate.

import { availableParallelism } from 'node:os';
import { Worker } from 'node:worker_threads';
import { LEVELS, type Level } from '../src/chess2/bot.ts';
import { winnerLevel, type DuelJob, type DuelResult } from './lib/chess2-match.ts';

function arg(name: string, fallback: string): string {
  const at = process.argv.indexOf(`--${name}`);
  return at >= 0 ? (process.argv[at + 1] ?? fallback) : fallback;
}

const games = Number(arg('games', '300'));
const banners = arg('banners', '30,20').split(',').map(Number);
const pairs = arg('pairs', '3-3').split(',').map((pair) => {
  const levels = pair.split('-').map(Number);
  if (levels.length !== 2 || levels.some((level) => !(LEVELS as readonly number[]).includes(level))) {
    throw new Error(`No such pair of bots: ${pair}`);
  }
  return levels as [Level, Level];
});
const workers = Math.max(1, Number(arg('jobs', String(Math.min(6, availableParallelism() - 1)))));

const groups = pairs.flatMap((levels) => banners.map((bannersFrom) => ({ levels, bannersFrom })));
const jobs: (DuelJob & { group: number })[] = groups.flatMap(({ levels, bannersFrom }, group) =>
  Array.from({ length: games }, (_, game) => ({
    id: group * games + game,
    group,
    bannersFrom,
    levels: (game % 2 === 0 ? levels : [levels[1], levels[0]]) as [Level, Level],
    seed: game + 1,
  })),
);

const started = performance.now();
const results: DuelResult[] = [];
await Promise.all(
  Array.from({ length: workers }, (_, index) => {
    const duels = jobs.filter(({ id }) => id % workers === index);
    return new Promise<void>((resolve, reject) => {
      const worker = new Worker(new URL('./lib/chess2-match.ts', import.meta.url), { workerData: { duels } });
      worker.on('message', (result: DuelResult) => results.push(result));
      worker.on('error', reject);
      worker.on('exit', () => resolve());
    });
  }),
);
if (results.length !== jobs.length) throw new Error(`Only ${results.length} of ${jobs.length} games were played`);

const percent = (part: number, whole: number) => Math.round((100 * part) / Math.max(1, whole));
/** Standard error of a share, in percent. */
const error = (part: number, whole: number) => Math.round(100 * Math.sqrt((part / whole) * (1 - part / whole) / whole));

for (const [index, { levels, bannersFrom }] of groups.entries()) {
  const played = results.filter(({ id }) => Math.floor(id / games) === index);
  const share = (test: (result: DuelResult) => boolean) => percent(played.filter(test).length, played.length);
  const rounds = played.map(({ end }) => end.round).sort((a, b) => a - b);
  const mean = rounds.reduce((sum, round) => sum + round, 0) / rounds.length;
  const white = played.filter(({ end }) => end.winner === 0).length;
  const orders = played.reduce((sum, result) => sum + result.orders, 0);
  const spent = played.reduce((sum, result) => sum + result.spent, 0);
  console.log(`bots ${levels.join(' and ')}, banners from round ${bannersFrom}, ${played.length} games`);
  console.log(`  White wins ${percent(white, played.length)} % (error ${error(white, played.length)})`);
  if (levels[0] !== levels[1]) {
    const first = played.filter((result) => winnerLevel(result) === levels[0]).length;
    console.log(`  bot ${levels[0]} wins ${percent(first, played.length)} % (error ${error(first, played.length)})`);
  }
  console.log(`  rounds: ${mean.toFixed(1)} on average, half of the games by ${rounds[rounds.length >> 1]}`);
  console.log(
    `  ends: banner ${share(({ end }) => end.kind === 'banner')} %, mate ${share(({ end }) => end.kind === 'mate')} %, ` +
      `bare king ${share(({ end }) => end.kind === 'bare')} %, count ${share(({ end }) => end.kind === 'count')} % ` +
      `(after the last round ${share(({ end }) => end.by === 'rounds')} %, third repeat ${share(({ end }) => end.by === 'repeat')} %)`,
  );
  console.log(
    `  spoils of the winner and the loser: ${[0, 1]
      .map((place) => played.reduce((sum, { end, spoils }) => sum + (spoils[place === 0 ? end.winner : 1 - end.winner] ?? 0), 0) / played.length)
      .map((value) => value.toFixed(1))
      .join(' and ')}`,
  );
  console.log(`  time for an order: ${(spent / orders).toFixed(1)} ms, at most ${Math.round(Math.max(...played.map(({ longest }) => longest)))} ms`);
}
console.log(`${Math.round((performance.now() - started) / 1000)} s`);
