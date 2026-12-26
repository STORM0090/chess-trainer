// What the start of the app knows about every trap: enough for the lists, for the order in which
// traps open and for the plan of a session. Lines, texts and sources come with the trap itself, when
// it is opened. The index is made from the trap files during the build (vite.config.ts).

import { compareLadder } from './ladder.ts';
import { parseMovetext, sideOfPly, type Side } from './movetext.ts';
import type { Reliability, TrapFile } from './trap-types.ts';

/** A trap as the app loads it: without what only authors and the scripts read. */
export type AppTrap = Omit<TrapFile, 'notes' | 'prerequisites' | 'sources' | 'stageReason'>;

export function appTrap({ notes: _n, prerequisites: _p, sources: _s, stageReason: _r, ...rest }: TrapFile): AppTrap {
  return rest;
}

export interface TrapEntry {
  id: string;
  kind: TrapFile['kind'];
  /** The Russian title. */
  title: string;
  side: Side;
  stage: number;
  order: number;
  batch?: number;
  reliability: Reliability | null;
  /** Moves of the player in the main line: so long is its chain. */
  length: number;
}

function entryOf({ id, kind, title, side, stage, order, batch, verification, lines }: TrapFile): TrapEntry {
  const main = lines.find((line) => line.main);
  if (!main) throw new Error(`Trap "${id}" has no main line`);
  const length = parseMovetext(main.moves).filter(({ ply }) => sideOfPly(ply) === side).length;
  const entry: TrapEntry = { id, kind, title: title.ru, side, stage, order, reliability: verification?.reliability ?? null, length };
  return batch === undefined ? entry : { ...entry, batch };
}

/** Verified traps only, in ladder order: by stage, then by the `order` field of the file. */
export const indexOfTraps = (files: readonly TrapFile[]): TrapEntry[] =>
  files
    .filter((file) => file.verified === true && file.draft !== true)
    .sort(compareLadder)
    .map(entryOf);
