// Battles of the Chess 2 bots on the big sea map: do they cross the straits, do they find each other
// in the fog, do pawns arrive, do the battles end, is the map fair, what is a variation worth. The
// numbers go into docs/CHESS2.md, section 11. Reproducible: every battle has its own seed.
//
//   npm run chess2:sea -- [--games 200] [--skills 3-3] [--armies lot|same|classic|30x2,31] [--foe classic]
//                         [--beast yes] [--raids no] [--details yes] [--jobs 8]
//
// "lot" gives each side its own army with three variations, "same" gives both the same one, "classic" is
// the plain chess set, and a list like "30x2,33" is the chess set with these variations in it. With --foe
// two armies are compared: they change shores after every two battles, and the first one is reported.
// So it is with a pair of two different bots.

import { availableParallelism } from 'node:os';
import { Worker } from 'node:worker_threads';
import { seededRandom } from '../shared/bot/policy.ts';
import { CLASSIC, isArmy, randomArmy, type Army } from '../src/chess2/sea/army.ts';
import { SKILLS, type Skill } from '../src/chess2/sea/bot.ts';
import { BISHOP, FRIGATE, KNIGHT, PAWN, QUEEN, ROOK, baseOf } from '../src/chess2/sea/kinds.ts';
import type { SeaJob, SeaResult } from './lib/sea-match.ts';

function arg(name: string, fallback: string): string {
  const at = process.argv.indexOf(`--${name}`);
  return at >= 0 ? (process.argv[at + 1] ?? fallback) : fallback;
}

const games = Number(arg('games', '200'));
const skills = arg('skills', '3-3').split('-').map(Number) as [Skill, Skill];
if (skills.length !== 2 || skills.some((skill) => !SKILLS.includes(skill))) throw new Error('No such pair of bots');
const armies = arg('armies', 'lot');
const foe = arg('foe', '');
const raids = arg('raids', 'yes') === 'yes';
const beast = arg('beast', 'no') === 'yes';
const workers = Math.max(1, Number(arg('jobs', String(Math.min(8, availableParallelism() - 1)))));

/** "30x2,33": the chess set with these variations in the first places that fit. */
function armyOf(text: string, random: () => number): Army {
  if (text === 'lot' || text === 'same') return randomArmy(random);
  const army = [...CLASSIC];
  for (const part of text === 'classic' ? [] : text.split(',')) {
    const [kind = 0, times = 1] = part.split('x').map(Number);
    for (let n = 0; n < times; n++) army[army.indexOf(baseOf(kind))] = kind;
  }
  if (!isArmy(army)) throw new Error(`Not an army: ${text}`);
  return army;
}

const jobs: SeaJob[] = Array.from({ length: games }, (_, id) => {
  const random = seededRandom(id * 104_729 + 7);
  const own = armyOf(armies, random);
  const other = foe ? armyOf(foe, random) : armies === 'same' ? own : armyOf(armies, random);
  // Two battles in a row have the map turned over; then the two change shores.
  const first = id % 4 < 2 ? 0 : 1;
  return {
    id,
    seed: id + 1,
    skills: first === 0 ? skills : [skills[1], skills[0]],
    armies: first === 0 || !foe ? [own, other] : [other, own],
    first,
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
const both = (name: 'crossed' | 'landed' | 'met' | 'promoted') => results.flatMap((result) => result[name]);

const below = results.filter(({ end }) => end.winner === 0).length;
console.log(`${n} battles, bots ${skills.join(' and ')}, armies: ${armies}${foe ? ` against ${foe}` : ''}, pirates: ${raids}, kraken: ${beast}`);
console.log(`  the side below, which goes first, wins ${percent(below)} % (error ${error(below)})`);
if (skills[0] !== skills[1] || foe) {
  const won = results.filter(({ end, first }) => end.winner === first).length;
  console.log(`  ${foe ? `the army ${armies}` : `bot ${skills[0]}`} wins ${percent(won)} % (error ${error(won)})`);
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
console.log(`  a pawn became an officer: ${list(both('promoted'))}`);
for (const round of [1, 2, 4, 6, 10, 20, 30]) {
  const then = results.flatMap(({ glimpses }) => glimpses.filter((glimpse) => glimpse.round === round));
  const share = (name: 'map' | 'known' | 'foes' | 'ever') => `${Math.round(100 * mean(then.map((glimpse) => glimpse[name])))} %`;
  console.log(`  the side below in round ${round}: map in sight ${share('map')}, ever seen ${share('known')}; enemies in sight ${share('foes')}, at some moment of the turn ${share('ever')}`);
}
const total = (name: string) => results.reduce((sum, { count }) => sum + (count[name] ?? 0), 0) / n;
console.log(
  `  in a battle: orders ${mean(results.map(({ orders }) => orders)).toFixed(0)}, landings ${total('land').toFixed(1)}, chests ${total('! chest').toFixed(2)}, ` +
    `pirate ships ${total('! raid').toFixed(2)}, checks refused ${total('! refused').toFixed(2)}`,
);
console.log(
  `  pawns in a battle: ${total('pawn step').toFixed(1)} steps, ${total('pawn aside').toFixed(1)} of them aside, ${total('pawn takes').toFixed(1)} blows, ` +
    `${total('! promote').toFixed(2)} promotions, ${total('pawns left').toFixed(1)} of 16 left at the end`,
);
// Ambushes: a piece has moved, and in the very next turn it is taken by somebody its side did not see when it gave the order.
const groups = { all: 'all', long: 'long', queen: `kind ${QUEEN}`, rooks: `kind ${ROOK}`, bishops: `kind ${BISHOP}`, knights: `kind ${KNIGHT}`, pawns: `kind ${PAWN}`, frigates: `kind ${FRIGATE}` };
for (const [name, group] of Object.entries(groups)) {
  const moved = total(`moved ${group}`) * n;
  const [open, met, dark] = ['by one in sight', 'by one met there', 'by one never seen'].map((how) => total(`taken ${how}, ${group}`) * n) as [number, number, number];
  const of = (part: number) => `${((100 * part) / Math.max(1, moved)).toFixed(2)} %`;
  console.log(
    `  ambushes, ${name}: ${of(met + dark)} of ${Math.round(moved)} moves (met on arrival ${of(met)}, never seen ${of(dark)}); taken at once by one in sight ${of(open)}; ` +
      `${Math.round((100 * (met + dark)) / Math.max(1, open + met + dark))} % of those taken at once`,
  );
}
const lostTo = (how: string) => total(`price ${how}`);
console.log(`  in a battle lost to ambushes: ${(lostTo('by one met there') + lostTo('by one never seen')).toFixed(1)} points, long moves cut short ${total('! halt').toFixed(1)}`);
if (arg('details', 'no') === 'yes') {
  const names = new Set(results.flatMap(({ count }) => Object.keys(count)));
  console.log(`  ${[...names].sort().map((name) => `${name} ${total(name).toFixed(2)}`).join(', ')}`);
}
const turns = results.reduce((sum, result) => sum + result.turns, 0);
console.log(
  `  time for a turn: ${(results.reduce((sum, { spent }) => sum + spent, 0) / turns).toFixed(0)} ms, at most ${Math.round(Math.max(...results.map(({ longest }) => longest)))} ms`,
);
console.log(`${Math.round((performance.now() - started) / 1000)} s`);
