// Winter on a board: whether it snows now, and the code for it, which is loaded only then.

import type { RefObject } from 'preact';
import { useEffect, useRef } from 'preact/hooks';
import type { Snow } from '../../core/snow';
import { snowsAt } from '../../core/winter';
import { appNow, useStore } from '../../storage/store';
import { loadPart } from '../load-part';
import type { Cover } from '../winter/cover';

export function useSnows(): boolean {
  return snowsAt(appNow(), useStore().data.settings.winterOff);
}

/** Puts the winter on this board while it snows, and takes it off again. */
export function useCover(board: RefObject<HTMLElement | null>, snow: Snow | undefined): RefObject<Cover | null> {
  const snows = useSnows();
  const cover = useRef<Cover>(null);
  const latest = useRef(snow);
  latest.current = snow;
  useEffect(() => {
    if (!snows) return;
    let alive = true;
    loadPart(() => import('../winter/cover')).then(
      ({ coverBoard }) => {
        if (!alive || !board.current) return;
        cover.current = coverBoard(board.current);
        cover.current.show(latest.current, false);
      },
      // Not installed yet and no network: a board without snow is a whole board.
      () => undefined,
    );
    return () => {
      alive = false;
      cover.current?.free();
      cover.current = null;
    };
  }, [snows]);
  return cover;
}
