import { sea } from '../../../i18n/chess2-sea.ru';
import { FOR_HIRE } from '../kinds';
import { hirePrice, type Order } from '../play';
import type { State } from '../state';
import { signUrl } from './signs';
import { pieceName } from './words';

interface ShopProps {
  view: State;
  /** The orders of the camp that are possible now. */
  camp: readonly Order[];
  hire: (kind: number) => void;
  close: () => void;
}

/** Everybody who can be hired, and what it takes. */
export function Shop({ view, camp, hire, close }: ShopProps) {
  const text = sea.shop;
  const can = (kind: number) => camp.some((one) => one.do === 'hire' && one.n === kind);
  // Those who can be paid come first.
  const wares = [...FOR_HIRE.filter(can), ...FOR_HIRE.filter((kind) => !can(kind))];
  return (
    <section class="panel" aria-label={text.title}>
      <h2>{text.title}</h2>
      <p class="hint-text">{text.help}</p>
      <div class="sea-shop">
        {wares.map((kind) => {
          const price = hirePrice(kind);
          const possible = can(kind);
          return (
            <button key={kind} type="button" class="sea-ware" disabled={!possible} onClick={() => hire(kind)}>
              <img class="sea-sign" src={signUrl(kind, 0)} alt="" width={40} height={40} />
              {pieceName(kind)}
              <span class="sea-price">
                {!possible && view.coins[0] >= price ? (
                  text.full
                ) : (
                  <>
                    <i /> {price}
                  </>
                )}
              </span>
            </button>
          );
        })}
      </div>
      <button type="button" class="button" onClick={close}>
        {text.close}
      </button>
    </section>
  );
}
