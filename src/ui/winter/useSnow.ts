import type { Chess } from 'chess.js';
import { useMemo } from 'preact/hooks';
import { snowOf, type Snow } from '../../core/snow';
import { useSnows } from '../board/winter';

/** The snow of a game at this moment; `undefined` when it is not winter. */
export function useSnow(chess: Chess): Snow | undefined {
  const snows = useSnows();
  return useMemo(() => (snows ? snowOf(chess.history({ verbose: true })) : undefined), [snows, chess.fen()]);
}
