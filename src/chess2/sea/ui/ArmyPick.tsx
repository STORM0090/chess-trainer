import { useState } from 'preact/hooks';
import { fmt } from '../../../i18n';
import { sea } from '../../../i18n/chess2-sea.ru';
import { Choice } from '../../../ui/Choice';
import { BUDGET, MOST_PIECES, READY, READY_NAMES, armyPrice, canAdd, countOf, isArmy, randomArmy, sorted } from '../army';
import { FOR_HIRE, priceOf } from '../kinds';
import { signUrl } from './signs';
import { pieceName } from './words';

interface ArmyPickProps {
  army: readonly number[];
  choose: (army: number[]) => void;
}

const without = (army: readonly number[], kind: number): number[] => {
  const at = army.indexOf(kind);
  return army.filter((_, i) => i !== at);
};

/** The army for the next battle: a ready one, one drawn by lot, or piece by piece for the points. */
export function ArmyPick({ army, choose }: ArmyPickProps) {
  const text = sea.army;
  const [open, setOpen] = useState<number>();
  const chosen = READY_NAMES.find((name) => READY[name].join() === army.join());
  return (
    <section class="panel" aria-label={text.title}>
      <h2>{text.title}</h2>
      <Choice kind="duel-choice sea-ready" label={text.ready} names={READY_NAMES} texts={text.readyNames} chosen={chosen} choose={(name) => choose([...READY[name]])} />
      <div class="sea-buttons">
        <button type="button" class="button" onClick={() => choose(randomArmy(Math.random))}>
          {text.random}
        </button>
        <button type="button" class="button button-quiet" disabled={army.length === 0} onClick={() => choose([])}>
          {text.clear}
        </button>
      </div>
      <p class="sea-army" aria-hidden="true">
        {FOR_HIRE.filter((kind) => countOf(army, kind) > 0).map((kind) => (
          <span key={kind}>
            <img class="sea-sign" src={signUrl(kind, 0)} alt="" width={32} height={32} />
            {countOf(army, kind) > 1 && `×${countOf(army, kind)}`}
          </span>
        ))}
      </p>
      <details class="sea-own-army">
        <summary>{text.own}</summary>
        <p class="hint-text">{text.help}</p>
        <ul>
          {FOR_HIRE.map((kind) => {
            const n = countOf(army, kind);
            const name = pieceName(kind);
            return (
              <li key={kind} class="sea-recruit">
                <button type="button" class="sea-who" aria-expanded={open === kind} onClick={() => setOpen(open === kind ? undefined : kind)}>
                  <img class="sea-sign" src={signUrl(kind, 0)} alt="" width={40} height={40} loading="lazy" />
                  <span>
                    <strong>{name}</strong>
                    <br />
                    {fmt(sea.price, { n: priceOf(kind) })}
                  </span>
                </button>
                <button type="button" class="button" aria-label={fmt(text.less, { name })} disabled={n === 0} onClick={() => choose(without(army, kind))}>
                  −
                </button>
                <output aria-label={fmt(text.count, { name })}>{n}</output>
                <button type="button" class="button" aria-label={fmt(text.more, { name })} disabled={!canAdd(army, kind)} onClick={() => choose(sorted([...army, kind]))}>
                  +
                </button>
                {open === kind && <p class="hint-text">{sea.help[kind]}</p>}
              </li>
            );
          })}
        </ul>
      </details>
    </section>
  );
}

/** How much of the points is used, and what is missing. */
export function ArmyCount({ army }: { army: readonly number[] }) {
  return (
    <p class="sea-points" role="status">
      {fmt(sea.army.points, { n: armyPrice(army), all: BUDGET })}
      <br />
      <small>{isArmy(army) ? fmt(sea.army.pieces, { n: army.length, all: MOST_PIECES }) : sea.army.noFighter}</small>
    </p>
  );
}
