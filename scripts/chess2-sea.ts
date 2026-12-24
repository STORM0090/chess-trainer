// Battles of the Chess 2 bots on the big sea map: do they cross the straits, do they find each other
// in the fog, do the battles end, is the map fair. The numbers go into docs/CHESS2.md, section 11.
// Reproducible: every battle has its own seed.
//
//   npm run chess2:sea -- [--games 200] [--skills 3-3] [--armies lot|even|sea|siege|tricks|same] [--foe lot]
//                         [--beast yes [--trump 12]] [--raids no] [--jobs 8]
//
// "same" gives both sides one army drawn by lot; "lot" gives each side its own; with --foe the side
// above, the bot of the screen, gets another one than the side below. In a pair of two
// different bots the sides alternate; the bot of the first number is reported.

import { availableParallelism } from 'node:os';
import { Worker } from 'node:worker_threads';
import { seededRandom } from '../shared/bot/policy.ts';
import { BUDGET, READY, randomArmy, type ReadyName } from '../src/chess2/sea/army.ts';
import { SKILLS, type Skill } from '../src/chess2/sea/bot.ts';
import type { SeaJob, SeaResult } from './lib/sea-match.ts';

function arg(name: string, fallback: string): string {
  const at = process.argv.indexOf(`--${name}`);
  return at >= 0 ? (process.argv[at + 1] ?? fallback) : fallback;
}

const games = Number(arg('games', '200'));
const skills = arg('skills', '3-3').split('-').map(Number) as [Skill, Skill];
if (skills.length !== 2 || skills.some((skill) => !SKILLS.includes(skill))) throw new Error('No such pair of bots');
const armies = arg('armies', 'lot');
const foe = arg('foe', armies);
const raids = arg('raids', 'yes') === 'yes';
const beast = arg('beast', 'no') === 'yes';
/** Points the army of the bot has less for its trump. */
const trump = Number(arg('trump', '0'));
const workers = Math.max(1, Number(arg('jobs', String(Math.min(8, availableParallelism() - 1)))));

const jobs: SeaJob[] = Array.from({ length: games }, (_, id) => {
  const random = seededRandom(id * 104_729 + 7);
  const draw = (name: string, points?: number) => (name in READY ? [...READY[name as ReadyName]] : randomArmy(random, points));
  const first = draw(armies);
  return {
    id,
    // Two battles in a row have the map turned over.
    seed: id + 1,
    skills: id % 4 < 2 ? skills : [skills[1], skills[0]],
    armies: [first, armies === 'same' ? first : draw(foe, BUDGET - trump)],
    raids,
    beast,
  };
});

const started = performance.now();
const results: SeaResult[] = [];
await Promise.all(
  Array.from({ length: workers }, (_, index) => {
    const battles = jobs.filter(({ id }) => id % workers === index);
    return new Promise<void>((resolve, reject) => {
      const worker = new Worker(new URL('./lib/sea-match.ts', import.meta.url), { workerData: { battles } });
      worker.on('message', (result: SeaResult) => results.push(result));
      worker.on('error', reject);
      worker.on('exit', () => resolve());
    });
  }),
);
if (results.length !== jobs.length) throw new Error(`Only ${results.length} of ${jobs.length} battles were played`);

const n = results.length;
const percent = (part: number) => Math.round((100 * part) / n);
const share = (test: (result: SeaResult) => boolean) => percent(results.filter(test).length);
const error = (part: number) => Math.round(100 * Math.sqrt(((part / n) * (1 - part / n)) / n));
const middle = (values: number[]) => [...values].sort((a, b) => a - b)[values.length >> 1] ?? 0;
const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / Math.max(1, values.length);
const both = (name: 'crossed' | 'landed' | 'met') => results.flatMap((result) => result[name]);

const below = results.filter(({ end }) => end.winner === 0).length;
console.log(`${n} battles, bots ${skills.join(' and ')}, armies: ${armies}${foe === armies ? '' : ` against ${foe}`}, pirates and coins: ${raids}, kraken: ${beast ? `yes, the bot has ${trump} points less` : 'no'}`);
console.log(`  the side below, which goes first, wins ${percent(below)} % (error ${error(below)})`);
if (skills[0] !== skills[1]) {
  const first = results.filter((result) => result.skills[result.end.winner] === skills[0]).length;
  console.log(`  bot ${skills[0]} wins ${percent(first)} % (error ${error(first)})`);
}
const rounds = results.map(({ end }) => end.round);
console.log(`  rounds: ${mean(rounds).toFixed(1)} on average, half of the battles by ${middle(rounds)}, the longest ${Math.max(...rounds)}`);
console.log(`  ends: ${(['castle', 'mate', 'bare', 'count'] as const).map((kind) => `${kind} ${share(({ end }) => end.kind === kind)} %`).join(', ')}`);
const list = (values: number[]) => {
  const did = values.filter((round) => round > 0);
  return `${Math.round((100 * did.length) / Math.max(1, values.length))} % of the sides, half of them by round ${middle(did)}`;
};
console.log(`  beyond the straits: ${list(both('crossed'))}`);
console.log(`  landed there from a ship: ${list(both('landed'))}`);
console.log(`  saw the enemy: ${list(both('met'))}`);
for (const round of [1, 2, 4, 6, 10, 20, 30]) {
  const then = results.flatMap(({ glimpses }) => glimpses.filter((glimpse) => glimpse.round === round));
  const share = (name: 'map' | 'known' | 'foes' | 'ever') => `${Math.round(100 * mean(then.map((glimpse) => glimpse[name])))} %`;
  console.log(`  the side below in round ${round}: map in sight ${share('map')}, ever seen ${share('known')}; enemies in sight ${share('foes')}, at some moment of the turn ${share('ever')}`);
}
const total = (name: string) => results.reduce((sum, { count }) => sum + (count[name] ?? 0), 0) / n;
console.log(
  `  in a battle: orders ${mean(results.map(({ orders }) => orders)).toFixed(0)}, new pieces ${total('hire').toFixed(1)}, landings ${total('land').toFixed(1)}, ` +
    `ransoms ${total('pay').toFixed(2)}, bribes ${total('set').toFixed(2)}`,
);
console.log(
  `  scouts: ${total('scout hit').toFixed(2)} taken in a battle; seen in the fog because they watch ${total('spy seen').toFixed(1)} times, taken in that very turn ${total('spy hit').toFixed(2)}`,
);
if (arg('details', 'no') === 'yes') {
  const names = new Set(results.flatMap(({ count }) => Object.keys(count)));
  console.log(`  ${[...names].sort().map((name) => `${name} ${total(name).toFixed(2)}`).join(', ')}`);
}
const turns = results.reduce((sum, result) => sum + result.turns, 0);
console.log(
  `  time for a turn: ${(results.reduce((sum, { spent }) => sum + spent, 0) / turns).toFixed(0)} ms, at most ${Math.round(Math.max(...results.map(({ longest }) => longest)))} ms`,
);
console.log(`${Math.round((performance.now() - started) / 1000)} s`);
