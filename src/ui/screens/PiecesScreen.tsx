import { useState } from 'preact/hooks';
import { TRIAL } from '../../build-info';
import { fmt, t } from '../../i18n';
import { PIECES, type Piece } from '../piece3d/pieces.ts';
import { PieceView } from '../piece3d/PieceView';
import type { Colour } from '../piece3d/renderer.ts';
import type { Storm } from '../piece3d/storm/looks.ts';

const COLOURS: Colour[] = ['white', 'black'];
/** The looks of StormTrack that the owner picks from. The number is only an example: nothing counts yet. */
const LOOKS: ('none' | Storm)[] = ['none', 'bolt', 'drums', 'cyclone'];
const EXAMPLE = 147;

interface ChoiceProps<Name extends string> {
  label: string;
  names: readonly Name[];
  texts: Record<Name, string>;
  chosen: Name;
  choose: (name: Name) => void;
  kind: string;
}

function Choice<Name extends string>({ label, names, texts, chosen, choose, kind }: ChoiceProps<Name>) {
  return (
    <div class={kind} role="radiogroup" aria-label={label}>
      {names.map((name) => (
        <button
          key={name}
          type="button"
          role="radio"
          aria-checked={name === chosen}
          class={`button${name === chosen ? ' button-chosen' : ''}`}
          onClick={() => choose(name)}
        >
          {texts[name]}
        </button>
      ))}
    </div>
  );
}

/** Every piece of the set in 3D, one at a time. */
export function PiecesScreen() {
  const [piece, setPiece] = useState<Piece>('n');
  const [colour, setColour] = useState<Colour>('white');
  const [storm, setStorm] = useState<'none' | Storm>('none');
  const counter = storm === 'none' ? undefined : { storm, number: EXAMPLE };
  return (
    <div class={`screen list-screen pieces-screen${TRIAL ? ' pieces-trial' : ''}`}>
      <h1 class="screen-title">{t.pieces.title}</h1>
      <PieceView
        piece={piece}
        colour={colour}
        counter={counter}
        label={fmt(t.pieces.label, { piece: t.pieces.names[piece], colour: t.pieces.colours[colour] })}
      />
      <p class="hint-text pieces-help">{counter ? fmt(t.pieces.stormHelp, { number: EXAMPLE }) : t.pieces.help}</p>
      {TRIAL && (
        <Choice label={t.pieces.chooseStorm} names={LOOKS} texts={t.pieces.storms} chosen={storm} choose={setStorm} kind="pieces-looks" />
      )}
      <Choice label={t.pieces.choosePiece} names={PIECES} texts={t.pieces.names} chosen={piece} choose={setPiece} kind="pieces-choice" />
      <Choice label={t.pieces.chooseColour} names={COLOURS} texts={t.pieces.colours} chosen={colour} choose={setColour} kind="choice-row" />
    </div>
  );
}
