// «Тихая бухта»: two shores and a narrow strait. The sea is what is new here, and a young kraken in it.

import { CLASSIC } from '../army.ts';
import { PETREL } from '../kinds.ts';
import { levelFrom } from './level.ts';

export const level1 = levelFrom({
  number: 1,
  edition: 1,
  rows: [
    '~~~~~~@~~~~~',
    '~~d.......~~',
    '~~...:::..~~',
    '~~rnb:kbnr~~',
    '~~pppppppp~~',
    '~~..^^....~~',
    '~~......^^~~',
    '~~~~=~~..~~~',
    '~~^^......~~',
    '~~....^^..~~',
    '~~PPPPPPPP~~',
    '~~RNBQKBNR~~',
    '~~...:::..~~',
    '~~.......DF~',
    '~~~~~~~~~~~~',
  ],
  dawn: 25,
  last: 40,
  lives: 1,
  foe: CLASSIC,
  bot: { slips: 0.8, care: 0.5 },
  easier: { slips: 1, care: 0, whims: 0.35 },
  reward: PETREL,
  // Nobody but the player strikes the kraken here, and one blow is enough.
  medal: ({ beast }) => beast === undefined,
});
