// The music of a battle and its switch. The switch is no progress: it stays on this device, apart from the data of the
// trainer. The general switch and the volume of the sounds hold for the music too.

import { useEffect, useRef, useState } from 'preact/hooks';
import { DATABASE_NAME } from '../../../build-info';
import { accompany } from '../../../platform/sound';
import { getStore } from '../../../storage/store';
import type { Music } from '../../music/chess2-music';
import type { Motif } from '../../music/score';
import type { SeaMood } from '../mood';

const KEY = `${DATABASE_NAME}#chess2-music`;

/** On, unless it was switched off. */
function wanted(): boolean {
  try {
    return localStorage.getItem(KEY) !== 'off';
  } catch {
    return true;
  }
}
function keepWanted(on: boolean): void {
  try {
    localStorage.setItem(KEY, on ? 'on' : 'off');
  } catch {
    // Then it is asked for again in the next battle.
  }
}

let music: Music | undefined;

/** Makes room for a sound that says something. */
export const duckMusic = (seconds: number): void => music?.duck(seconds);

/** `mood` is undefined when there is no battle to accompany. */
export function useMusic(mood: SeaMood | undefined, motif?: Motif) {
  const [on, setOn] = useState(wanted);
  const { soundOn } = getStore().data.settings;
  const latest = useRef({ mood, motif });
  latest.current = { mood, motif };
  const isPlaying = on && soundOn && mood !== undefined;

  useEffect(() => {
    if (!isPlaying) return;
    let isOver = false;
    let release = () => {};
    let own: Music | undefined;
    // Without the network and never loaded before: a battle without music is still a battle.
    void import('../../music/chess2-music').then(
      ({ openMusic }) => {
        if (isOver) return;
        release = accompany((audio, volume) => {
          if (own) return;
          music = own = openMusic(audio, volume);
          if (latest.current.mood) own.feel(latest.current.mood, latest.current.motif);
        });
      },
      () => undefined,
    );
    return () => {
      isOver = true;
      release();
      own?.stop();
      if (music === own) music = undefined;
    };
  }, [isPlaying]);

  useEffect(() => {
    if (mood) music?.feel(mood, motif);
  }, [mood, motif]);

  return {
    on,
    soundOn,
    toggle: () => {
      keepWanted(!on);
      setOn(!on);
    },
  };
}
