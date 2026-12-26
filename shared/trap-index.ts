// What the start of the app knows about every trap: enough for the lists, for the order in which
// traps open and for the plan of a session. Lines, texts and sources come with the trap itself, when
// it is opened. The index is made from the trap files during the build (vite.config.ts).

import { compareLadder } from './ladder.ts';
import { parseMovetext, sideOfPly, type Side } from './movetext.ts';
import type { LineResult, Reliability, TrapFile, TrapLine, Verification } from './trap-types.ts';

export type AppResult = Pick<LineResult, 'end' | 'cp' | 'mate'>;
type AppLine = Pick<TrapLine, 'tag' | 'main' | 'expect' | 'moves' | 'explanation'> & { result?: AppResult };

/** A trap as the app loads it: only what a screen shows or a rule asks. The rest is for authors and scripts. */
export interface AppTrap extends Pick<TrapFile, 'id' | 'kind' | 'side' | 'stage' | 'order' | 'batch' | 'rare'> {
  /** The Russian texts. */
  title: string;
  idea: string;
  lines: AppLine[];
  verification?: Pick<Verification, 'blowMoves' | 'reliability' | 'worstCorrectPlayCp'>;
}

export function appTrap(file: TrapFile): AppTrap {
  const { id, kind, side, stage, order, batch, rare, title, idea, lines, verification: checked } = file;
  // A field without a value is left out when this becomes JSON.
  return {
    id, kind, side, stage, order, batch, rare,
    title: title.ru,
    idea: idea.ru,
    lines: lines.map(({ tag, main, expect, moves, explanation, result }) => ({
      tag, main, expect, moves, explanation,
      result: result && { end: result.end, cp: result.cp, mate: result.mate },
    })),
    verification: checked && {
      blowMoves: checked.blowMoves,
      reliability: checked.reliability,
      worstCorrectPlayCp: checked.worstCorrectPlayCp,
    },
  };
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
