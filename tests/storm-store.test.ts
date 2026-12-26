import { beforeEach, describe, expect, it, vi } from 'vitest';
import { emptyData } from '../src/core/progress';
import { countStorm, emptyStorm, stormPiece, totalOf, type StormState } from '../src/core/storm';

// The database is not there in Node: one that keeps only the numbers of StormTrack stands in for it.
const disk: { storm: StormState; broken: boolean } = { storm: emptyStorm(), broken: false };
vi.mock('../src/storage/db', () => ({
  databaseEvents: {},
  isNewerDatabase: () => false,
  loadAll: async () => ({ ...emptyData(), storm: disk.storm }),
  changeStorm: async (change: (storm: StormState) => StormState) => {
    if (disk.broken) throw new Error('disk full');
    disk.storm = change(disk.storm);
  },
}));
const store = await import('../src/storage/store');
const total = (storm: StormState) => totalOf(stormPiece(storm, 'g1'));
const settle = () => new Promise((done) => setTimeout(done));

beforeEach(async () => {
  Object.assign(disk, { storm: emptyStorm(), broken: false });
  await store.loadStore();
});

describe('the numbers of StormTrack in the store', () => {
  it('a game that was finished in another tab stays counted', async () => {
    store.chooseStormPiece('g1');
    await settle();
    disk.storm = countStorm(disk.storm, 'g1', ['q', 'p']);
    store.recordStorm('g1', ['p']);
    await settle();
    expect(total(store.getStore().data.storm)).toBe(1);
    expect(total(disk.storm)).toBe(3);
    expect(disk.storm.active).toBe('g1');
  });

  it('a game that could not be saved is saved with the next one', async () => {
    disk.broken = true;
    store.recordStorm('g1', ['p', 'n']);
    await settle();
    expect(store.getStore().storage).toBe('failed');
    disk.broken = false;
    store.recordStorm('g1', ['r']);
    await settle();
    expect(total(disk.storm)).toBe(3);
  });
});
