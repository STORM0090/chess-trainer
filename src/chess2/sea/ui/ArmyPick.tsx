import { useState } from 'preact/hooks';
import { fmt } from '../../../i18n';
import { sea } from '../../../i18n/chess2-sea.ru';
import { CLASSIC, MOST_VARIATIONS, choicesFor, isArmy, randomArmy, variationsOf, withOfficer, type Army } from '../army';
import { FRIGATE, KING, PAWN, QUEEN, isVariation } from '../kinds';
import { signUrl } from './signs';
import { pieceName } from './words';

interface ArmyPickProps {
  army: Army;
  choose: (army: Army) => void;
  /** The variations there are to choose from; all of them when nothing is said. */
  open?: readonly number[];
  most?: number;
  help?: string;
  full?: string;
}

/** The files of a chess board: places of the army, and between them the queen and the king. */
const FILES = [0, 1, 2, QUEEN, KING, 3, 4, 5] as const;
/** Files of the queen and the king: they are always themselves. */
const isFixed = (file: number): boolean => file === 3 || file === 4;

/** The army for the next battle: a chess set, in which a few officers can be changed for a variation. */
export function ArmyPick({ army, choose, open, most = MOST_VARIATIONS, help = sea.army.help, full = sea.army.full }: ArmyPickProps) {
  const text = sea.army;
  const [slot, setSlot] = useState<number>();
  const count = variationsOf(army).length;
  const now = slot === undefined ? undefined : army[slot];
  const kindsFor = (place: number) => choicesFor(place).filter((kind) => !isVariation(kind) || !open || open.includes(kind));
  const isFull = count >= most && now !== undefined && !isVariation(now);
  return (
    <section class="panel" aria-label={text.title}>
      <h2>{text.title}</h2>
      <p class="hint-text">{help}</p>
      <div class="sea-row">
        {FILES.map((place, file) => {
          const kind = isFixed(file) ? place : (army[place] as number);
          const picture = <img src={signUrl(kind, 0)} alt="" width={40} height={40} />;
          if (isFixed(file) || kindsFor(place).length < 2) return <span key={file}>{picture}</span>;
          return (
            <button
              key={file}
              type="button"
              class={isVariation(kind) ? 'sea-changed' : undefined}
              aria-label={fmt(text.slot, { name: pieceName(kind), n: file + 1 })}
              aria-expanded={slot === place}
              onClick={() => setSlot(slot === place ? undefined : place)}
            >
              {picture}
            </button>
          );
        })}
      </div>
      <p class="sea-rest">
        <img src={signUrl(PAWN, 0)} alt="" width={26} height={26} />
        <img src={signUrl(FRIGATE, 0)} alt="" width={26} height={26} />
        {text.pawns}
      </p>
      {slot !== undefined && (
        <div class="sea-options" role="radiogroup" aria-label={fmt(text.slot, { name: pieceName(CLASSIC[slot] as number), n: slot < 3 ? slot + 1 : slot + 3 })}>
          {kindsFor(slot).map((kind) => (
            <button
              key={kind}
              type="button"
              role="radio"
              class={`sea-option${kind === now ? ' sea-option-chosen' : ''}`}
              aria-checked={kind === now}
              disabled={isFull && kind !== now}
              onClick={() => choose(withOfficer(army, slot, kind))}
            >
              <img src={signUrl(kind, 0)} alt="" width={44} height={44} />
              <span>
                <strong>{pieceName(kind)}.</strong> {sea.help[kind]}
              </span>
            </button>
          ))}
          {isFull && <p class="hint-text">{full}</p>}
        </div>
      )}
      <div class="sea-buttons">
        <button type="button" class="button" disabled={count === 0} onClick={() => choose(CLASSIC)}>
          {text.classic}
        </button>
        {!open && (
          <button type="button" class="button" onClick={() => choose(randomArmy(Math.random))}>
            {text.random}
          </button>
        )}
      </div>
    </section>
  );
}

/** How many officers were changed. */
export function ArmyCount({ army }: { army: Army }) {
  return (
    <p class="sea-points" role="status">
      {fmt(sea.army.count, { n: isArmy(army) ? variationsOf(army).length : 0, all: MOST_VARIATIONS })}
      <br />
      <small>{sea.army.foe}</small>
    </p>
  );
}
