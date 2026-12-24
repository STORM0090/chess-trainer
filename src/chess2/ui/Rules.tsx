import { fmt } from '../../i18n';
import { c2 } from '../../i18n/chess2.ru';
import { ARMY, BANNER_ROUNDS } from '../game';
import { PAWN, PRICE } from '../rules';
import { pieceImage } from './icons';

/** The pieces of this game, the new ones first: they are what the player has to learn. */
const KINDS = [...new Set([...ARMY, PAWN])].sort((a, b) => b - a);

/** The rules in short, folded. */
export function Rules({ banners }: { banners: number | undefined }) {
  const text = c2.rules;
  return (
    <details class="panel">
      <summary>{text.title}</summary>
      <div class="duel-pieces">
        {KINDS.map((kind) => (
          <p key={kind}>
            <span class="duel-icon" style={{ backgroundImage: pieceImage(kind, 0) }} aria-hidden="true" />
            <span>
              <strong>
                {c2.pieces[kind]}
                {PRICE[kind] ? `, ${fmt(c2.price, { n: PRICE[kind] ?? 0 })}` : ''}.
              </strong>{' '}
              {c2.pieceHelp[kind]}
            </span>
          </p>
        ))}
        <h2>{text.other}</h2>
        <ul>
          {text.otherList.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
        <h2>{text.ends}</h2>
        <ol>
          {text.endList.map((line) => (
            <li key={line}>{fmt(line, { banners: banners ?? BANNER_ROUNDS.join('/') })}</li>
          ))}
        </ol>
      </div>
    </details>
  );
}
