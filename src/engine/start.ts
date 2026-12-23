// Starts the engine and does not leave the player waiting when a start goes wrong:
//   - an error: one new start at once;
//   - silence (no answer, no error, no byte of the download): a second engine next to the first; the
//     first one to answer stays, the other one is ended.
// Each rule is used once per start, so a device that cannot run the engine is told so soon.

import { engineWasmUrl, engineWorkerUrl } from './engine-files';
import { engineConsole, noteFailedStart, noteTrouble } from './trouble';
import { UciEngine } from './uci-client';

/** Silence after which a second engine is started. */
export const SILENCE_MS = 10_000;
/** Silence after that, until the start is given up: 30 seconds in all, as before. */
export const GIVE_UP_MS = 20_000;

export interface StartedEngine {
  engine: UciEngine;
  /** "Stockfish 19 ..." */
  name: string;
}

const createEngine = () => new UciEngine(engineWorkerUrl, engineWasmUrl());

export function startEngine(create: () => UciEngine = createEngine): Promise<StartedEngine> {
  return new Promise((resolve, reject) => {
    const begun = performance.now();
    const running = new Set<UciEngine>();
    let launches = 0;
    let restarted = false;
    let doubled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const stopAll = () => {
      clearTimeout(timer);
      const engines = [...running];
      running.clear();
      engines.forEach((engine) => engine.terminate());
    };
    const giveUp = (error: unknown) => {
      stopAll();
      noteFailedStart();
      reject(error);
    };
    const signOfLife = () => {
      clearTimeout(timer);
      timer = setTimeout(onSilence, doubled ? GIVE_UP_MS : SILENCE_MS);
    };
    const onSilence = () => {
      running.forEach((engine) => noteTrouble('silence', engine.stage));
      if (doubled) return giveUp(new Error('The engine did not answer'));
      doubled = true;
      launch();
    };
    const launch = () => {
      const number = ++launches;
      let engine: UciEngine;
      try {
        engine = create();
      } catch (error) {
        return giveUp(error);
      }
      running.add(engine);
      engine.onSignOfLife = signOfLife;
      signOfLife();
      engine.init().then(
        (name) => {
          if (!running.delete(engine)) return;
          engine.onSignOfLife = undefined;
          stopAll();
          if (launches > 1) engineConsole(`start ${number} of ${launches} answered after ${Math.round(performance.now() - begun)} ms`);
          resolve({ engine, name });
        },
        (error: unknown) => {
          if (!running.delete(engine)) return;
          noteTrouble('error', engine.stage, error instanceof Error ? error.message : String(error));
          engine.terminate();
          // When a newer engine is on its way, it is the new start already.
          if (number === launches && !restarted) {
            restarted = true;
            launch();
          } else if (running.size === 0) {
            giveUp(error);
          }
        },
      );
    };
    launch();
  });
}
