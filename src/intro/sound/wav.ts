// A recording as the bytes of a WAV file: 16 bits, two sides.

import type { Track } from './track.ts';

export function wavOf({ left, right, rate }: Track): Uint8Array<ArrayBuffer> {
  const many = left.length;
  const bytes = new Uint8Array(44 + many * 4);
  const view = new DataView(bytes.buffer);
  const text = (at: number, word: string): void => [...word].forEach((letter, i) => view.setUint8(at + i, letter.charCodeAt(0)));
  text(0, 'RIFF');
  view.setUint32(4, 36 + many * 4, true);
  text(8, 'WAVEfmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 2, true);
  view.setUint32(24, rate, true);
  view.setUint32(28, rate * 4, true);
  view.setUint16(32, 4, true);
  view.setUint16(34, 16, true);
  text(36, 'data');
  view.setUint32(40, many * 4, true);
  for (let i = 0; i < many; i++) {
    view.setInt16(44 + i * 4, Math.round(Math.max(-1, Math.min(1, left[i] as number)) * 32767), true);
    view.setInt16(46 + i * 4, Math.round(Math.max(-1, Math.min(1, right[i] as number)) * 32767), true);
  }
  return bytes;
}
