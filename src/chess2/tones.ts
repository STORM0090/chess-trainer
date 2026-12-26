// What the sounds of Chess 2 are put together from, see core/sound-synthesis.ts.

import { noise, swell, type Strike } from '../core/sound-synthesis.ts';

/** A soft tone that may slide from one pitch to another and dies away. */
export function tone(at: number, pitch: number, level: number, decay: number, { to = pitch, rise = 0.008, seconds = decay * 6, overtone = 0 } = {}): Strike {
  return (out, rate) => {
    const start = Math.round(at * rate);
    const end = Math.min(out.length, start + Math.round(seconds * rate));
    let phase = 0;
    for (let i = start; i < end; i++) {
      const time = (i - start) / rate;
      phase += (2 * Math.PI * (to + (pitch - to) * Math.exp(-time / (decay * 0.7)))) / rate;
      out[i] = (out[i] ?? 0) + level * swell(time, rise) * Math.exp(-time / decay) * (Math.sin(phase) + overtone * Math.sin(2 * phase));
    }
  };
}

/** Water that is thrown up and falls back: dull noise that swells and dies away. */
export function wash(at: number, seconds: number, level: number, dull: number, seed: number): Strike {
  return (out, rate) => {
    const random = noise(seed);
    const start = Math.round(at * rate);
    const end = Math.min(out.length, start + Math.round(seconds * rate));
    let [first, second, slow] = [0, 0, 0];
    const share = Math.min(1, (2 * Math.PI * dull) / rate);
    for (let i = start; i < end; i++) {
      const part = (i - start) / (end - start);
      first += share * (random() - first);
      second += share * (first - second);
      // Without its slowest part the noise does not push on the speaker.
      slow += 0.004 * (second - slow);
      out[i] = (out[i] ?? 0) + level * 6 * (second - slow) * Math.sin(Math.PI * Math.min(1, part * 6) * 0.5) * (1 - part) ** 2;
    }
  };
}
