// What the app remembers about the player, and how one finished run changes it.
// Pure functions over plain objects: storage and UI live elsewhere.

import type { Camera } from './camera';
import type { ChainStep } from './chain';
import { previousInLadder, type LadderStep } from '../../shared/ladder.ts';
import { firstCard, nextReviewDay, reviewCard, type Grade, type StoredCard } from './schedule';
import { startOfNextLocalDay, type DayKey } from './days';
import type { DailyNorm, DayRecord } from './daily';
import type { OwnExercise } from './own-games';
import { emptyStorm, type StormState } from './storm';
import { emptyTactics, type PuzzleStat, type TacticsState } from './tactics';

export interface LineStat {
  /** Runs without errors and hints. */
  clean: number;
  failed: number;
  /** The player chose not to practise this deviation. */
  skipped: boolean;
}

export interface TrapProgress {
  id: string;
  /** First time the trap was opened. All times are milliseconds since the epoch. */
  seenAt: number | null;
  /** Depths of the backward chain completed without errors and hints. */
  chainDepth: number;
  /** Deviation lines, by `lineKey`. */
  lines: Record<string, LineStat>;
  /** Runs in chain mode, for the success rate. */
  runs: { clean: number; failed: number };
  /**
   * The trap counts as learned: the whole main line was played from move 1 without errors
   * and hints, or the player said they know it (`knownAt`).
   */
  learnedAt: number | null;
  /** The player pressed "Я это знаю" instead of going through the chain. */
  knownAt: number | null;
  /** FSRS state; exists once the trap is learned. */
  card: StoredCard | null;
  /** The next review opens at this time (the start of a local day). */
  dueAt: number | null;
  /** Reviews done, whatever the result. */
  reviews: number;
  /** First review without a wrong move. This opens the next trap. */
  masteredAt: number | null;
  updatedAt: number;
}

/** A game of the owner in which the trap came up. Nothing about the game itself is stored. */
export type GameOutcome = 'worked' | 'declined' | 'refuted';

export interface GameEntry {
  id: string;
  trapId: string;
  at: number;
  outcome: GameOutcome;
}

export const SOUND_VOLUMES = ['quiet', 'normal', 'loud'] as const;
export type SoundVolume = (typeof SOUND_VOLUMES)[number];

/** Clocks of a game against the bot: none, ten minutes, one minute. The rules are in clock.ts. */
export const TIME_CONTROLS = ['none', 'ten', 'bullet'] as const;
export type TimeControl = (typeof TIME_CONTROLS)[number];

/** Ready-made styles. Pieces and board are chosen together, or each from another style. */
export const STYLES = ['classic', 'retro', 'cyberpunk', 'tournament', 'minimal'] as const;
export type Style = (typeof STYLES)[number];

/**
 * The style behind a saved name; `undefined` when there never was one with this name. The
 * realistic style was taken out again: where it was chosen, there is the classic one now.
 */
export const styleOf = (name: unknown): Style | undefined =>
  name === 'realistic' ? 'classic' : STYLES.find((style) => style === name);

export interface Settings {
  /**
   * Test tool: the app's clock runs this many days ahead of the device, so reviews can be
   * checked without waiting. 0 in normal use.
   */
  clockShiftDays: number;
  /** Finished exercises a day that make the day count for the streak. */
  dailyNorm: DailyNorm;
  /** Local time of the calendar reminder, "HH:MM". Used when the `.ics` file is made. */
  reminderTime: string;
  /** When the progress file was last saved; `null` when never. */
  lastBackupAt: number | null;
  /** The backup hint is not shown before this time. */
  backupSnoozedUntil: number | null;
  /** The bot level offered next, from 1. */
  botLevel: number;
  /** Results of the latest games against the bot, newest last, at most BOT_RESULTS_KEPT. */
  botResults: ('win' | 'draw' | 'loss')[];
  /** Show the ШВУ checklist before every move in a game against the bot. */
  shvuChecklist: boolean;
  /** Daily notifications at `reminderTime`; the installed app only. */
  remindersOn: boolean;
  /** Sounds of moves. */
  soundOn: boolean;
  /** How loud the sounds are, relative to the media volume of the device. */
  soundVolume: SoundVolume;
  /** Vibration on the player's own moves; Android only. */
  vibrationOn: boolean;
  /** The time control chosen last for a game against the bot. */
  timeControl: TimeControl;
  /** The style that the pieces come from, and the one of the board. */
  pieces: Style;
  board: Style;
  /** The winter, by the year in which it began, that the player switched off (winter.ts). */
  winterOff: number | null;
  /** Bells now and then while a board is on the screen in winter. */
  bellsOn: boolean;
  /** A game against the bot is shown on the 3D board. */
  board3d: boolean;
  /** How the player left the 3D board; `null`: as it stands at first. */
  camera: Camera | null;
}

export const BOT_RESULTS_KEPT = 10;

export function defaultSettings(): Settings {
  return {
    clockShiftDays: 0,
    dailyNorm: 1,
    reminderTime: '19:00',
    lastBackupAt: null,
    backupSnoozedUntil: null,
    botLevel: 1,
    botResults: [],
    shvuChecklist: false,
    remindersOn: false,
    soundOn: true,
    soundVolume: 'normal',
    vibrationOn: true,
    timeControl: 'none',
    pieces: 'classic',
    board: 'classic',
    winterOff: null,
    bellsOn: true,
    board3d: false,
    camera: null,
  };
}

export interface AppData {
  traps: Record<string, TrapProgress>;
  games: GameEntry[];
  settings: Settings;
  /** Puzzles the player has tried, by puzzle id. */
  puzzles: Record<string, PuzzleStat>;
  tactics: TacticsState;
  /** The daily log, by local date. */
  days: Record<DayKey, DayRecord>;
  /**
   * Exercises made from the player's own games, by id. Positions and moves only: no names,
   * no dates, no links. Their attempts and review cards live in `puzzles` under the same id.
   */
  own: Record<string, OwnExercise>;
  /** Ids (hashes) of exercises the player took out one by one: importing the game again must not bring them back. */
  ownRemoved: string[];
  /** The piece that counts its captures, and the numbers of all of them. */
  storm: StormState;
}

/** Settings as an older build saved them: fields that came later are missing, and a style may be gone. */
export function savedSettings(saved: Partial<Settings>): Settings {
  const settings = { ...defaultSettings(), ...saved };
  const [pieces, board] = [styleOf(settings.pieces), styleOf(settings.board)];
  return { ...settings, pieces: pieces ?? 'classic', board: board ?? 'classic' };
}

export function emptyData(): AppData {
  return { traps: {}, games: [], settings: defaultSettings(), puzzles: {}, tactics: emptyTactics(), days: {}, own: {}, ownRemoved: [], storm: emptyStorm() };
}

export function emptyProgress(id: string): TrapProgress {
  return {
    id,
    seenAt: null,
    chainDepth: 0,
    lines: {},
    runs: { clean: 0, failed: 0 },
    learnedAt: null,
    knownAt: null,
    card: null,
    dueAt: null,
    reviews: 0,
    masteredAt: null,
    updatedAt: 0,
  };
}

export function markSeen(progress: TrapProgress, now: number): TrapProgress {
  return progress.seenAt === null ? { ...progress, seenAt: now, updatedAt: now } : progress;
}

/** Errors and hints of one run through a line. */
export interface RunResult {
  errors: number;
  hints: number;
}

export function isClean(result: RunResult): boolean {
  return result.errors === 0 && result.hints === 0;
}

export function gradeOf(result: RunResult): Grade {
  if (result.errors > 0) return 'again';
  return result.hints > 0 ? 'hard' : 'good';
}

/**
 * Records one run of a chain step. A main step counts only when it is clean and is the next
 * depth. Finishing the last depth makes the trap "learned" and schedules the first review
 * for the next day.
 */
export function applyChainRun(
  progress: TrapProgress,
  step: Pick<ChainStep, 'kind' | 'depth' | 'key'>,
  length: number,
  result: RunResult,
  now: number,
): TrapProgress {
  const clean = isClean(result);
  const next: TrapProgress = {
    ...progress,
    seenAt: progress.seenAt ?? now,
    runs: {
      clean: progress.runs.clean + (clean ? 1 : 0),
      failed: progress.runs.failed + (clean ? 0 : 1),
    },
    updatedAt: now,
  };
  if (step.kind === 'deviation') {
    const stat = progress.lines[step.key] ?? { clean: 0, failed: 0, skipped: false };
    next.lines = {
      ...progress.lines,
      [step.key]: clean ? { ...stat, clean: stat.clean + 1 } : { ...stat, failed: stat.failed + 1 },
    };
    return next;
  }
  if (!clean || step.depth !== progress.chainDepth + 1) return next;
  next.chainDepth = step.depth;
  if (next.chainDepth >= length && progress.learnedAt === null) {
    next.learnedAt = now;
    next.card = firstCard(progress.id, now);
    // FSRS would wait several days; the first review is always the next day.
    next.dueAt = startOfNextLocalDay(now);
  }
  return next;
}

/**
 * "Я это знаю": the trap is learned without the chain and goes into the reviews like any
 * learned trap. The next trap opens at once; the first review tomorrow shows whether the
 * player really knows it. Does nothing for a trap that is already learned.
 */
export function applyKnown(progress: TrapProgress, length: number, now: number): TrapProgress {
  if (progress.learnedAt !== null) return progress;
  return {
    ...progress,
    seenAt: progress.seenAt ?? now,
    chainDepth: Math.max(progress.chainDepth, length),
    learnedAt: now,
    knownAt: now,
    card: firstCard(progress.id, now),
    dueAt: startOfNextLocalDay(now),
    updatedAt: now,
  };
}

export function skipDeviation(progress: TrapProgress, key: string, now: number): TrapProgress {
  const stat = progress.lines[key] ?? { clean: 0, failed: 0, skipped: false };
  return {
    ...progress,
    lines: { ...progress.lines, [key]: { ...stat, skipped: true } },
    updatedAt: now,
  };
}

export function isReviewDue(progress: TrapProgress | undefined, now: number): boolean {
  return progress?.card != null && progress.dueAt !== null && progress.dueAt <= now;
}

/** Records a review. Does nothing for a trap that is not learned or not due. */
export function applyReview(progress: TrapProgress, grade: Grade, now: number): TrapProgress {
  if (!progress.card || !isReviewDue(progress, now)) return progress;
  const card = reviewCard(progress.card, grade, now);
  return {
    ...progress,
    card,
    dueAt: nextReviewDay(card, now),
    reviews: progress.reviews + 1,
    masteredAt: progress.masteredAt ?? (grade === 'again' ? null : now),
    updatedAt: now,
  };
}

export type TrapStatus = 'new' | 'seen' | 'started' | 'learned' | 'mastered';

export function trapStatus(progress: TrapProgress | undefined): TrapStatus {
  if (!progress) return 'new';
  if (progress.masteredAt !== null) return 'mastered';
  if (progress.learnedAt !== null) return 'learned';
  if (progress.chainDepth > 0) return 'started';
  return progress.seenAt !== null ? 'seen' : 'new';
}

/**
 * Traps whose practice is open. The first trap of the ladder is always open; each next one
 * opens when the one before it is mastered (learned and reviewed once without a wrong move)
 * or was marked as known by the player. A trap that was already started stays open, whatever
 * happens to the order later, and new traps in the middle close nothing (`previousInLadder`).
 */
export function unlockedIds(ladder: readonly LadderStep[], traps: Record<string, TrapProgress>): Set<string> {
  const open = new Set<string>();
  ladder.forEach(({ id }, index) => {
    const own = trapStatus(traps[id]);
    const previous = previousInLadder(ladder, index)?.id;
    const before = previous === undefined ? undefined : traps[previous];
    const previousDone =
      previous === undefined || trapStatus(before) === 'mastered' || (before?.knownAt ?? null) !== null;
    if (previousDone || own === 'started' || own === 'learned' || own === 'mastered') open.add(id);
  });
  return open;
}

/**
 * The open trap to go on with: one that has been practised already, or else the first that is
 * not learned. New traps may open above the one the player is in the middle of.
 */
export function trapInHand(ladder: readonly LadderStep[], traps: Record<string, TrapProgress>): string | undefined {
  const open = unlockedIds(ladder, traps);
  const left = ladder.filter(({ id }) => open.has(id) && (traps[id]?.learnedAt ?? null) === null);
  const begun = left.find(({ id }) => {
    const runs = traps[id]?.runs;
    return runs !== undefined && runs.clean + runs.failed > 0;
  });
  return (begun ?? left[0])?.id;
}

/** Learned traps whose review is open now, the longest waiting first. */
export function dueReviews(
  order: string[],
  traps: Record<string, TrapProgress>,
  now: number,
): string[] {
  return order
    .filter((id) => isReviewDue(traps[id], now))
    .sort((a, b) => (traps[a]?.dueAt ?? 0) - (traps[b]?.dueAt ?? 0));
}

export function gameCounts(games: GameEntry[], trapId: string): Record<GameOutcome, number> {
  const counts: Record<GameOutcome, number> = { worked: 0, declined: 0, refuted: 0 };
  for (const game of games) if (game.trapId === trapId) counts[game.outcome]++;
  return counts;
}
