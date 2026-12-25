import { readFile } from 'node:fs/promises';
import { expect, type Page } from '@playwright/test';

export type Side = 'white' | 'black';

const base = process.env.E2E_BASE ?? '/';
const previewBranch = /\/preview\/([^/]+)\/?$/.exec(base)?.[1];
/** The rule of src/build-info.ts: the test clock exists in previews and in test builds only. */
export const testClock = previewBranch !== undefined || process.env.VITE_TEST_CLOCK === '1';
/** Why a test that needs the clock is skipped in the root build. */
export const NO_TEST_CLOCK = 'no test clock in this build (build with VITE_TEST_CLOCK=1)';
/** The rule of src/build-info.ts: every preview has its own database. */
export const databaseName =
  previewBranch === undefined ? 'chess-trainer' : `chess-trainer@preview/${previewBranch}`;

/** Taps the middle of a square on a board shown from `side`. */
export async function tapSquare(page: Page, square: string, side: Side): Promise<void> {
  const board = page.locator('.board cg-board');
  await board.scrollIntoViewIfNeeded();
  const box = await board.boundingBox();
  if (!box) throw new Error('The board is not on the page');
  const file = square.charCodeAt(0) - 'a'.charCodeAt(0);
  const rank = Number(square[1]) - 1;
  const column = side === 'white' ? file : 7 - file;
  const row = side === 'white' ? 7 - rank : rank;
  const size = box.width / 8;
  await page.touchscreen.tap(box.x + (column + 0.5) * size, box.y + (row + 0.5) * size);
}

export async function playMove(page: Page, move: string, side: Side): Promise<void> {
  await tapSquare(page, move.slice(0, 2), side);
  await tapSquare(page, move.slice(2, 4), side);
}

declare global {
  interface Window {
    /** Lengths in seconds of the sounds that were started, and the vibrations asked for. */
    heard: number[];
    /** The volume each of them went through. */
    gains: number[];
    felt: string[];
    /** The scripted bot waits with its answers, and gives the next one. */
    holdBot?: boolean;
    answer?: (() => void) | undefined;
  }
}

/** Lengths of the sounds in src/core/sound-synthesis.ts: every sound has its own. */
export const LENGTH = { move: 0.2, capture: 0.26, castle: 0.34, wrong: 0.5, check: 0.6, end: 1.2, mate: 1.5 };

/** From now on every sound and every vibration is written down. */
export async function listen(page: Page): Promise<void> {
  await page.addInitScript(() => {
    window.heard = [];
    window.felt = [];
    window.gains = [];
    const connect = AudioNode.prototype.connect as (this: AudioNode, to: AudioNode) => AudioNode;
    AudioNode.prototype.connect = function (this: AudioNode, to: AudioNode) {
      if (to instanceof GainNode) window.gains.push(Math.round(to.gain.value * 100) / 100);
      return connect.call(this, to);
    } as typeof AudioNode.prototype.connect;
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      window.heard.push(Math.round((this.buffer?.duration ?? 0) * 100) / 100);
      return start.apply(this, args);
    };
    navigator.vibrate = (pattern) => {
      window.felt.push(String(pattern));
      return true;
    };
  });
}

/** What was heard, or felt, since the last question. */
export const heard = (page: Page) => page.evaluate(() => window.heard.splice(0));
export const felt = (page: Page) => page.evaluate(() => window.felt.splice(0));

export async function expectNoSidewaysScroll(page: Page): Promise<void> {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow, 'the page must not scroll sideways').toBeLessThanOrEqual(0);
}

/** Collects everything the browser reports as an error. */
export function watchForErrors(page: Page): string[] {
  const problems: string[] = [];
  page.on('pageerror', (error) => problems.push(String(error)));
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(message.text());
  });
  return problems;
}

export interface PuzzleRow {
  id: string;
  fen: string;
  moves: string;
  rating: number;
}

/** The committed puzzle file, by puzzle id: the tests read the solutions from it. */
export async function loadPuzzles(): Promise<Map<string, PuzzleRow>> {
  const file = JSON.parse(await readFile('content/puzzles/lichess.json', 'utf8')) as { puzzles: PuzzleRow[] };
  return new Map(file.puzzles.map((puzzle) => [puzzle.id, puzzle]));
}

const PROMOTION_NAME: Record<string, string> = { q: 'Ферзь', r: 'Ладья', b: 'Слон', n: 'Конь' };

/** Plays the solution of the puzzle on the screen. With `hint` it asks for one hint first. */
export async function solvePuzzle(page: Page, puzzles: Map<string, PuzzleRow>, hint = false): Promise<string> {
  const id = (await page.locator('[data-puzzle]').getAttribute('data-puzzle')) ?? '';
  const puzzle = puzzles.get(id);
  if (!puzzle) throw new Error(`The puzzle "${id}" is not in the puzzle file`);
  // The side to move in the position is the opponent.
  const side: Side = puzzle.fen.split(' ')[1] === 'w' ? 'black' : 'white';
  const moves = puzzle.moves.split(' ');
  const status = page.locator('.learn-screen .status');
  for (let index = 1; index < moves.length; index += 2) {
    const move = moves[index] ?? '';
    // The opponent's move is on the board when the list has it.
    await expect(page.locator('.movelist-item')).toHaveCount(index);
    await expect(status).toHaveText('Ваш ход');
    if (hint && index === 1) await page.getByRole('button', { name: 'Подсказка' }).tap();
    await playMove(page, move, side);
    const piece = PROMOTION_NAME[move.slice(4)];
    if (piece) await page.getByRole('button', { name: piece }).tap();
  }
  await expect(status).toHaveText('Задача завершена');
  return id;
}

/** An engine that answers with these moves, one after another. While `window.holdBot` is set, each answer waits for `window.answer()`. */
export async function scriptedBot(page: Page, moves: string[]): Promise<void> {
  await page.addInitScript((list) => {
    // The bot plays what the engine finds best, and does not look around.
    Math.random = () => 0.999;
    class Scripted {
      onmessage: ((event: { data: string }) => void) | null = null;
      postMessage(text: unknown) {
        const say = (data: string) => setTimeout(() => this.onmessage?.({ data }));
        if (text === 'uci') say('id name Scripted\nuciok');
        if (text === 'isready') say('readyok');
        if (typeof text === 'string' && text.startsWith('go ')) {
          const move = list.shift();
          const answer = () => say(`info depth 1 multipv 1 nodes 1 score cp 0 pv ${move}\nbestmove ${move}`);
          if (window.holdBot) window.answer = answer;
          else answer();
        }
      }
      terminate() {}
    }
    window.Worker = Scripted as unknown as typeof Worker;
  }, moves);
}

/** Moves the app's test clock one day forward ("Данные" screen) and comes back to `hash`. */
export async function nextDay(page: Page, hash = '#/'): Promise<void> {
  await page.goto('./#/data');
  await page.getByRole('button', { name: 'На день вперёд' }).tap();
  await expect(page.getByText(/Часы приложения: \+\d+ дн\./)).toBeVisible();
  await page.goto(`./${hash}`);
}

/** Asks until the answer is right. One 3D picture takes about a second without a graphics card, and more on a busy computer: the usual five seconds are too short. */
export const settled = <T>(what: () => Promise<T>) => expect.poll(what, { timeout: 60_000 });
