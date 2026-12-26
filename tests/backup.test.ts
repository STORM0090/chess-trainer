import { beforeAll, describe, expect, it } from 'vitest';
import { applyActivity, emptyDay } from '../src/core/daily';
import { startOfNextLocalDay } from '../src/core/days';
import { BACKUP_FORMAT, backupFileName, importResult, makeBackup, parseBackup } from '../src/core/backup';
import {
  applyChainRun,
  applyReview,
  defaultSettings,
  emptyData,
  emptyProgress,
  type AppData,
} from '../src/core/progress';
import { initSchedule } from '../src/core/schedule';
import { emptyStorm } from '../src/core/storm';
import { applyPuzzleStat, emptyTactics, newOwnStat } from '../src/core/tactics';

const fixtures = import.meta.glob<string>('./fixtures/*.json', { eager: true, query: '?raw', import: 'default' });
const fixture = (name: string) => fixtures[`./fixtures/${name}`] ?? '';

const NOW = new Date(2026, 10, 14, 21, 30).getTime();
const TOMORROW = new Date(2026, 10, 15, 9, 0).getTime();
const CLEAN = { errors: 0, hints: 0 };

beforeAll(initSchedule);

function sample(): AppData {
  let fools = emptyProgress('fools-mate');
  fools = applyChainRun(fools, { kind: 'main', depth: 1, key: 'aaaaaaaa' }, 2, CLEAN, NOW);
  fools = applyChainRun(fools, { kind: 'main', depth: 2, key: 'aaaaaaaa' }, 2, CLEAN, NOW);
  fools = applyChainRun(fools, { kind: 'deviation', depth: 2, key: '0123abcd' }, 2, { errors: 1, hints: 0 }, NOW);
  fools = applyReview(fools, 'good', TOMORROW);
  return {
    traps: { 'fools-mate': fools, 'legal-mate': emptyProgress('legal-mate') },
    games: [{ id: 'g1', trapId: 'fools-mate', at: NOW, outcome: 'declined' }],
    settings: {
      ...defaultSettings(),
      dailyNorm: 3,
      reminderTime: '07:30',
      lastBackupAt: NOW,
      botLevel: 4,
      botResults: ['loss', 'win', 'draw'],
      shvuChecklist: true,
      remindersOn: true,
      soundOn: false,
      soundVolume: 'loud',
      vibrationOn: false,
      timeControl: 'bullet',
      pieces: 'retro',
      board: 'tournament',
    },
    puzzles: {
      '0000D': applyPuzzleStat(undefined, '0000D', { errors: 0, hints: 0 }, NOW),
      cfxZa: applyPuzzleStat(undefined, 'cfxZa', { errors: 2, hints: 1 }, NOW),
      own0123abcd: applyPuzzleStat(newOwnStat('own0123abcd', NOW), 'own0123abcd', { errors: 1, hints: 0 }, NOW),
    },
    own: {
      own0123abcd: {
        id: 'own0123abcd',
        fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
        moves: 'e2e4 e7e5',
        played: 'd5',
        loss: 240,
        addedAt: NOW,
      },
    },
    ownRemoved: ['own0000beef'],
    days: {
      '2026-11-14': {
        ...applyActivity(applyActivity(emptyDay('2026-11-14'), 'puzzle', true, 1, NOW), 'trapStep', false, 1, NOW),
        newTrap: 'fools-mate',
        session: [
          { kind: 'puzzle', id: '0000D', role: 'warmup', done: true, clean: true },
          { kind: 'trapReview', id: 'fools-mate', done: false, clean: null },
          { kind: 'trapStep', id: 'legal-mate', done: false, clean: null },
          { kind: 'puzzle', id: 'cfxZa', role: 'review', done: false, clean: null },
        ],
      },
    },
    tactics: {
      level: 1,
      test: { at: NOW, results: [true, true, false, true, true, true, false, true, true, false], level: 1 },
      recent: [true, false, true],
      updatedAt: NOW,
    },
    storm: {
      active: 'g1',
      pieces: {
        g1: { taken: { p: 71, n: 20, b: 28, r: 18, q: 10 }, best: 5, skin: 'neon' },
        a2: { taken: { p: 0, n: 0, b: 0, r: 0, q: 0 }, best: 0, skin: 'gold' },
      },
    },
  };
}

function fileWith(change: (file: Record<string, any>) => void): string {
  const file = JSON.parse(JSON.stringify(makeBackup(sample(), NOW, '0.4.0')));
  change(file);
  return JSON.stringify(file);
}

describe('progress file', () => {
  it('survives export and import unchanged', () => {
    const data = sample();
    const parsed = parseBackup(JSON.stringify(makeBackup(data, NOW, '0.4.0')));
    expect(parsed).toEqual({
      ok: true,
      data,
      format: BACKUP_FORMAT,
      exportedAt: new Date(NOW).toISOString(),
      appVersion: '0.4.0',
    });
    expect(parseBackup(JSON.stringify(makeBackup(emptyData(), NOW, '0.4.0')))).toMatchObject({ ok: true });
  });

  it('is named by the local date', () => {
    expect(backupFileName(NOW)).toBe('chess-trainer-2026-11-14.json');
  });

  it('keeps progress of traps this version does not know', () => {
    const text = fileWith((file) => {
      file.data.traps['future-trap'] = { ...file.data.traps['legal-mate'], id: 'future-trap' };
    });
    const parsed = parseBackup(text);
    expect(parsed.ok && Object.keys(parsed.data.traps)).toContain('future-trap');
  });

  it('keeps only the known fields of a card', () => {
    const text = fileWith((file) => {
      file.data.puzzles['cfxZa'].card.extra = 'something';
    });
    const parsed = parseBackup(text);
    expect(parsed.ok && Object.keys(parsed.data.puzzles['cfxZa']?.card ?? {})).not.toContain('extra');
  });

  it('reads a file written before the "known" mark existed', () => {
    const text = fileWith((file) => {
      delete file.data.traps['fools-mate'].knownAt;
    });
    const parsed = parseBackup(text);
    expect(parsed.ok && parsed.data.traps['fools-mate']?.knownAt).toBeNull();
  });

  it('opens the file the M3 build wrote (format 1): traps and games, nothing else yet', () => {
    const parsed = parseBackup(fixture('backup-format-1.json'));
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.appVersion).toBe('0.4.0');
    expect(Object.keys(parsed.data.traps)).toEqual(['fools-mate', 'fools-mate-white', 'scholars-mate']);
    expect(parsed.data.traps['fools-mate']).toMatchObject({ chainDepth: 2, reviews: 1 });
    expect(parsed.data.traps['fools-mate']?.masteredAt).not.toBeNull();
    expect(parsed.data.traps['fools-mate-white']?.knownAt).not.toBeNull();
    expect(parsed.data.games).toHaveLength(2);
    expect(parsed.data.puzzles).toEqual({});
    expect(parsed.data.tactics).toEqual(emptyTactics());
    expect(parsed.data.days).toEqual({});
    expect(parsed.data.settings).toEqual(defaultSettings());
  });

  it('opens the file the M4 build wrote (format 2) and gives failed puzzles a review card', () => {
    const parsed = parseBackup(fixture('backup-format-2.json'));
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.appVersion).toBe('0.5.0');
    expect(Object.keys(parsed.data.traps)).toHaveLength(3);
    expect(parsed.data.tactics).toMatchObject({ level: 1, recent: [true, false, true] });
    expect(parsed.data.tactics.test?.results).toHaveLength(10);
    const { cfxZa, '9j0SG': retried, VJHBV: failed } = parsed.data.puzzles;
    // Solved at once, and failed then solved: nothing to review.
    expect(cfxZa).toMatchObject({ attempts: 1, clean: 1, card: null, dueAt: null });
    expect(retried).toMatchObject({ attempts: 2, clean: 1, lastClean: true, card: null, dueAt: null });
    // Failed last time: due on the day after, as the M4 rule "on another day" had it.
    expect(failed?.card).not.toBeNull();
    expect(failed?.dueAt).toBe(startOfNextLocalDay(failed?.lastAt ?? 0));
    expect(parsed.data.days).toEqual({});
    expect(parsed.data.settings).toEqual(defaultSettings());
  });

  it('reads a file of format 4 (M6): notifications start switched off', () => {
    const parsed = parseBackup(
      fileWith((file) => {
        file.format = 4;
        delete file.data.settings.remindersOn;
      }),
    );
    expect(parsed.ok && parsed.data.settings.remindersOn).toBe(false);
    expect(parsed.ok && parsed.data.settings.botLevel).toBe(4);
  });

  it('reads a file of format 5 (M7): no exercises from own games yet', () => {
    const parsed = parseBackup(
      fileWith((file) => {
        file.format = 5;
        delete file.data.own;
      }),
    );
    expect(parsed.ok && parsed.data.own).toEqual({});
    expect(parsed.ok && parsed.data.settings.remindersOn).toBe(true);
  });

  it('reads a file of format 6 (M8): sounds and vibration start switched on', () => {
    const parsed = parseBackup(
      fileWith((file) => {
        file.format = 6;
        delete file.data.settings.soundOn;
        delete file.data.settings.soundVolume;
        delete file.data.settings.vibrationOn;
      }),
    );
    expect(parsed.ok && parsed.data.settings).toMatchObject({
      remindersOn: true,
      soundOn: true,
      soundVolume: 'normal',
      vibrationOn: true,
    });
    expect(parsed.ok && Object.keys(parsed.data.own)).toEqual(['own0123abcd']);
  });

  it('reads a file of the first M8a previews: no list of removed exercises', () => {
    const parsed = parseBackup(fileWith((file) => delete file.data.ownRemoved));
    expect(parsed.ok && parsed.data.ownRemoved).toEqual([]);
    expect(parsed.ok && Object.keys(parsed.data.own)).toEqual(['own0123abcd']);
  });

  it('drops the record of an exercise that is not in the file', () => {
    const parsed = parseBackup(
      fileWith((file) => (file.data.puzzles.own99999999 = { ...file.data.puzzles.own0123abcd, id: 'own99999999' })),
    );
    expect(parsed.ok && Object.keys(parsed.data.puzzles).sort()).toEqual(['0000D', 'cfxZa', 'own0123abcd']);
  });

  it('a puzzle id that is a word of the language is only an id', () => {
    const parsed = parseBackup(
      fileWith((file) => (file.data.puzzles.constructor = { ...file.data.puzzles.cfxZa, id: 'constructor' })),
    );
    expect(parsed.ok && Object.keys(importResult(parsed, sample()).puzzles)).toContain('constructor');
    expect(parsed.ok && Object.hasOwn(parsed.data.own, 'constructor')).toBe(false);
  });

  it('a file of an older build does not remove the exercises from own games', () => {
    // M7 exports a database that M8a wrote to: the puzzle records are there, the exercises are not.
    const current = sample();
    const older = parseBackup(
      fileWith((file) => {
        file.format = 5;
        delete file.data.own;
        delete file.data.ownRemoved;
        file.data.puzzles.own0123abcd.attempts = 7;
        file.data.puzzles.own99999999 = { ...file.data.puzzles.own0123abcd, id: 'own99999999' };
      }),
    );
    if (!older.ok) throw new Error('not read');
    const result = importResult(older, current);
    expect(result.own).toEqual(current.own);
    expect(result.ownRemoved).toEqual(['own0000beef']);
    // Its newer record is used; a record without an exercise is not.
    expect(result.puzzles.own0123abcd?.attempts).toBe(7);
    expect(result.puzzles.own99999999).toBeUndefined();
    // A real M7 file knows nothing about the exercise: its card on the device stays.
    const m7 = parseBackup(fixture('backup-format-5.json'));
    if (!m7.ok) throw new Error('not read');
    expect(importResult(m7, current).puzzles.own0123abcd).toEqual(current.puzzles.own0123abcd);
    // On a device without exercises the file is taken as it is, without the leftovers.
    expect(Object.keys(importResult(older, emptyData()).puzzles)).not.toContain('own0123abcd');
  });

  it('a file of this format replaces the exercises too', () => {
    const file = parseBackup(fileWith((raw) => (raw.data.own = {})));
    if (!file.ok) throw new Error('not read');
    expect(importResult(file, sample())).toBe(file.data);
    expect(file.data.own).toEqual({});
  });

  it('a file from before StormTrack leaves the numbers on the device alone', () => {
    const older = parseBackup(
      fileWith((file) => {
        file.format = 11;
        delete file.data.storm;
      }),
    );
    if (!older.ok) throw new Error('not read');
    expect(older.data.storm).toEqual(emptyStorm());
    const result = importResult(older, sample());
    expect(result).toEqual({ ...older.data, storm: sample().storm });
    // A file that has them replaces them.
    const newer = parseBackup(fileWith((file) => (file.data.storm = { active: null, pieces: {} })));
    expect(newer.ok && importResult(newer, sample()).storm).toEqual(emptyStorm());
  });

  it('takes no impossible numbers of StormTrack', () => {
    const wrong: ((storm: any) => void)[] = [
      (storm) => (storm.active = 'e4'),
      (storm) => (storm.pieces.e4 = storm.pieces.g1),
      (storm) => (storm.pieces.g1.taken.p = -1),
      (storm) => (storm.pieces.g1.taken.p = 1.5),
      (storm) => delete storm.pieces.g1.taken.q,
      (storm) => (storm.pieces.g1.best = 16),
      (storm) => (storm.pieces.g1.best = 0),
      (storm) => (storm.pieces.a2.best = 1),
      (storm) => (storm.pieces.g1.skin = 'silver'),
      (storm) => (storm.pieces = []),
    ];
    for (const change of wrong) {
      expect(parseBackup(fileWith((file) => change(file.data.storm))), String(change)).toEqual({ ok: false, problem: 'damaged' });
    }
    expect(parseBackup(fileWith((file) => delete file.data.storm))).toEqual({ ok: false, problem: 'damaged' });
  });

  it('opens a bot level above this ladder at its top level', () => {
    const parsed = parseBackup(fileWith((file) => (file.data.settings.botLevel = 99)));
    expect(parsed.ok && parsed.data.settings.botLevel).toBe(13);
  });

  it('reads a file of format 3 (M5): the bot settings start from their defaults', () => {
    const text = fileWith((file) => {
      file.format = 3;
      delete file.data.settings.botLevel;
      delete file.data.settings.botResults;
      delete file.data.settings.shvuChecklist;
      delete file.data.settings.remindersOn;
    });
    const parsed = parseBackup(text);
    expect(parsed.ok && parsed.data.settings).toEqual({
      ...defaultSettings(),
      dailyNorm: 3,
      reminderTime: '07:30',
      lastBackupAt: NOW,
    });
    expect(parsed.ok && Object.keys(parsed.data.days)).toEqual(['2026-11-14']);
  });

  it('reads a file without styles (format 7, and format 8 of M11): the classic look', () => {
    for (const format of [7, 8]) {
      const text = fileWith((file) => {
        file.format = format;
        delete file.data.settings.pieces;
        delete file.data.settings.board;
      });
      const parsed = parseBackup(text);
      expect(parsed.ok && parsed.data.settings).toEqual({
        ...sample().settings,
        timeControl: format === 7 ? 'none' : 'bullet',
        pieces: 'classic',
        board: 'classic',
      });
    }
  });

  it('reads a file that knows no winter (format 9): snow and bells are switched on', () => {
    const text = fileWith((file) => {
      file.format = 9;
      delete file.data.settings.winterOff;
      delete file.data.settings.bellsOn;
    });
    const parsed = parseBackup(text);
    expect(parsed.ok && parsed.data.settings).toEqual({ ...sample().settings, winterOff: null, bellsOn: true });
  });

  it('keeps the winter that was switched off, and takes nothing else for one', () => {
    const settings = (change: object) => parseBackup(fileWith((file) => Object.assign(file.data.settings, change)));
    const off = settings({ winterOff: 2026, bellsOn: false });
    expect(off.ok && off.data.settings).toMatchObject({ winterOff: 2026, bellsOn: false });
    for (const wrong of [{ winterOff: true }, { winterOff: -1 }, { winterOff: 20260.5 }, { winterOff: '2026' }, { bellsOn: null }]) {
      expect(settings(wrong), JSON.stringify(wrong)).toEqual({ ok: false, problem: 'damaged' });
    }
  });

  it('reads a file that knows no 3D board (format 10): the usual board, and the camera as at first', () => {
    const text = fileWith((file) => {
      file.format = 10;
      delete file.data.settings.board3d;
      delete file.data.settings.camera;
    });
    const parsed = parseBackup(text);
    expect(parsed.ok && parsed.data.settings).toEqual({ ...sample().settings, board3d: false, camera: null });
  });

  it('keeps the 3D board and its camera, and takes nothing else for them', () => {
    const settings = (change: object) => parseBackup(fileWith((file) => Object.assign(file.data.settings, change)));
    const camera = { yaw: -0.5, pitch: 0.8, zoom: 1.5, x: 0, z: 1 };
    const turned = settings({ board3d: true, camera });
    expect(turned.ok && turned.data.settings).toMatchObject({ board3d: true, camera });
    // Only what belongs to a camera is taken over.
    const more = settings({ camera: { ...camera, more: 1 } });
    expect(more.ok && more.data.settings.camera).toEqual(camera);
    const { zoom: _, ...short } = camera;
    for (const wrong of [{ board3d: 1 }, { board3d: null }, { camera: 0 }, { camera: [] }, { camera: short }, { camera: { ...camera, yaw: '1' } }, { camera: { ...camera, x: 1e9 } }]) {
      expect(settings(wrong), JSON.stringify(wrong)).toEqual({ ok: false, problem: 'damaged' });
    }
  });

  it('gives the classic look to whoever saved the realistic one, which is gone', () => {
    for (const change of [{ pieces: 'realistic' }, { board: 'realistic' }, { pieces: 'realistic', board: 'realistic' }]) {
      const parsed = parseBackup(fileWith((file) => Object.assign(file.data.settings, change)));
      const classic = Object.fromEntries(Object.keys(change).map((name) => [name, 'classic']));
      expect(parsed.ok && parsed.data.settings).toEqual({ ...sample().settings, ...classic });
    }
  });

  it('reads a file without a time control: no clock in format 7 and in those of previews without M11, damaged in 8', () => {
    const without = (format: number) =>
      parseBackup(
        fileWith((file) => {
          file.format = format;
          delete file.data.settings.timeControl;
        }),
      );
    expect(without(8)).toEqual({ ok: false, problem: 'damaged' });
    for (const format of [7, 9, 10]) {
      const parsed = without(format);
      expect(parsed.ok && parsed.data.settings.timeControl).toBe('none');
    }
  });

  it('writes a file that an import brings back unchanged after an older file was read', () => {
    const old = parseBackup(fixture('backup-format-2.json'));
    if (!old.ok) throw new Error('fixture');
    const again = parseBackup(JSON.stringify(makeBackup(old.data, NOW, '0.6.0')));
    expect(again.ok && again.data).toEqual(old.data);
  });

  it('keeps a level that was never set', () => {
    const text = fileWith((file) => {
      file.data.tactics = emptyTactics();
    });
    const parsed = parseBackup(text);
    expect(parsed.ok && parsed.data.tactics).toEqual(emptyTactics());
  });

  it('refuses text that is not a progress file', () => {
    expect(parseBackup('not json')).toEqual({ ok: false, problem: 'notJson' });
    expect(parseBackup('[1, 2]')).toEqual({ ok: false, problem: 'notBackup' });
    expect(parseBackup('{"app":"other","format":1}')).toEqual({ ok: false, problem: 'notBackup' });
  });

  it('refuses a file from a newer version', () => {
    const text = fileWith((file) => {
      file.format = BACKUP_FORMAT + 1;
    });
    expect(parseBackup(text)).toEqual({ ok: false, problem: 'newerFormat' });
  });

  it('refuses a damaged file instead of importing a part of it', () => {
    const damaged: ((file: Record<string, any>) => void)[] = [
      (file) => delete file.data,
      (file) => (file.data.traps = []),
      (file) => delete file.data.settings.soundOn,
      (file) => (file.data.settings.vibrationOn = 'yes'),
      (file) => (file.data.settings.soundVolume = 'deafening'),
      (file) => (file.data.settings.pieces = 'plastic'),
      (file) => delete file.data.settings.board,
      (file) => (file.data.settings.timeControl = 'blitz'),
      (file) => (file.data.traps['fools-mate'].chainDepth = -1),
      (file) => (file.data.traps['fools-mate'].chainDepth = '2'),
      (file) => (file.data.traps['fools-mate'].id = 'legal-mate'),
      (file) => (file.data.traps['fools-mate'].knownAt = 'yes'),
      (file) => (file.data.traps['fools-mate'].card.dueAt = 'tomorrow'),
      (file) => delete file.data.traps['fools-mate'].card.stability,
      (file) => (file.data.traps['fools-mate'].lines['0123abcd'].skipped = 'no'),
      (file) => (file.data.traps['fools-mate'].lines['<script>'] = { clean: 0, failed: 0, skipped: false }),
      (file) => (file.data.games[0].outcome = 'won'),
      (file) => (file.data.games[0].trapId = 'Not An Id'),
      (file) => (file.data.settings = { clockShiftDays: 1.5 }),
      (file) => delete file.exportedAt,
      (file) => delete file.data.puzzles,
      (file) => delete file.data.tactics,
      (file) => (file.data.puzzles['cfxZa'].id = '0000D'),
      (file) => (file.data.puzzles['cfxZa'].clean = 5),
      (file) => (file.data.puzzles['cfxZa'].lastClean = 'no'),
      (file) => (file.data.puzzles['<script>'] = { id: '<script>', attempts: 1, clean: 0, lastAt: 1, lastClean: false }),
      (file) => (file.data.tactics.level = 9),
      (file) => (file.data.tactics.level = '1'),
      (file) => (file.data.tactics.recent = [1, 0]),
      (file) => (file.data.tactics.test.results = 'all'),
      (file) => (file.data.tactics.test.level = -1),
      (file) => (file.data.puzzles['cfxZa'].dueAt = null),
      (file) => (file.data.puzzles['0000D'].dueAt = 5),
      (file) => delete file.data.puzzles['cfxZa'].card,
      (file) => (file.data.puzzles['cfxZa'].card.stability = 'high'),
      (file) => delete file.data.days,
      (file) => (file.data.days['2026-11-14'].date = '2026-11-15'),
      (file) => (file.data.days['2026-02-30'] = { ...file.data.days['2026-11-14'], date: '2026-02-30' }),
      (file) => (file.data.days['2026-11-14'].done = -1),
      (file) => (file.data.days['2026-11-14'].newTrap = 'Not An Id'),
      (file) => (file.data.days['2026-11-14'].session[0].kind = 'game'),
      (file) => (file.data.days['2026-11-14'].session[0].role = 'boss'),
      (file) => (file.data.days['2026-11-14'].session[1].id = '<script>'),
      (file) => (file.data.days['2026-11-14'].session[2].clean = 'yes'),
      (file) => (file.data.days['2026-11-14'].session = 'none'),
      (file) => (file.data.puzzles['cfxZa'].card.state = 9),
      (file) => (file.data.puzzles['cfxZa'].card.stability = 0),
      (file) => (file.data.puzzles['cfxZa'].card.reps = 1.5),
      (file) => (file.data.puzzles['cfxZa'].card.scheduleStatus = 'Bad Status!'),
      (file) => (file.data.puzzles['cfxZa'].dueAt = 1e300),
      (file) => (file.data.traps['fools-mate'].updatedAt = 9e15),
      (file) => (file.data.settings.dailyNorm = 2),
      (file) => (file.data.settings.reminderTime = '25:00'),
      (file) => (file.data.settings.lastBackupAt = 'never'),
      (file) => delete file.data.settings.backupSnoozedUntil,
      (file) => (file.data.settings.botLevel = 0),
      (file) => (file.data.settings.botResults = ['won']),
      (file) => (file.data.settings.botResults = Array(11).fill('win')),
      (file) => (file.data.settings.shvuChecklist = 'on'),
      (file) => delete file.data.settings.remindersOn,
      (file) => delete file.data.own,
      (file) => (file.data.own['own0123abcd'].id = 'own00000000'),
      (file) => (file.data.own['own0123abcd'].moves = 'e2e5 e7e5'),
      (file) => (file.data.own['own0123abcd'].fen = 'x'),
      (file) => (file.data.own['own0123abcd'].played = '<b>'),
      // Takes the king.
      (file) => Object.assign(file.data.own['own0123abcd'], { fen: '4k3/p7/8/8/8/8/4R3/4K3 w - - 0 1', moves: 'e2e8 a7a6' }),
      (file) => (file.data.ownRemoved = ['constructor']),
      (file) => (file.data.ownRemoved = 'own0000beef'),
      (file) => (file.data.own['own0123abcd'].loss = -5),
      (file) => (file.data.own['bad id'] = { ...file.data.own['own0123abcd'], id: 'bad id' }),
    ];
    for (const change of damaged) {
      expect(parseBackup(fileWith(change)), String(change)).toEqual({ ok: false, problem: 'damaged' });
    }
  });
});

// Files exported by the real builds of M5 (format 3), M6 (format 4) and M7 (format 5), made on
// 2026-11-17 by driving each build in a browser: settings changed, a trap step, puzzles (one
// failed, so it has a review card), the daily session on three days with the test clock.
describe('files written by the real builds of M5, M6 and M7', () => {
  const builds = [
    { format: 3, app: '0.6.0' },
    { format: 4, app: '0.7.0' },
    { format: 5, app: '0.8.0' },
  ];

  for (const build of builds) {
    it(`opens the file of format ${build.format} (version ${build.app}) with everything in it`, () => {
      const text = fixture(`backup-format-${build.format}.json`);
      expect(JSON.parse(text)).toMatchObject({ app: 'chess-trainer', format: build.format, appVersion: build.app });
      const parsed = parseBackup(text);
      expect(parsed.ok).toBe(true);
      if (!parsed.ok) return;
      const { data } = parsed;

      expect(Object.keys(data.traps)).toEqual(['fools-mate']);
      expect(data.settings).toMatchObject({ dailyNorm: 3, reminderTime: '07:30', clockShiftDays: 2 });
      expect(data.settings.lastBackupAt).not.toBeNull();
      // Settings a build did not have start from their defaults.
      expect(data.settings).toMatchObject({ botLevel: 1, botResults: [], shvuChecklist: false, remindersOn: false });

      const puzzles = Object.values(data.puzzles);
      expect(puzzles).toHaveLength(4);
      const reviewed = puzzles.filter((puzzle) => puzzle.card !== null);
      expect(reviewed).toHaveLength(1);
      expect(reviewed[0]?.dueAt).not.toBeNull();

      expect(Object.keys(data.days).sort()).toEqual(['2026-11-17', '2026-11-18', '2026-11-19']);
      expect(Object.values(data.days).filter((day) => day.metAt !== null)).toHaveLength(1);
      for (const day of Object.values(data.days)) expect(day.session).toHaveLength(6);
      expect(data.tactics.recent).toEqual([true, false, true, true]);

      // Saved again by this build and read back, nothing changes.
      const again = parseBackup(JSON.stringify(makeBackup(data, NOW, '9.9.9')));
      expect(again.ok && again.data).toEqual(data);
    });
  }
});

// Exported by the M8a build on 2026-12-20 after importing two made-up games: one exercise
// solved, the other one taken out.
describe('a file written by the real build of M8a', () => {
  it('opens with its exercises', () => {
    const text = fixture('backup-format-6.json');
    expect(JSON.parse(text)).toMatchObject({ app: 'chess-trainer', format: 6, appVersion: '0.9.0' });
    const parsed = parseBackup(text);
    if (!parsed.ok) throw new Error('not read');
    const [id] = Object.keys(parsed.data.own);
    expect(parsed.data.own[id ?? '']?.played).toBe('Nc6');
    expect(parsed.data.puzzles[id ?? '']).toMatchObject({ attempts: 1, clean: 1 });
    expect(parsed.data.ownRemoved).toHaveLength(1);
    // This is also what v0.9.0, the first release, writes.
    expect(parsed.data.settings).toMatchObject({ soundOn: true, vibrationOn: true });
  });
});

// Exported by the M10 build on 2026-12-23: the file above imported, then the sounds set to loud
// and the vibration switched off.
describe('a file written by the real build of M10', () => {
  it('opens with its switches and everything older', () => {
    const text = fixture('backup-format-7.json');
    expect(JSON.parse(text)).toMatchObject({ app: 'chess-trainer', format: 7, appVersion: '0.10.0' });
    const parsed = parseBackup(text);
    if (!parsed.ok) throw new Error('not read');
    expect(parsed.data.settings).toMatchObject({ soundOn: true, soundVolume: 'loud', vibrationOn: false });
    expect(Object.keys(parsed.data.own)).toHaveLength(1);
  });

  it('the first preview wrote the same format without a volume', () => {
    const text = fixture('backup-format-7-first-preview.json');
    expect(text).not.toContain('soundVolume');
    const parsed = parseBackup(text);
    if (!parsed.ok) throw new Error('not read');
    expect(parsed.data.settings).toMatchObject({ soundOn: false, soundVolume: 'normal', vibrationOn: true });
  });
});

// Exported by the M11 build on 2026-12-23: the file of M10 imported, then "10 минут" chosen.
describe('a file written by the real build of M11', () => {
  it('opens with its time control and everything older', () => {
    const text = fixture('backup-format-8.json');
    expect(JSON.parse(text)).toMatchObject({ app: 'chess-trainer', format: 8, appVersion: '0.11.0' });
    const parsed = parseBackup(text);
    if (!parsed.ok) throw new Error('not read');
    expect(parsed.data.settings).toMatchObject({ timeControl: 'ten', soundVolume: 'loud', vibrationOn: false });
    expect(Object.keys(parsed.data.own)).toHaveLength(1);
  });
});

// Exported by the M12 build on 2026-12-23: the file of M10 imported, then the pieces of "Ретро"
// and the board of "Турнирный" chosen. The build did not have the clocks of M11 yet.
describe('a file written by the real build of M12', () => {
  it('opens with its styles and everything older', () => {
    const text = fixture('backup-format-9.json');
    expect(JSON.parse(text)).toMatchObject({ app: 'chess-trainer', format: 9, appVersion: '0.11.0' });
    const parsed = parseBackup(text);
    if (!parsed.ok) throw new Error('not read');
    expect(parsed.data.settings).toMatchObject({
      pieces: 'retro',
      board: 'tournament',
      timeControl: 'none',
      soundVolume: 'loud',
      vibrationOn: false,
    });
    expect(Object.keys(parsed.data.own)).toHaveLength(1);
  });
});

// Exported by the M14 build on 2026-12-23: the file of M12 imported, then the snow and the bells
// switched off for the winter that began in 2026.
describe('a file written by the real build of M14', () => {
  it('opens with its winter switched off and everything older', () => {
    const text = fixture('backup-format-10.json');
    expect(JSON.parse(text)).toMatchObject({ app: 'chess-trainer', format: 10, appVersion: '0.11.0' });
    const parsed = parseBackup(text);
    if (!parsed.ok) throw new Error('not read');
    expect(parsed.data.settings).toMatchObject({ winterOff: 2026, bellsOn: false, pieces: 'retro', board: 'tournament' });
    expect(Object.keys(parsed.data.own)).toHaveLength(1);
  });
});

// Exported by the M15 build on 2026-12-23: the file of M14 imported, then a game on the 3D board,
// which was turned with a finger.
describe('a file written by the real build of M15', () => {
  it('opens with its 3D board as it was turned, and everything older', () => {
    const text = fixture('backup-format-11.json');
    expect(JSON.parse(text)).toMatchObject({ app: 'chess-trainer', format: 11, appVersion: '0.11.0' });
    const parsed = parseBackup(text);
    if (!parsed.ok) throw new Error('not read');
    expect(parsed.data.settings).toMatchObject({ board3d: true, winterOff: 2026, bellsOn: false, pieces: 'retro' });
    expect(parsed.data.settings.camera?.yaw).toBeCloseTo(-0.628, 3);
    expect(Object.keys(parsed.data.own)).toHaveLength(1);
  });
});

// Exported by the M13 build on 2026-12-26: the file of M15 imported, the knight g1 chosen for
// StormTrack and made of neon, then one game in which it took a knight. The usual board was used.
describe('a file written by the real build of M13', () => {
  it('opens with the numbers of StormTrack and everything older', () => {
    const text = fixture('backup-format-12.json');
    expect(JSON.parse(text)).toMatchObject({ app: 'chess-trainer', format: 12, appVersion: '0.12.0' });
    const parsed = parseBackup(text);
    if (!parsed.ok) throw new Error('not read');
    expect(parsed.data.storm).toEqual({ active: 'g1', pieces: { g1: { taken: { p: 0, n: 1, b: 0, r: 0, q: 0 }, best: 1, skin: 'neon' } } });
    expect(parsed.data.settings).toMatchObject({ winterOff: 2026, bellsOn: false, pieces: 'retro' });
    expect(Object.keys(parsed.data.own)).toHaveLength(1);
  });
});
