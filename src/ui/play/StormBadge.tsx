import { useEffect, useRef, useState } from 'preact/hooks';
import type { Square } from 'chess.js';
import { fmt, t } from '../../i18n';
import { stormName } from '../storm-name';
import { ROLES } from '../board/roles';
import type { Track } from './useTrack';

/** The number of the piece that counts, flat and large enough to be read at a glance. */
export function StormBadge({ track }: { track: Track }) {
  const { start, side, kind, number } = track;
  return (
    <p class="storm-badge" role="img" aria-label={fmt(t.storm.badge, { piece: stormName(start, side), total: number })}>
      <span class="storm-bolt" />
      <span class={`storm-piece ${side} ${ROLES[kind]}`} />
      <b>{number}</b>
    </p>
  );
}

interface PlusProps {
  track: Track;
  /** How many moves were made. */
  ply: number;
  /** Where a square is seen, in parts of the board. */
  placeOf: (square: Square) => [number, number];
}

/** "+1" rises from the square on which the piece has just captured something. */
export function StormPlus({ track: { captures }, ply, placeOf }: PlusProps) {
  const before = useRef({ ply, count: captures.length });
  const [shown, setShown] = useState<{ x: number; y: number; key: number }>();
  useEffect(() => {
    const was = before.current;
    before.current = { ply, count: captures.length };
    const last = captures.at(-1);
    // A step back makes it fewer, and brings nothing.
    if (ply < was.ply) setShown(undefined);
    if (!last || ply <= was.ply || captures.length <= was.count) return;
    const [x, y] = placeOf(last.on);
    setShown({ x, y, key: ply });
  }, [ply, captures.length]);
  if (!shown) return null;
  return (
    <span
      key={shown.key}
      class="storm-plus"
      style={{ left: `${shown.x * 100}%`, top: `${shown.y * 100}%` }}
      aria-hidden="true"
      onAnimationEnd={() => setShown(undefined)}
    >
      +1
    </span>
  );
}
