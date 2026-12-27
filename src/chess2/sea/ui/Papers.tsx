import { useState } from 'preact/hooks';
import { fmt } from '../../../i18n';
import { sea } from '../../../i18n/chess2-sea.ru';
import { BASTION, BISHOP, FRIGATE, FROST, KING, KNIGHT, MOCKINGBIRD, PAWN, PETREL, PIRATE, PIRATE_SHIP, QUEEN, ROOK, SIREN, THUNDERER, baseOf, isVariation, priceOf } from '../kinds';
import type { Rules as Numbers } from '../field';
import type { AnyEntry } from '../record';
import { signUrl } from './signs';
import { journalText, lineText, pieceName, totalText } from './words';

/** The build of this page, as on the diagnostics page. */
const BUILD = import.meta.env.VITE_COMMIT ?? 'local';

const List = ({ title, lines }: { title: string; lines: readonly string[] }) => (
  <>
    <h3>{title}</h3>
    <ul>
      {lines.map((words) => (
        <li key={words}>{words}</li>
      ))}
    </ul>
  </>
);

/** Every variation right after the officer it moves like. */
const PIECES = [KING, QUEEN, ROOK, BASTION, THUNDERER, BISHOP, MOCKINGBIRD, FROST, KNIGHT, PETREL, SIREN, PAWN, FRIGATE, PIRATE, PIRATE_SHIP];

const isPirate = (kind: number): boolean => kind === PIRATE || kind === PIRATE_SHIP;

interface RulesProps {
  numbers: Numbers;
  /** On the first levels of the campaign nobody comes by sea, and there are no islands. */
  isCampaign?: boolean;
}

export function Rules({ numbers, isCampaign = false }: RulesProps) {
  const text = sea.rules;
  const { last, dawn, lives } = numbers;
  const filled = (lines: readonly string[]) =>
    lines.map((words) => fmt(words, { last, dawn, lives: text.lives[lives] ?? '', many: isCampaign ? text.manyInCampaign : text.many }));
  return (
    <details class="panel">
      <summary>{text.title}</summary>
      <List title={text.ends} lines={filled(text.endList)} />
      <List title={text.army} lines={filled(text.armyList)} />
      <List title={text.turn} lines={text.turnList} />
      <List title={text.pawns} lines={text.pawnList} />
      <List title={text.fog} lines={filled(text.fogList)} />
      <List title={text.sea} lines={isCampaign ? text.seaList : [...text.seaList, ...text.chestList]} />
      {!isCampaign && <List title={text.pirates} lines={text.pirateList} />}
      <List title={text.trump} lines={filled(text.trumpList)} />
      <h3>{text.pieces}</h3>
      <div class="duel-pieces">
        {PIECES.filter((kind) => !isCampaign || !isPirate(kind)).map((kind) => (
          <p key={kind}>
            <img class={isPirate(kind) ? 'sea-sign sea-sign-pirate' : 'sea-sign'} src={signUrl(kind, isPirate(kind) ? 2 : 0)} alt="" width={44} height={44} loading="lazy" />
            <span>
              <strong>
                {pieceName(kind)}
                {isVariation(kind) ? `, ${text.instead[baseOf(kind)]}` : ''}
                {priceOf(kind) ? `, ${fmt(sea.price, { n: priceOf(kind) })}` : ''}.
              </strong>{' '}
              {sea.help[kind]}
            </span>
          </p>
        ))}
      </div>
    </details>
  );
}

/** Every battle that has ended, the last one on top, and a button that copies all of them as text. */
export function Journal({ entries, head }: { entries: readonly AnyEntry[]; head: string }) {
  const text = sea.journal;
  const [copied, setCopied] = useState<'yes' | 'failed'>();
  const all = journalText(entries, head, BUILD);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(all);
      setCopied('yes');
    } catch {
      setCopied('failed');
    }
  };
  return (
    <section class="panel duel-journal">
      <h2>{text.title}</h2>
      {entries.length === 0 ? (
        <p class="hint-text">{text.empty}</p>
      ) : (
        <>
          <button type="button" class="button button-primary" onClick={() => void copy()}>
            {text.copy}
          </button>
          {copied && (
            <p class="hint-text" role="status">
              {copied === 'yes' ? text.copied : text.copyFailed}
            </p>
          )}
          {copied === 'failed' && <pre class="report">{all}</pre>}
          <p class="hint-text">{totalText(entries)}</p>
          <ul>
            {entries
              .map((entry, index) => <li key={entry.id}>{lineText(entry, index + 1)}</li>)
              .reverse()}
          </ul>
        </>
      )}
    </section>
  );
}
