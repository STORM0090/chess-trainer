import { useState } from 'preact/hooks';
import { favourites, kindAt, placeFor, SKINS, STARTS, stormPiece, totalOf, type Start } from '../../core/storm';
import { fmt, plural, t } from '../../i18n';
import { chooseStormPiece, setStormSkin, useStore } from '../../storage/store';
import { ROLES } from '../board/roles';
import { Choice } from '../Choice';
import { PieceView } from '../piece3d/PieceView';
import type { Colour } from '../piece3d/renderer.ts';
import { stormName, stormNameInside } from '../storm-name';

const COLOURS: Colour[] = ['white', 'black'];

/** Every piece of the starting position in 3D, what it is made of, and the one that counts its captures. */
export function PiecesScreen() {
  const { storm } = useStore().data;
  const [start, setStart] = useState<Start>(storm.active ?? 'g1');
  const [colour, setColour] = useState<Colour>('white');
  const piece = stormPiece(storm, start);
  const kind = kindAt(start);
  const counts = storm.active === start;
  return (
    <div class="screen list-screen pieces-screen">
      <h1 class="screen-title">{t.pieces.title}</h1>
      <PieceView piece={kind} colour={colour} skin={piece.skin} number={counts ? totalOf(piece) : undefined} help={t.pieces.help} />
      <div class="starts" role="radiogroup" aria-label={t.pieces.choosePiece}>
        {STARTS.map((other) => {
          const total = totalOf(stormPiece(storm, other));
          return (
            <button
              key={other}
              type="button"
              role="radio"
              aria-checked={other === start}
              aria-label={
                stormName(other, colour) + (other === storm.active ? `, ${t.storm.counting}` : '') + (total ? `, ${fmt(t.storm.taken, { total })}` : '')
              }
              class={`start${other === start ? ' start-chosen' : ''}${other === storm.active ? ' start-counts' : ''}`}
              onClick={() => setStart(other)}
            >
              <span class={`storm-piece ${colour} ${ROLES[kindAt(other)]}`} />
              <span class="start-total">{total || ''}</span>
            </button>
          );
        })}
      </div>
      <section class="panel">
        <h2 class="panel-title">{stormName(start, colour)}</h2>
        <StormNumbers start={start} />
        <button type="button" class={`button${counts ? '' : ' button-primary'}`} onClick={() => chooseStormPiece(counts ? null : start)}>
          {counts ? t.storm.stop : t.storm.count}
        </button>
        <p class="hint-text">
          {counts
            ? fmt(t.storm.on, { place: placeFor(start, 'black') })
            : storm.active
              ? fmt(t.storm.other, { piece: stormNameInside(storm.active) })
              : t.storm.off}{' '}
          {t.storm.help}
        </p>
      </section>
      <section class="panel">
        <h2 class="panel-title">{t.pieces.skinTitle}</h2>
        <Choice
          label={t.pieces.skinTitle}
          names={SKINS}
          texts={t.pieces.skins}
          chosen={piece.skin}
          choose={(skin) => setStormSkin(start, skin)}
          kind="skins"
          picture={(skin) => <span class={`skin skin-${skin} skin-${colour}`} />}
        />
        <Choice label={t.pieces.chooseColour} names={COLOURS} texts={t.pieces.colours} chosen={colour} choose={setColour} kind="choice-row" />
        <p class="hint-text">{t.pieces.skinHelp}</p>
      </section>
    </div>
  );
}

function StormNumbers({ start }: { start: Start }) {
  const piece = stormPiece(useStore().data.storm, start);
  const most = favourites(piece);
  return (
    <dl class="storm-numbers">
      <dt>{t.storm.total}</dt>
      <dd class="storm-total">{totalOf(piece)}</dd>
      <dt>{t.storm.most}</dt>
      <dd>{most.length ? most.map(({ kind, count }) => `${t.storm.kinds[kind]} ${count}`).join(', ') : t.storm.nothing}</dd>
      <dt>{t.storm.best}</dt>
      <dd>{piece.best ? fmt(t.storm.captures, { n: piece.best, captures: plural(piece.best, t.plural.capture) }) : t.storm.nothing}</dd>
    </dl>
  );
}
