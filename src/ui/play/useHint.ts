import { useState } from 'preact/hooks';
import type { Chess, Square } from 'chess.js';
import { trapMove } from '../../core/bot-game';
import type { PromotionPiece } from '../../core/chess-helpers';
import type { CompiledTrap } from '../../core/trap-model';
import { answerSearch } from '../../engine/bot-analyse';
import type { BoardHint } from '../board/Board';

/** Enough for a sound move, and a moment on a phone. The search ends after 2.5 s in any case. */
const HINT_NODES = 100_000;

interface Found {
  fen: string;
  from: Square;
  to: Square;
  promotion: PromotionPiece | undefined;
}

export interface GameHint {
  /** 0: none in this position, 1: the piece, 2: the move. */
  level: 0 | 1 | 2;
  shape: BoardHint | undefined;
  promotion: PromotionPiece | undefined;
  searching: boolean;
  failed: boolean;
  next: () => void;
}

/**
 * A hint in a game against the bot: first the piece, then the move. Inside the lines of a trap it is
 * the move of the trap, otherwise the best move the engine finds. It is gone with the next move.
 */
export function useHint(chess: Chess, trap: CompiledTrap | undefined, onShown: () => void): GameHint {
  const [found, setFound] = useState<Found>();
  const [level, setLevel] = useState<1 | 2>(1);
  /** The position the engine was asked about, and the one it gave no answer for. */
  const [asked, setAsked] = useState<string>();
  const [failedAt, setFailedAt] = useState<string>();
  const fen = chess.fen();
  const here = found?.fen === fen ? found : undefined;

  const show = (hint: Found) => {
    setAsked(undefined);
    // The player moved on while the engine was looking.
    if (chess.fen() !== hint.fen) return;
    setFound(hint);
    setLevel(1);
    onShown();
  };
  const next = () => {
    if (here) return setLevel(2);
    setFailedAt(undefined);
    const step = trap && trapMove(trap, chess.history());
    if (step) return show({ fen, from: step.from, to: step.to, promotion: step.promotion });
    setAsked(fen);
    answerSearch(fen, { nodes: HINT_NODES }).then(
      ({ best }) =>
        show({
          fen,
          from: best.slice(0, 2) as Square,
          to: best.slice(2, 4) as Square,
          promotion: (best[4] as PromotionPiece | undefined) ?? undefined,
        }),
      () => {
        setAsked(undefined);
        setFailedAt(fen);
      },
    );
  };

  return {
    level: here ? level : 0,
    shape: !here
      ? undefined
      : level === 1
        ? { kind: 'piece', square: here.from }
        : { kind: 'move', from: here.from, to: here.to },
    promotion: here?.promotion,
    searching: asked === fen,
    failed: failedAt === fen,
    next,
  };
}
