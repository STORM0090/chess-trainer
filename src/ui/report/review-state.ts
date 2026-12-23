// The one game under review. It lives in memory while the app is open: nothing of it is stored,
// and it has no names. The engine works only while one of the two review screens is open.

import { useLayoutEffect, useState } from 'preact/hooks';
import type { OpeningBook } from '../../../shared/position-key.ts';
import { positionKey, readBook } from '../../../shared/position-key.ts';
import { continueReview, isComplete, newReview, type Review, type Side } from '../../core/review';
import { resetReviewLog, reviewSearch } from '../../engine/bot-analyse';
import { withScreenOn } from '../../platform/wake-lock';

/** Where the game came from: the way back. */
export type Origin = { kind: 'games' } | { kind: 'bot' } | { kind: 'trap'; id: string };

export interface OpenReview {
  review: Review;
  /** The player's side. */
  side: Side;
  origin: Origin;
  /** Which side is at the bottom. */
  orientation: Side;
  /** How many moves are played on the board of the review. */
  ply: number;
  running: boolean;
  failed: boolean;
}

let current: OpenReview | undefined;
let viewers = 0;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());

let book: Promise<Set<number>> | undefined;
function loadBook(): Promise<Set<number>> {
  if (!book) {
    const attempt = import('../../../content/openings/book.json').then((file) => readBook(file.default as OpeningBook));
    book = attempt;
    attempt.catch(() => {
      book = undefined;
    });
  }
  return book;
}

/** Puts a game under review in place of the one before. The work starts when its screen opens. */
export function openReview(sans: string[], side: Side, origin: Origin): void {
  current = { review: newReview(sans), side, origin, orientation: side, ply: 1, running: false, failed: false };
  resetReviewLog(sans.length + 1);
  notify();
}

/** Changes what the player sees of the review. */
export function updateReview(change: Partial<Pick<OpenReview, 'ply' | 'orientation'>>): void {
  if (!current) return;
  current = Object.assign(current, change);
  notify();
}

/** Starts the engine, or goes on where it stopped. */
export function runReview(): void {
  const open = current;
  if (!open || open.running || isComplete(open.review)) return;
  open.running = true;
  open.failed = false;
  notify();
  const isWanted = () => current === open && viewers > 0;
  void withScreenOn(async () => {
    const keys = await loadBook();
    await continueReview(open.review, reviewSearch, (fen) => keys.has(positionKey(fen)), isWanted, notify);
  })
    .catch(() => {
      open.failed = true;
    })
    .finally(() => {
      open.running = false;
      notify();
      // The next screen may have opened just while this run was ending.
      if (!open.failed && isWanted()) runReview();
    });
}

/**
 * For the two screens of the review: the current one, and the engine at work while they are open.
 * A layout effect listens from the moment the screen is there. An ordinary effect runs a little later, and a
 * review that ended in between stayed "8 из 9" on the screen for good.
 */
export function useReview(): OpenReview | undefined {
  const [, setRevision] = useState(0);
  useLayoutEffect(() => {
    const listener = () => setRevision((revision) => revision + 1);
    listeners.add(listener);
    viewers++;
    runReview();
    return () => {
      viewers--;
      listeners.delete(listener);
    };
  }, []);
  return current;
}
