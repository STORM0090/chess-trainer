import { afterEach, describe, expect, it, vi } from 'vitest';
import { doorFound, doorPhoto, forgetDoor, keepDoor, keepDoorPhoto } from '../src/storage/door';

const storage = (): Storage => {
  const all = new Map<string, string>();
  return {
    getItem: (key: string) => all.get(key) ?? null,
    setItem: (key: string, value: string) => void all.set(key, value),
    removeItem: (key: string) => void all.delete(key),
    clear: () => all.clear(),
    key: (i: number) => [...all.keys()][i] ?? null,
    get length() {
      return all.size;
    },
  };
};

afterEach(() => vi.unstubAllGlobals());

describe('the way to the hidden mode', () => {
  it('is found once, and stays', () => {
    vi.stubGlobal('localStorage', storage());
    expect(doorFound()).toBe(false);
    keepDoor();
    keepDoor();
    expect(doorFound()).toBe(true);
    expect(doorPhoto()).toBeUndefined();
    keepDoorPhoto('data:image/jpeg;base64,AA');
    expect(doorPhoto()).toBe('data:image/jpeg;base64,AA');
  });

  it('can be forgotten for trying it out, with its picture', () => {
    vi.stubGlobal('localStorage', storage());
    keepDoor();
    keepDoorPhoto('data:,');
    forgetDoor();
    expect(doorFound()).toBe(false);
    expect(doorPhoto()).toBeUndefined();
    expect(localStorage.length).toBe(0);
  });

  it('a browser that keeps nothing stops nobody', () => {
    const refuse = (): never => {
      throw new Error('denied');
    };
    vi.stubGlobal('localStorage', { getItem: refuse, setItem: refuse, removeItem: refuse });
    expect(doorFound()).toBe(false);
    expect(() => {
      keepDoor();
      keepDoorPhoto('data:,');
      forgetDoor();
    }).not.toThrow();
  });
});
