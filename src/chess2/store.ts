// Where the duel is kept: a small database of its own. The database of the trainer, its version
// and the progress file know nothing about it.

import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import { DATABASE_NAME } from '../build-info';
import type { GameRecord, JournalEntry } from './record';

export const CHESS2_DATABASE = `${DATABASE_NAME}#chess2`;
const CURRENT = 'current';

interface Schema extends DBSchema {
  game: { key: string; value: GameRecord };
  journal: { key: string; value: JournalEntry };
}

let opening: Promise<IDBPDatabase<Schema>> | undefined;

function database(): Promise<IDBPDatabase<Schema>> {
  opening ??= openDB<Schema>(CHESS2_DATABASE, 1, {
    upgrade(db) {
      db.createObjectStore('game');
      db.createObjectStore('journal', { keyPath: 'id' });
    },
  }).catch((error: unknown) => {
    // The next try opens it again.
    opening = undefined;
    throw error;
  });
  return opening;
}

/** What was found; the record is checked by the caller. */
export async function loadDuel(): Promise<{ game: unknown; journal: JournalEntry[] }> {
  const db = await database();
  const tx = db.transaction(['game', 'journal']);
  const [game, journal] = await Promise.all([tx.objectStore('game').get(CURRENT), tx.objectStore('journal').getAll()]);
  await tx.done;
  return { game, journal: journal.sort((a, b) => a.at - b.at) };
}

/** The game after an order; with `entry` it has ended. Both land together or not at all. */
export async function saveDuel(game: GameRecord, entry?: JournalEntry): Promise<void> {
  const db = await database();
  const tx = db.transaction(['game', 'journal'], 'readwrite');
  await Promise.all([tx.objectStore('game').put(game, CURRENT), entry && tx.objectStore('journal').put(entry)]);
  await tx.done;
}
