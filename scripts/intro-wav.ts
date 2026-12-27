// The sound of the launch intro as WAV files, to be listened to. The same code makes it in the app (src/intro/sound/).
//
//   npm run intro:wav -- [--to .cache/intro/wav]
//
// It writes the long and the short version with both motifs, and both endings alone: from the dark before the
// lightning to the last ring of the chord.

import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { scoreOf } from '../src/intro/score.ts';
import { MOTIFS, trackOf, type MotifName, type Track } from '../src/intro/sound/track.ts';
import { wavOf } from '../src/intro/sound/wav.ts';

const at = process.argv.indexOf('--to');
const folder = at >= 0 ? (process.argv[at + 1] ?? '') : join('.cache', 'intro', 'wav');
if (!folder) throw new Error('--to needs a folder');
mkdirSync(folder, { recursive: true });

const write = (name: string, track: Track): void => {
  const file = join(folder, `${name}.wav`);
  writeFileSync(file, wavOf(track));
  console.log(`${file}: ${(track.left.length / track.rate).toFixed(1)} s`);
};
const from = ({ left, right, rate }: Track, moment: number): Track => ({ left: left.slice(Math.round(moment * rate)), right: right.slice(Math.round(moment * rate)), rate });

for (const motif of Object.keys(MOTIFS) as MotifName[]) {
  for (const found of [true, false]) {
    const score = scoreOf(found);
    const track = trackOf(score, motif);
    write(`intro-${found ? 'long' : 'short'}-${motif}`, track);
    if (found) write(`ending-${motif}`, from(track, score.dark));
  }
}
