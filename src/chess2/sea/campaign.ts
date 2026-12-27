// The campaign (docs/CHESS2-LEVELS.md, section 1.6): what is open follows from the battles that have ended, so it is
// written down nowhere else.

import { CLASSIC, isArmy, variationsOf, type Army } from './army.ts';
import { LEVELS } from './levels/index.ts';
import { FREE_VARIATIONS, type LevelEntry } from './record.ts';

export interface Progress {
  /** Levels that were won, and those whose special task was done. */
  won: ReadonlySet<number>;
  medals: ReadonlySet<number>;
  /** Defeats in a row, by level. */
  lost: ReadonlyMap<number, number>;
}

/** After so many defeats in a row the bot may be asked to err more. */
export const PATIENCE = 2;

/** `entries` from the first battle to the last one. */
export function progressOf(entries: readonly LevelEntry[]): Progress {
  const lost = new Map<number, number>();
  for (const { level, won } of entries) lost.set(level, won ? 0 : (lost.get(level) ?? 0) + 1);
  const levels = (which: (entry: LevelEntry) => boolean) => new Set(entries.filter(which).map(({ level }) => level));
  return { won: levels(({ won }) => won), medals: levels(({ medal }) => medal), lost };
}

/** A victory opens the next level. */
export const isOpen = ({ won }: Progress, level: number): boolean => level === 1 || won.has(level - 1);

export const mayBeEasier = ({ lost }: Progress, level: number): boolean => (lost.get(level) ?? 0) >= PATIENCE;

/** The variations that were won, in the order of the levels. */
export const openVariations = ({ won }: Progress): number[] => LEVELS.flatMap(({ number, reward }) => (won.has(number) ? [reward] : []));

/** An army that may go into a battle of the campaign now. */
export const mayGo = (progress: Progress, army: Army): boolean => {
  const variations = variationsOf(army);
  return isArmy(army) && variations.length <= FREE_VARIATIONS && variations.every((kind) => openVariations(progress).includes(kind));
};

/** The army of the last battle, as long as it may go. */
export const lastArmy = (progress: Progress, entries: readonly LevelEntry[]): Army => {
  const army = entries.at(-1)?.army;
  return army && mayGo(progress, army) ? army : CLASSIC;
};
