import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GIVE_UP_MS, SILENCE_MS, startEngine, type StartedEngine } from '../src/engine/start';
import { engineTroubles, noteTrouble } from '../src/engine/trouble';
import { UciEngine } from '../src/engine/uci-client';

const realTimeout = setTimeout;

type Behaviour = 'answers' | 'silent' | 'fails' | 'crashes';

/** Stands for the wrapper and the engine in it. */
class FakeWorker {
  static plan: Behaviour[] = [];
  static made: FakeWorker[] = [];
  onmessage: ((event: { data: unknown }) => void) | undefined;
  onerror: ((event: { message: string; preventDefault: () => void }) => void) | undefined;
  terminated = false;
  port: MessagePort | undefined;
  readonly behaviour = FakeWorker.plan[FakeWorker.made.length] ?? 'answers';

  constructor() {
    FakeWorker.made.push(this);
    queueMicrotask(() => {
      this.say({ engine: 'wrapper' });
      this.say({ engine: 'script' });
      if (this.behaviour === 'fails') this.say({ engine: 'failed', cause: 'TypeError: Failed to fetch' });
      if (this.behaviour === 'crashes') this.onerror?.({ message: 'the script is broken', preventDefault: () => undefined });
    });
  }

  say(data: unknown): void {
    if (!this.terminated) this.onmessage?.({ data });
  }

  answer(): void {
    this.say('id name Stockfish 19\nuciok');
  }

  postMessage(data: unknown): void {
    if (typeof data === 'object') this.port = (data as { progressPort: MessagePort }).progressPort;
    if (data === 'uci' && this.behaviour === 'answers') queueMicrotask(() => this.answer());
    if (data === 'isready') queueMicrotask(() => this.say('readyok'));
  }

  terminate(): void {
    this.terminated = true;
  }
}

const alive = () => FakeWorker.made.filter((worker) => !worker.terminated);
const settle = () => vi.advanceTimersByTimeAsync(0);

/** Starts the engine with these workers, one after another, and keeps what came of it. */
function start(...plan: Behaviour[]) {
  FakeWorker.plan = plan;
  const result: { started?: StartedEngine; error?: Error } = {};
  startEngine(() => new UciEngine('worker.js', 'engine.wasm')).then(
    (started) => (result.started = started),
    (error: Error) => (result.error = error),
  );
  return result;
}

beforeEach(() => {
  FakeWorker.made = [];
  const saved = new Map<string, string>();
  vi.stubGlobal('Worker', FakeWorker);
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => saved.get(key) ?? null,
    setItem: (key: string, value: string) => saved.set(key, value),
  });
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance', 'Date'] });
});

afterEach(() => {
  FakeWorker.made.forEach((worker) => worker.port?.close());
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('startEngine', () => {
  it('starts one engine when all is well, and leaves no timer behind', async () => {
    const result = start('answers');
    await settle();
    expect(result.started?.name).toBe('Stockfish 19');
    expect(result.started?.engine.stage).toBe('ready');
    await vi.advanceTimersByTimeAsync(120_000);
    expect(FakeWorker.made).toHaveLength(1);
    expect(alive()).toHaveLength(1);
    expect(engineTroubles()).toMatchObject({ errors: 0, silences: 0, failedStarts: 0, last: [] });
  });

  it.each(['fails', 'crashes'] as const)('starts again at once after an error (%s)', async (behaviour) => {
    const result = start(behaviour, 'answers');
    await settle();
    expect(result.started).toBeDefined();
    expect(FakeWorker.made.map((worker) => worker.terminated)).toEqual([true, false]);
    const { errors, silences, failedStarts, last } = engineTroubles();
    expect({ errors, silences, failedStarts }).toEqual({ errors: 1, silences: 0, failedStarts: 0 });
    expect(last[0]).toMatchObject({
      kind: 'error',
      stage: 'script',
      cause: behaviour === 'fails' ? 'TypeError: Failed to fetch' : 'the script is broken',
    });
  });

  it('gives up at once after the second error, with the cause', async () => {
    const result = start('fails', 'fails');
    await settle();
    expect(result.error?.message).toBe('TypeError: Failed to fetch');
    expect(FakeWorker.made).toHaveLength(2);
    expect(alive()).toHaveLength(0);
    expect(engineTroubles()).toMatchObject({ errors: 2, failedStarts: 1 });
  });

  it('starts a second engine after ten silent seconds, and the second may answer first', async () => {
    const result = start('silent', 'answers');
    await vi.advanceTimersByTimeAsync(SILENCE_MS - 1);
    expect(FakeWorker.made).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(result.started).toBeDefined();
    expect(FakeWorker.made.map((worker) => worker.terminated)).toEqual([true, false]);
    expect(engineTroubles()).toMatchObject({ errors: 0, silences: 1, failedStarts: 0 });
    expect(engineTroubles().last[0]).toMatchObject({ kind: 'silence', stage: 'script' });
  });

  it('keeps the first engine when it answers after all', async () => {
    const result = start('silent', 'silent');
    await vi.advanceTimersByTimeAsync(SILENCE_MS + 3000);
    expect(alive()).toHaveLength(2);
    FakeWorker.made[0]?.answer();
    await settle();
    expect(result.started).toBeDefined();
    expect(FakeWorker.made.map((worker) => worker.terminated)).toEqual([false, true]);
  });

  it('gives up after thirty silent seconds and ends both engines', async () => {
    const result = start('silent', 'silent');
    await vi.advanceTimersByTimeAsync(SILENCE_MS + GIVE_UP_MS - 1);
    expect(result.error).toBeUndefined();
    await vi.advanceTimersByTimeAsync(1);
    expect(result.error?.message).toBe('The engine did not answer');
    expect(FakeWorker.made).toHaveLength(2);
    expect(alive()).toHaveLength(0);
    expect(engineTroubles().failedStarts).toBe(1);
  });

  it('a new start after an error that is silent gets a second engine too', async () => {
    const result = start('fails', 'silent', 'answers');
    await vi.advanceTimersByTimeAsync(SILENCE_MS);
    expect(result.started).toBeDefined();
    expect(alive()).toEqual([FakeWorker.made[2]]);
    expect(engineTroubles()).toMatchObject({ errors: 1, silences: 1 });
  });

  it('the first engine failing late does not start a third one', async () => {
    const result = start('silent', 'silent');
    await vi.advanceTimersByTimeAsync(SILENCE_MS);
    FakeWorker.made[0]?.say({ engine: 'failed', cause: 'late' });
    await settle();
    expect(FakeWorker.made).toHaveLength(2);
    FakeWorker.made[1]?.answer();
    await settle();
    expect(result.started).toBeDefined();
  });

  it('a slow download is not silence', async () => {
    const result = start('silent');
    for (let loaded = 1; loaded <= 6; loaded++) {
      await vi.advanceTimersByTimeAsync(SILENCE_MS - 1000);
      FakeWorker.made[0]?.port?.postMessage({ loaded, total: 6 });
      // A real port: its message arrives in a task of its own.
      await new Promise((resolve) => realTimeout(resolve, 5));
    }
    expect(FakeWorker.made).toHaveLength(1);
    FakeWorker.made[0]?.answer();
    await settle();
    expect(result.started).toBeDefined();
    expect(engineTroubles().silences).toBe(0);
  });
});

describe('the engine after its start', () => {
  it('a search ends with the cause as soon as the worker reports it', async () => {
    const result = start('answers');
    await settle();
    const search = result.started!.engine.lines('8/8/8/8/8/8/8/K1k5 w - - 0 1', { nodes: 1 }, 1);
    FakeWorker.made[0]?.say({ engine: 'failed', cause: 'RuntimeError: unreachable' });
    FakeWorker.made[0]?.say({ engine: 'failed', cause: 'a consequence' });
    await expect(search).rejects.toThrow('RuntimeError: unreachable');
  });
});

describe('the trouble log', () => {
  it('counts everything and keeps the last three causes', () => {
    ['a', 'b', 'c', 'd'].forEach((cause) => noteTrouble('search', 'ready', cause));
    expect(engineTroubles().searches).toBe(4);
    expect(engineTroubles().last.map(({ cause }) => cause)).toEqual(['d', 'c', 'b']);
  });

  it('works without localStorage', () => {
    vi.stubGlobal('localStorage', undefined);
    const before = engineTroubles().errors;
    noteTrouble('error', 'created', 'x');
    expect(engineTroubles().errors).toBe(before + 1);
  });
});
