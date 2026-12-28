import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { armsAt } from '../src/chess2/sea/beast.ts';
import { FRIGATE, KRAKEN, PAWN, QUEEN, ROOK } from '../src/chess2/sea/kinds.ts';
import { cellNamed } from '../src/chess2/sea/map.ts';
import type { Happening } from '../src/chess2/sea/state.ts';
import { heard } from '../src/chess2/sea/ui/sounds.ts';
import { scene } from './chess2-sea-scene.ts';

const { played, settings } = vi.hoisted(() => ({ played: [] as string[], settings: { soundOn: true, vibrationOn: false } }));
vi.mock('../src/platform/sound', () => ({ playSound: (sound: string | { name: string }) => played.push(typeof sound === 'string' ? sound : sound.name), stopBadgeSound: () => undefined, accompany: () => () => undefined }));
vi.mock('../src/storage/store', () => ({ getStore: () => ({ data: { settings } }) }));

const deed = (what: Happening['what'], more: Partial<Happening> = {}): Happening => ({ what, at: cellNamed('e5'), ...more });

describe('what is heard of an order', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    played.length = 0;
    settings.soundOn = true;
  });
  afterEach(() => void vi.useRealTimers());

  it('whoever is taken is knocked and flies down with a whistle', () => {
    heard([deed('go', { kind: ROOK, owner: 0 }), deed('hit', { kind: PAWN, owner: 1 })], scene([]), true);
    expect(played).toEqual(['capture']);
    vi.advanceTimersByTime(100);
    expect(played).toEqual(['capture', 'sea-fallen']);
  });

  it('a pawn that has become a queen gets a trumpet', () => {
    heard([deed('go', { kind: PAWN, owner: 0 }), deed('promote', { kind: QUEEN, owner: 0 })], scene([]), true);
    vi.runAllTimers();
    expect(played).toEqual(['sea-trumpet']);
  });

  it('teeth chatter when the kraken has come up beside somebody, and only then', () => {
    const state = scene([`0:${FRIGATE} b9`, `0:${PAWN} e4`]);
    for (const [head, expected] of [['b10', ['sea-kraken', 'sea-teeth']], ['b20', ['sea-kraken']]] as const) {
      played.length = 0;
      const at = cellNamed(head);
      state.beast = { at, hits: 0, rest: 0, marks: armsAt(state.map, at), id: 0 };
      heard([deed('surface', { kind: KRAKEN, owner: 1, at })], state, false);
      expect(played).toEqual(['sea-kraken']);
      vi.runAllTimers();
      expect(played).toEqual(expected);
    }
  });

  it('nothing at all when the sounds are off', () => {
    settings.soundOn = false;
    heard([deed('go', { kind: PAWN, owner: 0 }), deed('hit', { owner: 1 }), deed('promote')], scene([]), true);
    vi.runAllTimers();
    expect(played).toEqual([]);
  });
});
