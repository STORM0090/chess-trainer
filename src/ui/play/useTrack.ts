// The StormTrack piece in a game against the bot.

import type { Chess, Square } from 'chess.js';
import { useMemo, useState } from 'preact/hooks';
import type { Color } from '../../core/chess-helpers';
import { kindAt, placeFor, stormPiece, totalOf, type Start } from '../../core/storm';
import { follow, type Capture } from '../../core/track';
import { useStore } from '../../storage/store';

export interface Track {
  start: Start;
  /** What it was at the start: a pawn that became a queen is still the pawn. */
  kind: ReturnType<typeof kindAt>;
  side: Color;
  /** All that it captured in finished games. */
  number: number;
  /** Where it stands; nothing when it was taken. */
  square: Square | undefined;
  /** What it captured in this game, and where. */
  captures: { kind: Capture; on: Square }[];
}

/** The piece that counts, followed through the game; nothing when none was chosen or the game does not count. */
export function useTrack(chess: Chess, side: Color, counts: boolean): Track | undefined {
  const { storm } = useStore().data;
  // The game belongs to the piece that was chosen when it began.
  const [start] = useState(counts ? storm.active : null);
  const fen = chess.fen();
  const path = useMemo(() => (start ? follow(chess.history({ verbose: true }), placeFor(start, side)) : undefined), [fen, start]);
  if (!start || !path) return undefined;
  return { start, kind: kindAt(start), side, number: totalOf(stormPiece(storm, start)), square: path.at, captures: path.captures };
}
