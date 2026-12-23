// The engine in a Web Worker: the bot's "analyse" function and the search of the game review.
// One engine for the whole app, started on first use and kept, so a game does not reload 1.9 MB for every move.

import { parseCandidates, type Analyse } from '../../shared/bot/policy.ts';
import type { SearchLimit, UciEngine } from './uci-client';
import { parseBestMove, parseInfo } from './uci';
import type { Evaluation, Search, SearchOptions } from '../core/review';
import { startEngine } from './start';
import { noteTrouble } from './trouble';

/**
 * No search of the bot may take longer than this, whatever the node count: on a slow or hot phone the
 * engine stops early and the bot plays a little weaker instead of making the player wait.
 */
export const MOVE_TIME_LIMIT_MS = 1500;

let starting: Promise<UciEngine> | undefined;
/** The engine of `starting` has answered. */
let running = false;
/** Searches run one after another: the engine can do one at a time. */
let queue: Promise<unknown> = Promise.resolve();

function engine(): Promise<UciEngine> {
  if (!starting) {
    const attempt = startEngine().then(({ engine: uci }) => uci);
    starting = attempt;
    attempt.then(
      () => {
        if (starting === attempt) running = true;
      },
      // A failed start (offline before the engine was ever cached) can be tried again later.
      () => {
        if (starting === attempt) starting = undefined;
      },
    );
  }
  return starting;
}

/** Whether the engine runs already, so that a screen has nothing to say about its start. */
export function engineRuns(): boolean {
  return running;
}

/** Starts the engine early, so the first move of the bot does not wait for the download. */
export function warmUpEngine(): Promise<void> {
  return engine().then(() => undefined);
}

/**
 * Drops the engine after a failure (the worker crashed, or a search timed out and may still
 * be running): the next search starts a fresh worker instead of waiting on a dead one.
 */
function discard(uci: UciEngine): void {
  uci.terminate();
  void starting?.then((current) => {
    if (current !== uci) return;
    starting = undefined;
    running = false;
  });
}

/** One search after all that were asked for before it; gives what the engine printed and the time it took. */
function runSearch(fen: string, limit: SearchLimit, multipv: number): Promise<{ output: string[]; milliseconds: number }> {
  const run = queue.then(async () => {
    const uci = await engine();
    try {
      const started = performance.now();
      const output = await uci.lines(fen, limit, multipv);
      return { output, milliseconds: performance.now() - started };
    } catch (error) {
      noteTrouble('search', uci.stage, error instanceof Error ? error.message : String(error));
      discard(uci);
      throw error;
    }
  });
  queue = run.catch(() => undefined);
  return run;
}

export const browserAnalyse: Analyse = async (fen, { nodes, multipv, movetime = MOVE_TIME_LIMIT_MS }) =>
  parseCandidates((await runSearch(fen, { nodes, movetime }, multipv)).output);

/** A search of the review ends after this long, whatever the node count (a slow or hot phone). */
const REVIEW_TIME_LIMIT_MS = 2500;

/** What the engine did for the last review; for the diagnostics page, in memory only. */
export const reviewLog = { positions: 0, searches: 0, milliseconds: 0, nodes: 0, longest: 0 };

export function resetReviewLog(positions: number): void {
  Object.assign(reviewLog, { positions, searches: 0, milliseconds: 0, nodes: 0, longest: 0 });
}

/** The evaluation in the output of one search with one line. */
export function parseEvaluation(output: string[]): Evaluation & { nodes: number } {
  let nodes = 0;
  let last: ReturnType<typeof parseInfo>;
  let best: string | undefined;
  const lines = new Map<string, string[]>();
  for (const line of output) {
    const info = parseInfo(line);
    nodes = Math.max(nodes, info?.nodes ?? 0);
    if (info?.score && !info.bound) last = info;
    // The move may change after the last finished score: its line is then in a line with a bound.
    if (info?.pv?.[0]) lines.set(info.pv[0], info.pv);
    best ??= parseBestMove(line)?.bestMove;
  }
  if (!last?.score || best === undefined) throw new Error('The engine gave no evaluation');
  const pv = last.pv?.[0] === best ? last.pv : (lines.get(best) ?? [best]);
  return { [last.score.type]: last.score.value, best, pv, nodes };
}

async function evaluate(fen: string, { nodes, only }: SearchOptions) {
  const { output, milliseconds } = await runSearch(fen, { nodes, movetime: REVIEW_TIME_LIMIT_MS, searchmoves: only }, 1);
  const { nodes: searched, ...evaluation } = parseEvaluation(output);
  return { evaluation, searched, milliseconds };
}

/** One search for a move the player tries out: not part of the numbers of the review. */
export const answerSearch: Search = async (fen, options) => (await evaluate(fen, options)).evaluation;

export const reviewSearch: Search = async (fen, options) => {
  const { evaluation, searched, milliseconds } = await evaluate(fen, options);
  reviewLog.searches++;
  reviewLog.nodes += searched;
  reviewLog.milliseconds += milliseconds;
  reviewLog.longest = Math.max(reviewLog.longest, milliseconds);
  return evaluation;
};
