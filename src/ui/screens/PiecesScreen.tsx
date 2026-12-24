import { useState } from 'preact/hooks';
import { TRIAL } from '../../build-info';
import { fmt, t } from '../../i18n';
import { Choice } from '../Choice';
import { PIECES, type Piece } from '../piece3d/pieces.ts';
import { PieceView } from '../piece3d/PieceView';
import type { Colour } from '../piece3d/renderer.ts';

const COLOURS: Colour[] = ['white', 'black'];
/** On the counter of StormTrack. Only an example: nothing counts yet. */
const EXAMPLE = 147;

/** Every piece of the set in 3D, one at a time. */
export function PiecesScreen() {
  const [piece, setPiece] = useState<Piece>('n');
  const [colour, setColour] = useState<Colour>('white');
  const [counts, setCounts] = useState(false);
  return (
    <div class={`screen list-screen pieces-screen${TRIAL ? ' pieces-trial' : ''}`}>
      <h1 class="screen-title">{t.pieces.title}</h1>
      <PieceView
        piece={piece}
        colour={colour}
        number={counts ? EXAMPLE : undefined}
        help={counts ? fmt(t.pieces.stormHelp, { number: EXAMPLE }) : t.pieces.help}
      />
      {TRIAL && (
        <label class="toggle">
          <input type="checkbox" checked={counts} onChange={(event) => setCounts(event.currentTarget.checked)} />
          <span>{t.pieces.storm}</span>
        </label>
      )}
      <Choice label={t.pieces.choosePiece} names={PIECES} texts={t.pieces.names} chosen={piece} choose={setPiece} kind="pieces-choice" />
      <Choice label={t.pieces.chooseColour} names={COLOURS} texts={t.pieces.colours} chosen={colour} choose={setColour} kind="choice-row" />
    </div>
  );
}
