import { useEffect, useRef } from 'preact/hooks';
import { fmt } from '../../../i18n';
import { sea } from '../../../i18n/chess2-sea.ru';
import { KRAKEN } from '../kinds';
import { nameOf } from '../map';
import type { State } from '../state';
import { signUrl } from './signs';
import { caughtText, livesOf } from './words';

/** The trump of the bot shows itself a turn before it strikes: what comes, where, and what helps. */
export function Omen({ view, close }: { view: State; close: () => void }) {
  const text = sea.kraken;
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => button.current?.focus({ preventScroll: true }), []);
  if (!view.beast) return null;
  return (
    <div class="sea-omen">
      <div class="sea-omen-card" role="alertdialog" aria-modal="true" aria-label={text.title}>
        <img src={signUrl(KRAKEN, 1)} alt="" width={132} height={132} />
        <h2>{text.title}</h2>
        <p>{fmt(text.where, { cell: nameOf(view.beast.at) })}</p>
        <p>
          <strong>{caughtText(view)}</strong>
        </p>
        <div class="sea-omen-weak">
          <h3>{text.weakTitle}</h3>
          <p>{view.rules.lives === 1 ? text.weakLast : fmt(text.weak, { n: livesOf(view) })}</p>
        </div>
        <p>{text.answer}</p>
        <button ref={button} type="button" class="button button-primary" onClick={close}>
          {text.close}
        </button>
      </div>
    </div>
  );
}
