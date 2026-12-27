// The worker that computes the sound of the intro, so that the page stays alive meanwhile.

import { scoreOf } from '../score.ts';
import { trackOf, type MotifName, type Track } from './track.ts';

export interface SoundOrder {
  found: boolean;
  motif: MotifName;
}

self.onmessage = ({ data }: MessageEvent<SoundOrder>) => {
  const track: Track = trackOf(scoreOf(data.found), data.motif);
  self.postMessage(track, { transfer: [track.left.buffer, track.right.buffer] });
};
