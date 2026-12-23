// Builds content/openings/book.json from the opening list of Lichess (CC0): every position of
// every named line, as 32-bit keys without the names.
//
//   npm run build:openings
//
// The five files are not in the repository. Download them once into the git-ignored cache folder:
//   for x in a b c d e; do curl -L -o .cache/openings/$x.tsv \
//     https://raw.githubusercontent.com/lichess-org/chess-openings/<commit below>/$x.tsv; done
//
// The same files always give the same book.

import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Chess } from 'chess.js';
import { positionKey, type OpeningBook } from '../shared/position-key.ts';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const COMMIT = '48a8c0e733facfdc9a3723fe882e51ec28014074';
/** SHA-256 of a.tsv to e.tsv together, as they are at that commit. */
const SHA256 = '80a43d4f6fc50d30a3fa6398eac8f7d172420df1fd2ea92fbc94f19a96ccb22c';

const files = ['a', 'b', 'c', 'd', 'e'].map((name) => readFileSync(join(ROOT, '.cache', 'openings', `${name}.tsv`)));
const sha = createHash('sha256').update(Buffer.concat(files)).digest('hex');
if (sha !== SHA256) throw new Error(`The files are not those of commit ${COMMIT}: SHA-256 ${sha}`);

const positions = new Map<number, string>();
let lines = 0;
for (const file of files) {
  for (const row of file.toString('utf8').split('\n').slice(1)) {
    const pgn = row.split('\t')[2]?.trim();
    if (!pgn) continue;
    lines++;
    const chess = new Chess();
    for (const san of pgn.replace(/\d+\./g, ' ').trim().split(/\s+/)) {
      chess.move(san);
      const position = chess.fen().split(' ', 4).join(' ');
      const key = positionKey(position);
      const known = positions.get(key);
      if (known !== undefined && known !== position) throw new Error(`Two positions share the key ${key}`);
      positions.set(key, position);
    }
  }
}

const sorted = [...positions.keys()].sort((a, b) => a - b);
const bytes = Buffer.alloc(sorted.length * 4);
sorted.forEach((key, index) => bytes.writeUInt32LE(key, index * 4));
const book: OpeningBook = {
  source: `https://github.com/lichess-org/chess-openings at ${COMMIT.slice(0, 7)}, CC0 1.0`,
  positions: sorted.length,
  keys: bytes.toString('base64'),
};
mkdirSync(join(ROOT, 'content', 'openings'), { recursive: true });
writeFileSync(join(ROOT, 'content', 'openings', 'book.json'), `${JSON.stringify(book, undefined, 2)}\n`);
console.log(`openings: ${lines} lines, ${sorted.length} positions, ${Math.round(book.keys.length / 1024)} KiB`);
