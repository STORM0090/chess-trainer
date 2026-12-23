import { parseBestMove, parseIdName, parseInfo, type UciInfo } from './uci';

export interface SearchLimit {
  depth?: number;
  nodes?: number;
  /** Milliseconds. */
  movetime?: number;
  /** Only these moves (UCI) are looked at. */
  searchmoves?: string[];
}

export interface SearchResult {
  bestMove: string | undefined;
  /** The last "info" line that carried a score. */
  info: UciInfo | undefined;
}

/** The list of moves goes last: the engine reads everything after it as moves. */
function limitText({ searchmoves, ...limits }: SearchLimit): string {
  const parts = Object.entries(limits)
    .filter(([, value]) => value !== undefined)
    .map(([key, value]) => `${key} ${value}`);
  if (searchmoves) parts.push(`searchmoves ${searchmoves.join(' ')}`);
  return parts.join(' ');
}

/** How far a start has come. When the engine goes silent, this is the only trace of the cause. */
export type EngineStage =
  /** The worker was made, and nothing was heard from it. */
  | 'created'
  /** Our wrapper runs. */
  | 'wrapper'
  /** The script of the engine is loaded. */
  | 'script'
  | 'download'
  /** The .wasm file has arrived in full; it still has to be compiled and started. */
  | 'downloaded'
  /** The engine has printed something. */
  | 'talking'
  | 'ready';

/** What engine-worker.js sends besides the lines of the engine. */
type WrapperMessage = { engine: 'wrapper' | 'script' } | { engine: 'failed'; cause: string };

type LineHandler = (line: string) => void;

/**
 * Promise-based wrapper around a UCI engine running in a Web Worker.
 * One search at a time; callers await `go` before starting another.
 */
export class UciEngine {
  private readonly worker: Worker;
  private readonly lineHandlers = new Set<LineHandler>();
  private readonly failureHandlers = new Set<(error: Error) => void>();
  private readonly progress: MessagePort;
  private failure: Error | undefined;
  stage: EngineStage = 'created';
  /** Called for everything that shows the worker is alive, bytes of the download included. */
  onSignOfLife: (() => void) | undefined;

  constructor(scriptUrl: string, name: string) {
    this.worker = new Worker(scriptUrl, { name });
    this.worker.onmessage = (event: MessageEvent<unknown>) => {
      this.onSignOfLife?.();
      if (typeof event.data !== 'string') {
        const message = event.data as WrapperMessage;
        if (message.engine === 'failed') this.fail(new Error(message.cause));
        else this.stage = message.engine;
        return;
      }
      if (this.stage !== 'ready') this.stage = 'talking';
      for (const line of event.data.split('\n')) {
        if (line.length > 0) this.lineHandlers.forEach((handler) => handler(line));
      }
    };
    this.worker.onerror = (event) => {
      event.preventDefault();
      this.fail(new Error(event.message || 'The engine worker failed to load'));
    };
    // The engine reports the download of its .wasm file through a port, if it is given one.
    const { port1, port2 } = new MessageChannel();
    this.progress = port1;
    port1.onmessage = ({ data }: MessageEvent<{ loaded: number; total: number }>) => {
      this.onSignOfLife?.();
      if (this.stage === 'talking' || this.stage === 'ready') return;
      this.stage = data.loaded < data.total ? 'download' : 'downloaded';
    };
    this.worker.postMessage({ progressPort: port2 }, [port2]);
  }

  /** Starts the engine and returns its name ("Stockfish 19 ..."). How long to wait is up to startEngine. */
  async init(): Promise<string> {
    let name = 'unknown';
    const collectName: LineHandler = (line) => {
      name = parseIdName(line) ?? name;
    };
    this.lineHandlers.add(collectName);
    try {
      this.send('uci');
      await this.waitFor((line) => line === 'uciok');
      this.send('isready');
      await this.waitFor((line) => line === 'readyok');
      this.stage = 'ready';
    } finally {
      this.lineHandlers.delete(collectName);
    }
    return name;
  }

  /** Searches the position given as a FEN, or the starting position when `fen` is undefined. */
  async go(fen: string | undefined, limit: SearchLimit, timeoutMs = 60_000): Promise<SearchResult> {
    let info: UciInfo | undefined;
    const collectInfo: LineHandler = (line) => {
      const parsed = parseInfo(line);
      if (parsed?.score) info = parsed;
    };
    this.lineHandlers.add(collectInfo);
    try {
      this.send('ucinewgame');
      this.send(fen ? `position fen ${fen}` : 'position startpos');
      this.send(`go ${limitText(limit)}`);
      const line = await this.waitFor((candidate) => candidate.startsWith('bestmove'), timeoutMs);
      return { bestMove: parseBestMove(line)?.bestMove, info };
    } finally {
      this.lineHandlers.delete(collectInfo);
    }
  }

  /**
   * Searches with `multipv` lines and returns everything the engine printed, for a parser
   * that needs all the lines (the bot). The hash is cleared first, so the answer depends
   * only on the position and the limits.
   */
  async lines(fen: string, limit: SearchLimit, multipv: number, timeoutMs = 60_000): Promise<string[]> {
    const lines: string[] = [];
    const collect: LineHandler = (line) => {
      lines.push(line);
    };
    this.lineHandlers.add(collect);
    try {
      this.send(`setoption name MultiPV value ${multipv}`);
      this.send('ucinewgame');
      this.send(`position fen ${fen}`);
      this.send(`go ${limitText(limit)}`);
      await this.waitFor((candidate) => candidate.startsWith('bestmove'), timeoutMs);
      return lines;
    } finally {
      this.lineHandlers.delete(collect);
    }
  }

  terminate(): void {
    this.worker.terminate();
    this.progress.close();
    this.onSignOfLife = undefined;
    this.fail(new Error('The engine was stopped'));
    this.lineHandlers.clear();
    this.failureHandlers.clear();
  }

  private send(command: string): void {
    this.worker.postMessage(command);
  }

  private fail(error: Error): void {
    // The first cause counts: what follows it is only a consequence.
    if (this.failure) return;
    this.failure = error;
    this.failureHandlers.forEach((handler) => handler(error));
  }

  private waitFor(matches: (line: string) => boolean, timeoutMs?: number): Promise<string> {
    if (this.failure) return Promise.reject(this.failure);
    return new Promise((resolve, reject) => {
      const cleanup = () => {
        clearTimeout(timer);
        this.lineHandlers.delete(onLine);
        this.failureHandlers.delete(onFailure);
      };
      const onLine: LineHandler = (line) => {
        if (!matches(line)) return;
        cleanup();
        resolve(line);
      };
      const onFailure = (error: Error) => {
        cleanup();
        reject(error);
      };
      const timer =
        timeoutMs === undefined
          ? undefined
          : setTimeout(() => {
              cleanup();
              reject(new Error(`The engine did not answer within ${timeoutMs} ms`));
            }, timeoutMs);
      this.lineHandlers.add(onLine);
      this.failureHandlers.add(onFailure);
    });
  }
}
