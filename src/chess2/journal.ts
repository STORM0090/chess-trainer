// The journal as text: what the player copies and sends.

import { fmt } from '../i18n';
import { c2 } from '../i18n/chess2.ru';
import type { JournalEntry } from './record';

const text = c2.journal;

/** "24.12 18:05" */
const dateText = (at: number) =>
  new Date(at).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }).replace(',', '');

/** "знамя", "подсчёт (третий повтор)" */
export const endText = ({ end, by }: Pick<JournalEntry, 'end' | 'by'>): string =>
  text.ends[end] + (by ? ` (${text.by[by]})` : '');

export const isWon = ({ player, winner }: JournalEntry): boolean => player === winner;

export function lineText(entry: JournalEntry, n: number): string {
  const { player, spoils } = entry;
  return fmt(text.line, {
    n,
    date: dateText(entry.at),
    bot: c2.setup.levels[entry.level],
    banners: entry.banners,
    side: text.sides[player] as string,
    result: isWon(entry) ? text.won : text.lost,
    end: endText(entry),
    round: entry.round,
    own: spoils[player],
    theirs: spoils[player === 0 ? 1 : 0],
  });
}

export function totalText(entries: readonly JournalEntry[]): string {
  const ends = (Object.keys(text.ends) as JournalEntry['end'][])
    .map((end) => [text.ends[end], entries.filter((entry) => entry.end === end).length] as const)
    .filter(([, count]) => count > 0)
    .map(([name, count]) => `${name} ${count}`)
    .join(', ');
  return fmt(text.total, {
    won: entries.filter(isWon).length,
    n: entries.length,
    ends,
    round: Math.round(entries.reduce((sum, { round }) => sum + round, 0) / Math.max(1, entries.length)),
  });
}

/** The whole journal, the oldest game first. */
export const journalText = (entries: readonly JournalEntry[], build: string): string =>
  [
    fmt(text.head, { build, n: entries.length }),
    ...entries.map((entry, index) => lineText(entry, index + 1)),
    totalText(entries),
  ].join('\n');
