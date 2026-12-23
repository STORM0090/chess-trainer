import { useState } from 'preact/hooks';
import { fmt, t } from '../../i18n';
import { PIECES, type Piece } from '../piece3d/pieces.ts';
import { PieceView } from '../piece3d/PieceView';
import type { Colour } from '../piece3d/renderer.ts';

const COLOURS: Colour[] = ['white', 'black'];

/** Every piece of the set in 3D, one at a time. */
export function PiecesScreen() {
  const [piece, setPiece] = useState<Piece>('n');
  const [colour, setColour] = useState<Colour>('white');
  return (
    <div class="screen list-screen pieces-screen">
      <h1 class="screen-title">{t.pieces.title}</h1>
      <PieceView piece={piece} colour={colour} label={fmt(t.pieces.label, { piece: t.pieces.names[piece], colour: t.pieces.colours[colour] })} />
      <p class="hint-text pieces-help">{t.pieces.help}</p>
      <div class="pieces-choice" role="radiogroup" aria-label={t.pieces.choosePiece}>
        {PIECES.map((name) => (
          <button
            key={name}
            type="button"
            role="radio"
            aria-checked={name === piece}
            class={`button${name === piece ? ' button-chosen' : ''}`}
            onClick={() => setPiece(name)}
          >
            {t.pieces.names[name]}
          </button>
        ))}
      </div>
      <div class="choice-row" role="radiogroup" aria-label={t.pieces.chooseColour}>
        {COLOURS.map((name) => (
          <button
            key={name}
            type="button"
            role="radio"
            aria-checked={name === colour}
            class={`button${name === colour ? ' button-chosen' : ''}`}
            onClick={() => setColour(name)}
          >
            {t.pieces.colours[name]}
          </button>
        ))}
      </div>
    </div>
  );
}
