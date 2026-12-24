// Where the battles on the big map are kept: a small database of their own. The databases of the
// trainer and of the duel know nothing about it.

import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import { DATABASE_NAME } from '../../build-info';
import type { SeaEntry, SeaRecord } from './record';

export const SEA_DATABASE = `${DATABASE_NAME}#chess2-sea`;
const CURRENT = 'current';
const ARMY = 'army';

interface Schema extends DBSchema {
  game: { key: string; value: SeaRecord };
  journal: { key: string; value: SeaEntry };
  /** What the player chose last. */
  choice: { key: string; value: number[] };
}

let opening: Promise<IDBPDatabase<Schema>> | undefined;

function database(): Promise<IDBPDatabase<Schema>> {
  opening ??= openDB<Schema>(SEA_DATABASE, 1, {
    upgrade(db) {
      db.createObjectStore('game');
      db.createObjectStore('journal', { keyPath: 'id' });
      db.createObjectStore('choice');
    },
  }).catch((error: unknown) => {
    // The next try opens it again.
    opening = undefined;
    throw error;
  });
  return opening;
}

/** What was found; the record is checked by the caller. */
export async function loadSea(): Promise<{ game: unknown; journal: SeaEntry[]; army: number[] | undefined }> {
  const db = await database();
  const tx = db.transaction(['game', 'journal', 'choice']);
  const [game, journal, army] = await Promise.all([
    tx.objectStore('game').get(CURRENT),
    tx.objectStore('journal').getAll(),
    tx.objectStore('choice').get(ARMY),
  ]);
  await tx.done;
  return { game, journal: journal.sort((a, b) => a.at - b.at), army };
}

/** The battle after an order; with `entry` it has ended. Both land together or not at all. */
export async function saveSea(game: SeaRecord, entry?: SeaEntry): Promise<void> {
  const db = await database();
  const tx = db.transaction(['game', 'journal'], 'readwrite');
  await Promise.all([tx.objectStore('game').put(game, CURRENT), entry && tx.objectStore('journal').put(entry)]);
  await tx.done;
}

export async function saveArmy(army: number[]): Promise<void> {
  await (await database()).put('choice', army, ARMY);
}
