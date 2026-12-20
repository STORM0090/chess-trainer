import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { MAX_OWN, type OwnExercise } from '../src/core/own-games';
import { emptyData } from '../src/core/progress';
import { initSchedule } from '../src/core/schedule';
import { solvedPuzzles } from '../src/core/tactics';

// The database is not there in Node; what the store asks of it is checked instead.
vi.mock('../src/storage/db', () => ({
  databaseEvents: {},
  isNewerDatabase: () => false,
  loadAll: async () => emptyData(),
  saveOwn: vi.fn(async () => undefined),
  deleteOwn: vi.fn(async () => undefined),
  savePuzzle: vi.fn(async () => undefined),
  replaceAll: vi.fn(async () => undefined),
}));
const db = await import('../src/storage/db');
const store = await import('../src/storage/store');

const exercise = (n: number): OwnExercise => ({
  id: `own${n.toString(16).padStart(8, '0')}`,
  fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
  moves: 'e2e4 e7e5',
  played: 'd5',
  loss: 200,
  addedAt: 1,
});

beforeAll(initSchedule);
beforeEach(async () => {
  await store.loadStore();
  vi.clearAllMocks();
});

describe('exercises from own games in the store', () => {
  it('adds each position once and keeps its history', () => {
    expect(store.addOwnExercises([exercise(1), exercise(1), exercise(2)])).toEqual({ added: 2, known: 0, removed: 0, refused: 0 });
    store.recordPuzzle(exercise(1).id, 0, { errors: 0, hints: 0 }, false);
    expect(store.addOwnExercises([exercise(1), exercise(3)])).toEqual({ added: 1, known: 1, removed: 0, refused: 0 });
    const { data } = store.getStore();
    expect(Object.keys(data.own)).toHaveLength(3);
    expect(data.puzzles[exercise(1).id]?.clean).toBe(1);
    // Solved, but not one of the puzzles of the app.
    expect(solvedPuzzles(data.puzzles)).toBe(0);
  });

  it('does not bring back an exercise that was taken out, until all are cleared', () => {
    store.addOwnExercises([exercise(1), exercise(2)]);
    store.removeOwnExercise(exercise(1).id);
    expect(store.getStore().data.own[exercise(1).id]).toBeUndefined();
    expect(store.getStore().data.puzzles[exercise(1).id]).toBeUndefined();
    expect(store.addOwnExercises([exercise(1), exercise(2)])).toEqual({ added: 0, known: 1, removed: 1, refused: 0 });
    store.clearOwnExercises();
    expect(store.getStore().data.ownRemoved).toEqual([]);
    expect(store.addOwnExercises([exercise(1), exercise(2)]).added).toBe(2);
  });

  it('never keeps more than a progress file may hold', () => {
    store.addOwnExercises(Array.from({ length: MAX_OWN - 1 }, (_, n) => exercise(n)));
    expect(store.addOwnExercises([exercise(90_001), exercise(90_002), exercise(90_003)])).toMatchObject({ added: 1, refused: 2 });
    expect(Object.keys(store.getStore().data.own)).toHaveLength(MAX_OWN);
  });

  it('writes what it changed', () => {
    store.addOwnExercises([exercise(1)]);
    store.removeOwnExercise(exercise(1).id);
    expect(vi.mocked(db.saveOwn).mock.calls[0]).toMatchObject([[exercise(1)], [{ id: exercise(1).id }]]);
    expect(vi.mocked(db.deleteOwn).mock.calls).toEqual([[[exercise(1).id], [exercise(1).id]]]);
  });
});
