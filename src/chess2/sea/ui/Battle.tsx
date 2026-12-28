// The screen of a battle: the map, the words, the buttons. On the big map and on the levels of the campaign alike.

import type { ComponentChildren } from 'preact';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { fmt } from '../../../i18n';
import { sea } from '../../../i18n/chess2-sea.ru';
import { pickFeedback } from '../../../ui/feedback';
import { lazyScreen } from '../../../ui/lazy';
import { viewFor } from '../fog';
import { KNIGHT, KRAKEN, PAWN, PROMOTIONS, kindOf } from '../kinds';
import { kingCell, nameOf } from '../map';
import { attacks, isFarLeap, isInCheck, reach } from '../moves';
import { END, countWinner, isSafe, landingsOf, ordersOf, type Order } from '../play';
import { ORDERS, passengersOf, pieceAt, type Piece, type State } from '../state';
import { caughtIn, moodOf } from '../mood';
import { MusicSwitch } from './MusicSwitch';
import { Omen } from './Omen';
import type { MarkKind, Marked } from './marks';
import { useMusic } from './music';
import { signUrl } from './signs';
import { seaSound } from './sounds';
import type { Game } from './chess2-battle';
import { cardOf, groundText, pieceName, raidText, siegeText } from './words';
import './sea.css';

const SeaBoard3d = lazyScreen(() => import('../../sea3d/Chess2Board3d').then((file) => file.SeaBoard3d));

/** Rounds before the dawn and before the count in which they are spoken of. */
const SOON = 5;

/** What the next touch of the map is for, apart from choosing a piece. */
type Aim = { kind: 'use'; ability: number } | { kind: 'land'; passenger: number } | { kind: 'promote'; to: number };

function ordersFor(view: State, piece: Piece): Order[] {
  if (piece.owner !== 0 || view.side !== 0 || view.end) return [];
  return [...ordersOf(view, piece), ...landingsOf(view, piece)].filter((one) => isSafe(view, one));
}

/** Everywhere an enemy could strike, as far as it is known. */
function threatsOf(view: State, piece: Piece): number[] {
  if (piece.kind === KRAKEN) return view.beast?.marks ?? [];
  const cells: number[] = [];
  reach(view, piece, (to) => cells.push(to));
  return cells.filter((cell) => attacks(view, piece, cell) || kindOf(piece.kind).bites);
}

/** An own ship: the piece goes on board. A leap that takes the ability is marked like an ability. */
function markOf(view: State, piece: Piece | undefined, { to, n }: Order): MarkKind {
  const other = pieceAt(view, to);
  if (n !== 0) return 'crown';
  if (other) return other.owner === 0 ? 'use' : 'hit';
  if (piece && kindOf(piece.kind).home === 'land' && isFarLeap(piece.at, to)) return 'use';
  return view.seen[0][to] ? 'go' : 'maybe';
}

interface BattleProps {
  game: Game;
  give: (one: Order) => void;
  surrender: () => void;
  failed: boolean;
  retry: () => void;
  /** What stands under the result of a battle that has ended. */
  children: ComponentChildren;
}

export function Battle({ game, give, surrender, failed, retry, children }: BattleProps) {
  const { state, happened, news } = game;
  const { dawn, last } = state.rules;
  const view = useMemo(() => viewFor(state, 0), [state]);
  const [touched, setTouched] = useState<number>();
  const [aim, setAim] = useState<Aim>();
  const [asking, setAsking] = useState(false);
  // The kraken is out of the water: the big card, also after the app was opened again.
  const [omen, setOmen] = useState(() => Boolean(view.beast?.marks.length));
  const looks = useRef(0);
  const [attention, setAttention] = useState<{ cell: number; n: number }>();

  const { end } = state;
  const ownTurn = !end && state.side === 0;
  const check = ownTurn && isInCheck(view, 0);
  const music = useMusic(end ? undefined : moodOf(view, check), view.beast?.marks.length ? 'kraken' : undefined);
  const piece = touched === undefined ? undefined : pieceAt(view, touched);
  const orders = useMemo(() => (piece ? ordersFor(view, piece) : []), [view, piece]);

  // The setup is longer than the screen: the battle begins at its top.
  useEffect(() => window.scrollTo(0, 0), []);

  // A piece that has acted is let go; what happens out of sight is looked at.
  useEffect(() => {
    setAim(undefined);
    if (state.side === 0 && happened.some(({ what, owner }) => what !== 'refused' && owner === 0)) setTouched(undefined);
    const loud = happened.find(({ what, owner }) => ['hit', 'sink', 'halt', 'raid', 'surface', 'strike', 'fall', 'freeze', 'pull'].includes(what) && (owner === 0 || what !== 'hit'));
    if (loud) setAttention({ cell: loud.at, n: ++looks.current });
    if (happened.some(({ what }) => what === 'surface')) setOmen(true);
  }, [state]);

  const targets = useMemo((): { one: Order; mark: Marked }[] => {
    const mark = (one: Order, cell: number, kind: Marked['kind']) => ({ one, mark: { cell, kind } });
    if (aim?.kind === 'use') return orders.filter((one) => one.do === 'use' && one.n === aim.ability).map((one) => mark(one, one.to, 'use'));
    if (aim?.kind === 'land') return orders.filter((one) => one.do === 'land' && one.n === aim.passenger).map((one) => mark(one, one.to, 'use'));
    if (aim?.kind === 'promote') return [];
    return orders
      .filter((one, i) => one.do === 'go' && one.to !== orders[i - 1]?.to)
      .map((one) => mark(one, one.to, markOf(view, piece, one)));
  }, [view, orders, aim, piece]);

  const marks = useMemo((): Marked[] => {
    const last = happened.find(({ what, owner }) => what === 'go' && owner !== 0);
    // Who has gone into the fog is out of sight: their new cell is not marked.
    const isInSight = last && (view.seen[0][last.at] === 1 || pieceAt(view, last.at)?.id === last.id);
    // Those who made a piece stop, or an order be refused, are marked as well.
    const met = happened.flatMap(({ what, n }) => ((what === 'halt' || what === 'refused') && n !== undefined ? (view.pieces[n]?.at ?? []) : []));
    return [
      ...(last && isInSight ? [{ cell: last.at, kind: 'last' as const }] : []),
      ...met.map((cell) => ({ cell, kind: 'last' as const })),
      ...(touched !== undefined && piece ? [{ cell: touched, kind: 'chosen' as const }] : []),
      ...(touched !== undefined && !piece ? [{ cell: touched, kind: 'spot' as const }] : []),
      ...(piece?.owner === 0 && piece.kind === PAWN ? [{ cell: kingCell(view.map, 1), kind: 'walls' as const }] : []),
      ...(piece && piece.owner !== 0 ? threatsOf(view, piece).map((cell) => ({ cell, kind: 'foe' as const })) : []),
      ...targets.map(({ mark }) => mark),
    ];
  }, [view, touched, piece, targets]);

  const onTap = (cell: number) => {
    const target = targets.find(({ mark }) => mark.cell === cell);
    if (target && ownTurn) {
      // The last step of a pawn: first it is asked who it becomes.
      if (target.mark.kind === 'crown') return setAim({ kind: 'promote', to: cell });
      return give(target.one);
    }
    setAim(undefined);
    if (cell !== touched && pieceAt(view, cell)?.owner === 0) {
      pickFeedback();
      // It knows where it stands.
      if (caughtIn(view).some(({ at }) => at === cell)) seaSound('teeth');
    }
    setTouched(cell === touched ? undefined : cell);
  };

  const endTurn = () => {
    setTouched(undefined);
    give(END);
  };

  const card = piece && cardOf(view, piece);
  const abilities = [...new Set(orders.filter((one) => one.do === 'use').map(({ n }) => n))];
  const landing = piece ? passengersOf(view, piece).filter(({ id }) => orders.some((one) => one.do === 'land' && one.n === id)) : [];
  const hint = !aim
    ? undefined
    : aim.kind === 'use'
      ? sea.useHint[aim.ability]
      : aim.kind === 'promote'
        ? sea.promoteHint
        : fmt(sea.landHint, { name: pieceName(view.pieces[aim.passenger]?.kind ?? KNIGHT).toLowerCase() });

  const closeOmen = () => {
    setOmen(false);
    // Straight to the place: the answer is given there.
    if (view.beast) setAttention({ cell: view.beast.at, n: ++looks.current });
  };
  const warnings: string[] = [];
  if (!end) {
    if (view.beast?.marks.length) warnings.push(fmt(sea.kraken.soon, { cell: nameOf(view.beast.at) }));
    const raid = raidText(view);
    if (raid) warnings.push(raid);
    for (const side of [1, 0] as const) if (view.siege[side] > 0) warnings.push(siegeText(side, view.siege[side]));
    if (view.round < dawn && view.round >= dawn - SOON) warnings.push(fmt(sea.dawnSoon, { n: dawn }));
    if (view.round > last - 2 * SOON) warnings.push(fmt(sea.countSoon, { last, who: countWinner(view) === 0 ? sea.leader.you : sea.leader.bot }));
  }
  const status = end ? (end.winner === 0 ? sea.won : sea.lost) : ownTurn ? (check ? sea.yourCheck : sea.yourTurn) : failed ? sea.botFailed : sea.botTurn;

  return (
    <>
      <div class="sea-top">
        <p class="sea-turn" role="status">
          {status}
        </p>
        {ownTurn && (
          <span class="sea-orders" role="img" aria-label={fmt(sea.orders, { n: view.left })}>
            {Array.from({ length: ORDERS }, (_, n) => (
              <i key={n} class={n < view.left ? 'sea-order' : 'sea-order sea-order-spent'} />
            ))}
          </span>
        )}
        <span class="sea-count">{fmt(sea.round, { n: view.round, last })}</span>
        <span class="sea-count">{fmt(sea.spoils, { own: view.spoils[0], theirs: view.spoils[1] })}</span>
      </div>
      <SeaBoard3d view={view} marks={marks} happened={happened} attention={attention} onTap={onTap}>
        <MusicSwitch {...music} />
      </SeaBoard3d>
      {omen && !end && <Omen view={view} close={closeOmen} />}
      <div class="sea-panel">
        <p class="sea-words" aria-live="polite">
          {warnings.map((words) => (
            <strong key={words}>{words} </strong>
          ))}
          {hint ??
            (card ? (
              <>
                <strong>{card.title}</strong> {card.words}
              </>
            ) : (
              (touched !== undefined && groundText(view, touched)) || news.join(' ') || sea.hint
            ))}
        </p>
        {failed && (
          <button type="button" class="button button-primary" onClick={retry}>
            {sea.retry}
          </button>
        )}
        {end ? (
          <section class="panel sea-result">
            <h2>{status}</h2>
            <p>{fmt(sea.ends[end.kind][end.winner === 0 ? 'won' : 'lost'], { round: end.round, own: view.spoils[0], theirs: view.spoils[1] })}</p>
            {children}
          </section>
        ) : asking ? (
          <div class="confirm" role="alertdialog" aria-label={sea.resign}>
            <p>{sea.resignAsk}</p>
            <div class="panel-actions">
              <button type="button" class="button" onClick={() => setAsking(false)}>
                {sea.resignNo}
              </button>
              <button type="button" class="button" onClick={surrender}>
                {sea.resignYes}
              </button>
            </div>
          </div>
        ) : (
          <div class="sea-buttons">
            {aim?.kind === 'promote' &&
              PROMOTIONS.map((kind) => {
                const one = orders.find(({ to, n }) => to === aim.to && n === kind);
                return (
                  <button key={kind} type="button" class="button sea-crown" disabled={!one} onClick={() => one && give(one)}>
                    <img src={signUrl(kind, 0)} alt="" width={36} height={36} />
                    {pieceName(kind)}
                  </button>
                );
              })}
            {aim ? (
              <button type="button" class="button" onClick={() => setAim(undefined)}>
                {sea.cancel}
              </button>
            ) : (
              <>
                {abilities.map((ability) => (
                  <button key={ability} type="button" class="button button-primary" onClick={() => setAim({ kind: 'use', ability })}>
                    {sea.use[ability]}
                  </button>
                ))}
                {landing.map(({ id, kind }) => (
                  <button key={id} type="button" class="button button-primary" onClick={() => setAim({ kind: 'land', passenger: id })}>
                    {fmt(sea.land, { name: pieceName(kind).toLowerCase() })}
                  </button>
                ))}
              </>
            )}
            <button type="button" class="button sea-end" disabled={!ownTurn || check} onClick={endTurn}>
              {sea.endTurn}
            </button>
            <button type="button" class="button button-quiet" onClick={() => setAsking(true)}>
              {sea.resign}
            </button>
          </div>
        )}
      </div>
    </>
  );
}
