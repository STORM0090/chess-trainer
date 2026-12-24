import { Chess } from 'chess.js';
import { useState } from 'preact/hooks';
import { legalDests } from '../../core/chess-helpers';
import { STYLES, type Style } from '../../core/progress';
import { fmt, t } from '../../i18n';
import { routeHref } from '../../router';
import { updateSettings, useStore } from '../../storage/store';
import { Board } from '../board/Board';
import '../board/sets/retro.css';
import '../board/sets/cyberpunk.css';
import '../board/sets/tournament.css';
import '../board/sets/minimal.css';
import { BoardBadge } from '../report/BadgeIcon';
import { Choice } from '../Choice';

// All that has a colour of its own is in this position: 1. e4 e5 2. Nf3 d6 3. Bb5+ with the last
// move, a check, a hint, a badge, and the targets of a piece that is touched.
const SAMPLE = 'rnbqkbnr/ppp2ppp/3p4/1B2p3/4P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 1 3';
const DESTS = legalDests(new Chess(SAMPLE));

/** Two squares with a piece on each. */
const Sample = ({ pieces, board }: { pieces: Style; board: Style }) => (
  <span class="sample" data-pieces={pieces} data-board={board} aria-hidden="true">
    <i class="black queen" />
    <i class="white knight" />
  </span>
);

/** Pieces and board: a ready-made style, or the two from different ones. */
export function StyleScreen() {
  const { pieces, board } = useStore().data.settings;
  const [syncKey, setSyncKey] = useState(0);
  return (
    <div class="screen list-screen style-screen">
      <h1 class="screen-title">{t.style.title}</h1>
      <div class="style-preview board-screen">
        <div class="report-board">
          <Board
            fen={SAMPLE}
            orientation="white"
            turnColor="black"
            movableColor="black"
            dests={DESTS}
            lastMove={['f1', 'b5']}
            inCheck
            syncKey={syncKey}
            silent
            hint={{ kind: 'move', from: 'b8', to: 'c6' }}
            onMove={() => setSyncKey((key) => key + 1)}
          />
          <BoardBadge badge="excellent" square="b5" orientation="white" />
        </div>
      </div>
      <p class="hint-text">{t.style.help}</p>
      <section class="panel">
        <h2 class="panel-title">{t.style.ready}</h2>
        <Choice
          label={t.style.ready}
          names={STYLES}
          texts={t.style.names}
          chosen={pieces === board ? pieces : undefined}
          choose={(style) => updateSettings({ pieces: style, board: style })}
          kind="style-choice"
          picture={(style) => <Sample pieces={style} board={style} />}
        />
        {/* Always there and always as high: the choices below must not move under the finger. */}
        <p class="hint-text style-now">
          {fmt(pieces === board ? t.style.same : t.style.mixed, { pieces: t.style.names[pieces], board: t.style.names[board] })}
        </p>
      </section>
      <section class="panel">
        <h2 class="panel-title">{t.style.pieces}</h2>
        <Choice
          label={t.style.pieces}
          names={STYLES}
          texts={t.style.names}
          chosen={pieces}
          choose={(style) => updateSettings({ pieces: style })}
          kind="style-choice"
          picture={(style) => <Sample pieces={style} board={board} />}
        />
      </section>
      <section class="panel">
        <h2 class="panel-title">{t.style.board}</h2>
        <Choice
          label={t.style.board}
          names={STYLES}
          texts={t.style.names}
          chosen={board}
          choose={(style) => updateSettings({ board: style })}
          kind="style-choice"
          picture={(style) => <Sample pieces={pieces} board={style} />}
        />
      </section>
      <a class="button button-quiet" href={routeHref({ name: 'more' })}>
        {t.more.back}
      </a>
    </div>
  );
}
