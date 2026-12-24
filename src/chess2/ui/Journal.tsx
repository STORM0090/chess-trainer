import { useState } from 'preact/hooks';
import { c2 } from '../../i18n/chess2.ru';
import { journalText, lineText, totalText } from '../journal';
import type { JournalEntry } from '../record';

/** The build of this page, as on the diagnostics page. */
const BUILD = import.meta.env.VITE_COMMIT ?? 'local';

/** Every game that has ended, the last one on top, and a button that copies all of them as text. */
export function Journal({ entries }: { entries: readonly JournalEntry[] }) {
  const text = c2.journal;
  const [copied, setCopied] = useState<'yes' | 'failed'>();
  const all = journalText(entries, BUILD);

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

