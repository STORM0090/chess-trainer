// The other end of the worker: a question and its answer.

import type { Order } from './play';
import type { SeaAnswer, SeaQuestion } from './chess2-sea-bot';

/** A phone that needs longer than this for a turn has lost the worker. */
const PATIENCE_MS = 20_000;

export class SeaBot {
  private worker: Worker | undefined;
  private asked = 0;

  /** The orders of the bot's turn. Fails when the worker does not start or does not answer. */
  ask(question: Omit<SeaQuestion, 'id'>): Promise<Order[]> {
    const id = ++this.asked;
    const worker = (this.worker ??= new Worker(new URL('./chess2-sea-bot.ts', import.meta.url), {
      type: 'module',
      name: 'chess2-sea-bot',
    }));
    return new Promise((resolve, reject) => {
      const done = () => {
        clearTimeout(timer);
        worker.removeEventListener('message', onMessage);
        worker.removeEventListener('error', onError);
      };
      const onMessage = ({ data }: MessageEvent<SeaAnswer>) => {
        if (data.id !== id) return;
        done();
        resolve(data.orders);
      };
      const onError = () => {
        done();
        // The next question gets a new worker.
        this.stop();
        reject(new Error('The bot did not answer'));
      };
      const timer = setTimeout(onError, PATIENCE_MS);
      worker.addEventListener('message', onMessage);
      worker.addEventListener('error', onError);
      worker.postMessage({ ...question, id } satisfies SeaQuestion);
    });
  }

  stop(): void {
    this.worker?.terminate();
    this.worker = undefined;
  }
}
