import type { RefObject } from 'preact';
import { useEffect, useRef } from 'preact/hooks';
import { moveEffect } from '../../core/move-sound';
import { moveFeedback } from '../feedback';
import type { BoardProps } from './Board';

/**
 * Every move that appears on a board is heard, whoever made it. `then` is told about each new
 * position, and whether a move led to it that was heard. The result takes the player's own move,
 * from and to, when it is made on this board: the phone vibrates for it.
 */
export function useMoveSound(
  { fen, lastMove, silent }: Pick<BoardProps, 'fen' | 'lastMove' | 'silent'>,
  then: (moved: boolean) => void,
): RefObject<string> {
  const heard = useRef(fen);
  const own = useRef('');
  useEffect(() => {
    const effect = moveEffect(heard.current, fen, lastMove);
    heard.current = fen;
    if (effect && !silent) moveFeedback(effect, lastMove?.join('') === own.current);
    own.current = '';
    then(effect !== undefined && !silent);
  }, [fen]);
  return own;
}
