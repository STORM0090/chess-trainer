// The other end of the worker: a question and its answer.

import type { BotAnswer, BotQuestion } from './chess2-bot';
import type { Order } from './rules';

/** The bot thinks for a second at most; a phone that needs longer than this has lost the worker. */
const PATIENCE_MS = 10_000;

export class Bot {
  private worker: Worker | undefined;
  private asked = 0;

  /** The order of the bot. Fails when the worker does not start or does not answer. */
  ask(question: Omit<BotQuestion, 'id'>): Promise<Order> {
    const id = ++this.asked;
    const worker = (this.worker ??= new Worker(new URL('./chess2-bot.ts', import.meta.url), {
      type: 'module',
      name: 'chess2-bot',
    }));
    return new Promise((resolve, reject) => {
      const done = () => {
        clearTimeout(timer);
        worker.removeEventListener('message', onMessage);
        worker.removeEventListener('error', onError);
      };
      const onMessage = ({ data }: MessageEvent<BotAnswer>) => {
        if (data.id !== id) return;
        done();
        resolve(data.order);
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
      worker.postMessage({ ...question, id } satisfies BotQuestion);
    });
  }

  stop(): void {
    this.worker?.terminate();
    this.worker = undefined;
  }
}
