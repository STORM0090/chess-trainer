import { beforeEach, describe, expect, it, vi } from 'vitest';
import { importResult } from '../src/core/backup';
import { emptyData, type AppData } from '../src/core/progress';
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
    return disk.storm;
  },
  saveSettings: async () => {
    if (disk.broken) throw new Error('disk full');
  },
  replaceAll: async (data: AppData) => {
    disk.storm = data.storm;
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
    expect(total(disk.storm)).toBe(3);
    // The page shows it as well.
    expect(total(store.getStore().data.storm)).toBe(3);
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

  it('changes made one right after the other are stored once each', async () => {
    store.chooseStormPiece('g1');
    store.recordStorm('g1', ['p']);
    store.recordStorm('g1', ['q', 'n']);
    await settle();
    expect(total(disk.storm)).toBe(3);
    expect(store.getStore().data.storm).toEqual(disk.storm);
  });

  it('a write of something else that failed does not make this page overwrite another tab', async () => {
    disk.broken = true;
    store.updateSettings({ lastBackupAt: 1 });
    await settle();
    expect(store.getStore().storage).toBe('failed');
    disk.broken = false;
    disk.storm = countStorm(disk.storm, 'g1', ['q', 'p', 'p']);
    store.setStormSkin('g1', 'gold');
    await settle();
    expect(total(disk.storm)).toBe(3);
    expect(stormPiece(disk.storm, 'g1').skin).toBe('gold');
  });

  it('an older file leaves the numbers of the device, also those of another tab and those not saved yet', async () => {
    disk.broken = true;
    store.recordStorm('g1', ['r']);
    await settle();
    disk.broken = false;
    disk.storm = countStorm(disk.storm, 'g1', ['q', 'p', 'p']);
    expect(await store.replaceData((current) => importResult({ data: emptyData(), format: 11 }, current))).toBe(true);
    expect(total(disk.storm)).toBe(4);
    expect(total(store.getStore().data.storm)).toBe(4);
    // Nothing is left over to be counted again.
    store.recordStorm('g1', ['p']);
    await settle();
    expect(total(disk.storm)).toBe(5);
  });

  it('a file of format 12 replaces the numbers', async () => {
    store.recordStorm('g1', ['r']);
    await settle();
    expect(await store.replaceData((current) => importResult({ data: emptyData(), format: 12 }, current))).toBe(true);
    expect(disk.storm).toEqual(emptyStorm());
  });
});
