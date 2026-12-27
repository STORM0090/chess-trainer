// Where the battles on the big map and those of the campaign are kept: a small database of their own. The
// databases of the trainer and of the duel know nothing about it.

import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import { DATABASE_NAME } from '../../build-info';
import { isOfLevel, type AnyEntry, type AnyRecord, type LevelEntry, type SeaEntry } from './record';

export const SEA_DATABASE = `${DATABASE_NAME}#chess2-sea`;
/** The battle on the big map and that of the campaign: neither knows of the other. */
const CURRENT = 'current';
const CAMPAIGN = 'campaign';
const ARMY = 'army';

interface Schema extends DBSchema {
  game: { key: string; value: AnyRecord };
  journal: { key: string; value: AnyEntry };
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
  return { game, journal: journal.filter((entry): entry is SeaEntry => !isOfLevel(entry)).sort((a, b) => a.at - b.at), army };
}

/** The battle of the campaign that goes on, and all those that have ended: what is open follows from them. */
export async function loadCampaign(): Promise<{ game: unknown; journal: LevelEntry[] }> {
  const db = await database();
  const tx = db.transaction(['game', 'journal']);
  const [game, journal] = await Promise.all([tx.objectStore('game').get(CAMPAIGN), tx.objectStore('journal').getAll()]);
  await tx.done;
  return { game, journal: journal.filter(isOfLevel).sort((a, b) => a.at - b.at) };
}

/** The battle after an order; with `entry` it has ended. Both land together or not at all. */
export async function saveSea(game: AnyRecord, entry?: AnyEntry): Promise<void> {
  const db = await database();
  const tx = db.transaction(['game', 'journal'], 'readwrite');
  const puts = [tx.objectStore('game').put(game, isOfLevel(game) ? CAMPAIGN : CURRENT), entry && tx.objectStore('journal').put(entry)];
  // Without waiting for the answers: whoever closes the app right after an order would lose that order.
  tx.commit();
  await Promise.all([...puts, tx.done]);
}

export async function saveArmy(army: number[]): Promise<void> {
  await (await database()).put('choice', army, ARMY);
}
