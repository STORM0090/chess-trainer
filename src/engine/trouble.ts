// What went wrong with the engine on this device: counts and the last causes, for the diagnostics
// page. Kept in localStorage, because such a case is rare and the app is restarted in between.
// Nothing about a game is written here.

import { DATABASE_NAME } from '../build-info';
import type { EngineStage } from './uci-client';

export type TroubleKind =
  /** The engine reported an error while starting. */
  | 'error'
  /** No sign of life while starting. */
  | 'silence'
  /** It had started, and a search failed. */
  | 'search';

export interface EngineTrouble {
  at: number;
  kind: TroubleKind;
  stage: EngineStage;
  cause?: string;
}

export interface TroubleLog {
  errors: number;
  silences: number;
  searches: number;
  /** Starts that ended without an engine: the player saw "Попробовать ещё раз". */
  failedStarts: number;
  /** The newest first. */
  last: EngineTrouble[];
}

const KEY = `${DATABASE_NAME}:engine-trouble`;
const KEPT = 3;
const COUNTER = { error: 'errors', silence: 'silences', search: 'searches' } as const;

const empty = (): TroubleLog => ({ errors: 0, silences: 0, searches: 0, failedStarts: 0, last: [] });

/** Used once localStorage has refused a write (a private window). */
let memory: TroubleLog | undefined;

export function engineTroubles(): TroubleLog {
  if (memory) return memory;
  try {
    const saved = localStorage.getItem(KEY);
    return { ...empty(), ...(saved ? (JSON.parse(saved) as Partial<TroubleLog>) : {}) };
  } catch {
    return empty();
  }
}

function save(log: TroubleLog): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(log));
  } catch {
    memory = log;
  }
}

/** The end-to-end tests print every console line that starts with "[engine]". */
export function engineConsole(text: string): void {
  console.warn(`[engine] ${text}`);
}

export function noteTrouble(kind: TroubleKind, stage: EngineStage, cause?: string): void {
  const log = engineTroubles();
  const counter = COUNTER[kind];
  save({ ...log, [counter]: log[counter] + 1, last: [{ at: Date.now(), kind, stage, cause }, ...log.last].slice(0, KEPT) });
  engineConsole(`${kind} at stage "${stage}"${cause ? `: ${cause}` : ''}`);
}

export function noteFailedStart(): void {
  const log = engineTroubles();
  save({ ...log, failedStarts: log.failedStarts + 1 });
  engineConsole('the start failed');
}
