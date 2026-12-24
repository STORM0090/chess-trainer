import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { later } from '../src/ui/winter/jobs';

describe('drawing that can wait', () => {
  let clock = 0;
  const done: string[] = [];
  /** A job that takes so many milliseconds. */
  const job = (name: string, takes: number) => () => {
    clock += takes;
    done.push(name);
  };

  beforeEach(() => {
    clock = 0;
    done.length = 0;
    vi.useFakeTimers({ toFake: ['setTimeout'] });
    vi.spyOn(performance, 'now').mockImplementation(() => clock);
  });
  afterEach(() => {
    vi.runAllTimers();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('is done in order and in short stretches, never at once', () => {
    for (const name of 'abcdef') later(job(name, 3));
    expect(done).toEqual([]);
    vi.runOnlyPendingTimers();
    expect(done.join('')).toBe('ab');
    vi.runOnlyPendingTimers();
    expect(done.join('')).toBe('abcd');
    later(job('g', 3));
    vi.runAllTimers();
    expect(done.join('')).toBe('abcdefg');
    // And again after a rest.
    later(job('h', 3));
    vi.runAllTimers();
    expect(done.join('')).toBe('abcdefgh');
  });

  it('goes on after a job that failed', () => {
    const complain = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    later(job('a', 1));
    later(() => {
      throw new Error('no canvas');
    });
    later(job('b', 1));
    vi.runAllTimers();
    expect(done.join('')).toBe('ab');
    expect(complain).toHaveBeenCalledOnce();
  });

  it('a job may ask for another one', () => {
    later(() => {
      job('a', 1)();
      later(job('c', 1));
    });
    later(job('b', 1));
    vi.runAllTimers();
    expect(done.join('')).toBe('abc');
  });
});
