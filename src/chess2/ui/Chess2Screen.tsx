import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { fmt, plural } from '../../i18n';
import { c2 } from '../../i18n/chess2.ru';
import { routeHref } from '../../router';
import { Choice } from '../../ui/Choice';
import { endFeedback, moveFeedback } from '../../ui/feedback';
import { Bot } from '../ask-bot';
import {
  BANNERS,
  BUSHES,
  LAST_ROUND,
  REPEATS,
  deedOf,
  newDuel,
  play,
  roundOf,
  timesSeen,
  type Deed,
  type Duel,
} from '../game';
import {
  entryOf,
  newRecord,
  ordersOf,
  readRecord,
  resign,
  withOrder,
  type Choices,
  type GameRecord,
  type JournalEntry,
  type SideChoice,
} from '../record';
import {
  HOLD,
  JOKER,
  PRICE,
  countWinner,
  inCheck,
  jokerModels,
  legalOrders,
  makeOrder,
  nameOf,
  orderFrom,
  orderPromotion,
  orderTo,
  otherSide,
  reachOf,
  squareOf,
  type Order,
  type Side,
} from '../rules';
import { loadDuel, saveDuel } from '../store';
import { DuelBoard } from './DuelBoard';
import { Journal } from './Journal';
import { Rules } from './Rules';
import { pieceImage } from './icons';
import './chess2.css';

/** The bot answers no sooner than this, or its piece would go before the player's has arrived. */
const PAUSE_MS = 450;
/** Rounds before the end from which the count is spoken of. */
const COUNT_SOON = 10;
/** Rounds before the banners are raised from which they are announced on the board. */
const BANNERS_SOON = 5;

interface Game {
  record: GameRecord;
  duel: Duel;
  /** What the last order did; unknown after a restart. */
  deed: Deed | undefined;
  /** This side had no order and its turn was skipped. */
  skipped: Side | undefined;
}

const pieceName = (kind: number) => c2.pieces[kind] ?? '';
const small = (name: string) => name.toLowerCase();
const roundsText = (n: number) => fmt(plural(n, c2.rounds as [string, string, string]), { n });
const sideNames: Record<SideChoice, string> = c2.setup.sides;
const CHOICES: SideChoice[] = ['lot', 'white', 'black'];

/** The choices of `Choice` are strings. */
const LEVEL_NAMES = ['1', '2', '3'] as const;
const BANNER_NAMES = ['30', '20'] as const;

function Setup({ first, start }: { first: Choices; start: (choices: Choices) => void }) {
  const [choices, setChoices] = useState(first);
  const { level, choice, banners } = choices;
  const text = c2.setup;
  return (
    <section class="panel">
      <h2>{text.level}</h2>
      <Choice
        kind="duel-choice"
        label={text.level}
        names={LEVEL_NAMES}
        texts={text.levels}
        chosen={`${level}`}
        choose={(name) => setChoices({ ...choices, level: Number(name) as Choices['level'] })}
      />
      <p class="hint-text">{text.levelHelp[level]}</p>
      <h2>{text.side}</h2>
      <Choice
        kind="duel-choice"
        label={text.side}
        names={CHOICES}
        texts={sideNames}
        chosen={choice}
        choose={(name) => setChoices({ ...choices, choice: name })}
      />
      <h2>{text.banners}</h2>
      <Choice
        kind="duel-choice"
        label={text.banners}
        names={BANNER_NAMES}
        texts={text.bannerRounds}
        chosen={`${banners}`}
        choose={(name) => setChoices({ ...choices, banners: Number(name) as Choices['banners'] })}
      />
      <button type="button" class="button button-primary" onClick={() => start(choices)}>
        {text.start}
      </button>
    </section>
  );
}

/** What stands next to the board about the banners. */
function bannersText({ duel, record }: Game): { text: string; now: boolean } {
  const { player, banners } = record;
  const { round, held } = duel.position;
  const own = BANNERS[player];
  const theirs = BANNERS[otherSide(player)];
  if (round >= banners) {
    const values = { own, theirs, ownHeld: held[player], theirsHeld: held[otherSide(player)], hold: HOLD };
    return { text: fmt(c2.bannersNow, values), now: held[0] + held[1] > 0 };
  }
  const left = banners - round;
  return left <= BANNERS_SOON
    ? { text: fmt(c2.bannersSoon, { left: roundsText(left), own, theirs }), now: true }
    : { text: fmt(c2.bannersLater, { n: banners, own, theirs }), now: false };
}

/** A warning about the count, when there is a reason for one. */
function countText({ duel, record }: Game): string | undefined {
  if (duel.end) return undefined;
  const who = countWinner(duel.position) === record.player ? c2.leader.you : c2.leader.bot;
  if (timesSeen(duel) === REPEATS - 1) return fmt(c2.repeated, { who });
  const left = LAST_ROUND - duel.position.round + 1;
  return left <= COUNT_SOON ? fmt(c2.countSoon, { left: roundsText(left), who }) : undefined;
}

function deedText({ deed, skipped, record }: Game): string {
  if (!deed) return '';
  const parts = [
    fmt(c2.deed, {
      who: deed.side === record.player ? c2.you : c2.bot,
      piece: small(pieceName(deed.piece)),
      from: nameOf(deed.from),
      to: nameOf(deed.to),
    }),
  ];
  if (deed.taken) parts.push(fmt(c2.taken, { piece: small(pieceName(deed.taken)), price: PRICE[deed.taken] ?? 0 }));
  if (deed.died) parts.push(fmt(c2.spines, { piece: small(pieceName(deed.piece)) }));
  if (skipped !== undefined) parts.push(skipped === record.player ? c2.skipped.you : c2.skipped.bot);
  return parts.join(' ');
}

function endText({ duel, record }: Game): string {
  const { end, position } = duel;
  if (!end) return '';
  const { player } = record;
  const values = {
    round: end.round,
    square: BANNERS[end.winner],
    hold: HOLD,
    own: position.spoils[player],
    theirs: position.spoils[otherSide(player)],
  };
  if (end.kind !== 'count') return fmt(c2.ends[end.kind], values);
  const words = fmt(c2.ends.count[end.by ?? 'rounds'], values);
  return position.spoils[0] === position.spoils[1] ? `${words} ${c2.equal}` : words;
}

function marksOf({ duel, record }: Game, touched: number | undefined): Map<string, string> {
  const marks = new Map<string, string>(BUSHES.map((name) => [name, 'bush']));
  const mark = (name: string, classes: string) => marks.set(name, `${marks.get(name) ?? ''} ${classes}`.trim());
  const { player, banners } = record;
  const { round, held, board } = duel.position;
  if (round >= banners - BANNERS_SOON) {
    for (const side of [0, 1] as const) {
      const state = round < banners ? 'banner-coming' : `held-${held[side]}`;
      mark(BANNERS[side], `banner banner-${side === player ? 'own' : 'bot'} ${state}`);
    }
  }
  const piece = touched === undefined ? 0 : (board[touched] ?? 0);
  if (touched !== undefined && piece !== 0 && (piece > 0 ? 0 : 1) !== player) {
    for (const square of reachOf(duel.position, touched)) mark(nameOf(square), 'reach');
  }
  return marks;
}

/** The card of the piece that was touched. */
function PieceInfo({ duel, touched }: { duel: Duel; touched: number }) {
  const piece = duel.position.board[touched] ?? 0;
  const kind = Math.abs(piece);
  if (kind === 0) return null;
  const models =
    kind === JOKER
      ? jokerModels(duel.position.board, touched, piece > 0 ? 0 : 1).map(
          (model) => `${small(pieceName(model.kind))} ${nameOf(model.square)}`,
        )
      : undefined;
  return (
    <>
      <strong>
        {pieceName(kind)}
        {PRICE[kind] ? `, ${fmt(c2.price, { n: PRICE[kind] ?? 0 })}` : ''}.
      </strong>{' '}
      {c2.pieceHelp[kind]}
      {models && ` ${models.length > 0 ? fmt(c2.copies, { models: models.join(', ') }) : c2.copiesNobody}`}
    </>
  );
}

interface PlayProps {
  game: Game;
  give: (order: Order) => void;
  giveUp: () => void;
  again: () => void;
}

function Play({ game, give, giveUp, again }: PlayProps) {
  const { record, duel } = game;
  const { player } = record;
  const rival = otherSide(player);
  const { position, end } = duel;
  const ownTurn = !end && position.side === player;

  const [touched, setTouched] = useState<number>();
  const [pending, setPending] = useState<Order[]>();
  const [syncKey, setSyncKey] = useState(0);
  const [asking, setAsking] = useState(false);
  const [failed, setFailed] = useState(false);
  const [tries, setTries] = useState(0);
  const bot = useRef<Bot>(undefined);

  useEffect(() => {
    setTouched(undefined);
    setPending(undefined);
  }, [position]);

  useEffect(() => () => bot.current?.stop(), []);

  // The bot's turn.
  useEffect(() => {
    if (end || position.side === player) return;
    let alive = true;
    setFailed(false);
    bot.current ??= new Bot();
    const question = { banners: record.banners, orders: [...duel.orders], level: record.level, seed: record.seed };
    const pause = new Promise((done) => setTimeout(done, PAUSE_MS));
    Promise.all([bot.current.ask(question), pause]).then(
      ([order]) => alive && give(order),
      () => alive && setFailed(true),
    );
    return () => {
      alive = false;
    };
  }, [record.id, duel, tries]);

  const onMove = (from: string, to: string) => {
    const orders = legalOrders(position).filter(
      (order) => orderFrom(order) === squareOf(from) && orderTo(order) === squareOf(to),
    );
    const [first] = orders;
    if (first === undefined) setSyncKey((key) => key + 1);
    else if (orderPromotion(first)) setPending(orders);
    else give(makeOrder(squareOf(from), squareOf(to)));
  };

  const marks = useMemo(() => marksOf(game, touched), [game, touched]);
  const check = !end && inCheck(position);
  const status = end
    ? end.winner === player
      ? c2.won
      : c2.lost
    : ownTurn
      ? check
        ? c2.yourCheck
        : c2.yourTurn
      : failed
        ? c2.botFailed
        : check
          ? `${c2.botCheck}. ${c2.botThinks}`
          : c2.botThinks;
  const banners = bannersText(game);
  const count = countText(game);
  const row = (side: Side, name: string) => (
    <div class="duel-row" data-row={side === player ? 'you' : 'bot'}>
      <span>{fmt(c2.player, { name, color: c2.colors[side] ?? '' })}</span>
      <strong>{fmt(c2.spoils, { n: position.spoils[side] })}</strong>
    </div>
  );

  return (
    <>
      <div class="duel-row">
        <p class="duel-turn" role="status">
          {status}
        </p>
        <span class="duel-round">{fmt(c2.round, { n: roundOf(duel), last: LAST_ROUND })}</span>
      </div>
      {row(rival, c2.setup.levels[record.level])}
      <DuelBoard
        position={position}
        player={player}
        active={ownTurn}
        last={duel.orders.at(-1)}
        marks={marks}
        syncKey={syncKey}
        onMove={onMove}
        onTouch={(square) => setTouched(squareOf(square))}
      />
      {row(player, c2.you)}
      <p class={`duel-words duel-banners${banners.now ? ' duel-now' : ''}`}>{banners.text}</p>
      <p class="duel-words duel-info">
        {count && (
          <>
            <strong>{count}</strong>{' '}
          </>
        )}
        {touched !== undefined && position.board[touched] ? (
          <PieceInfo duel={duel} touched={touched} />
        ) : (
          deedText(game) || c2.hint
        )}
      </p>
      <div class="duel-panels">
        {failed && (
          <button type="button" class="button button-primary" onClick={() => setTries(tries + 1)}>
            {c2.retry}
          </button>
        )}
        {end ? (
          <section class="panel duel-result">
            <h2>{status}</h2>
            <p>{endText(game)}</p>
            <button type="button" class="button button-primary" onClick={again}>
              {c2.newGame}
            </button>
          </section>
        ) : asking ? (
          <div class="confirm" role="alertdialog" aria-label={c2.resign}>
            <p>{c2.resignAsk}</p>
            <div class="panel-actions">
              <button type="button" class="button" onClick={() => setAsking(false)}>
                {c2.resignNo}
              </button>
              <button type="button" class="button" onClick={giveUp}>
                {c2.resignYes}
              </button>
            </div>
          </div>
        ) : (
          <button type="button" class="button" onClick={() => setAsking(true)}>
            {c2.resign}
          </button>
        )}
      </div>
      {pending && (
        <div class="overlay" role="dialog" aria-modal="true" aria-label={c2.promotion}>
          <div class="dialog">
            <p class="dialog-title">{c2.promotion}</p>
            <div class="duel-promotion">
              {pending.map((order) => {
                const kind = orderPromotion(order);
                return (
                  <button key={order} type="button" class="promotion-button" onClick={() => give(order)}>
                    <span class="duel-icon" style={{ backgroundImage: pieceImage(kind, player) }} aria-hidden="true" />
                    {pieceName(kind)}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              class="button button-quiet"
              onClick={() => {
                setPending(undefined);
                setSyncKey((key) => key + 1);
              }}
            >
              {c2.cancel}
            </button>
          </div>
        </div>
      )}
    </>
  );
}

/** What was heard of an order: the sounds of the trainer, under its two switches. */
function sound({ deed, duel, record }: Game): void {
  if (!deed) return;
  const capture = deed.taken > 0;
  const mate = duel.end?.kind === 'mate';
  moveFeedback(
    { sound: mate ? 'mate' : deed.check ? 'check' : capture ? 'capture' : 'move', capture },
    deed.side === record.player,
  );
  if (duel.end && !mate) endFeedback();
}

/** The hidden mode, stage 1: a prototype of the duel (docs/CHESS2.md, section 8). */
export function Chess2Screen() {
  const [loaded, setLoaded] = useState(false);
  const [game, setGame] = useState<Game>();
  const [journal, setJournal] = useState<JournalEntry[]>([]);
  const [unsaved, setUnsaved] = useState(false);
  const [unreadable, setUnreadable] = useState(false);
  /** What was chosen for the last game is offered for the next one. */
  const choices = useRef<Choices>({ level: 2, choice: 'lot', banners: 30 });
  /** The state that was put last. An order given to an older one comes too late: the player has resigned. */
  const latest = useRef<Game>(undefined);

  useEffect(() => {
    let alive = true;
    loadDuel().then(
      (found) => {
        if (!alive) return;
        const read = found.game === undefined ? undefined : readRecord(found.game);
        if (read) {
          const { record, duel } = read;
          choices.current = record;
          latest.current = { record, duel, deed: lastDeed(record), skipped: undefined };
          setGame(latest.current);
        }
        setUnreadable(found.game !== undefined && !read);
        setJournal(found.journal);
        setLoaded(true);
      },
      () => {
        if (!alive) return;
        setUnsaved(true);
        setLoaded(true);
      },
    );
    return () => {
      alive = false;
    };
  }, []);

  /** Shows the new state of the game and saves it; a game that has ended goes into the journal. */
  const put = (next: Game) => {
    latest.current = next;
    setGame(next);
    const entry = next.duel.end && entryOf(next.record, next.duel, Date.now());
    if (entry) setJournal((entries) => [...entries.filter(({ id }) => id !== entry.id), entry]);
    saveDuel(next.record, entry).then(
      () => setUnsaved(false),
      () => setUnsaved(true),
    );
  };

  const start = (chosen: Choices) => {
    choices.current = chosen;
    setUnreadable(false);
    const record = newRecord(chosen, Date.now(), Math.random);
    put({ record, duel: newDuel(record.banners), deed: undefined, skipped: undefined });
  };

  const give = (order: Order) => {
    if (!game || game !== latest.current) return;
    const { duel, record } = game;
    const next = play(duel, order);
    const mover = duel.position.side;
    const state: Game = {
      record: withOrder(record, order),
      duel: next,
      deed: deedOf(duel.position, order, next.position),
      skipped: !next.end && next.position.side === mover ? otherSide(mover) : undefined,
    };
    sound(state);
    put(state);
  };

  const giveUp = () => {
    if (!game || game !== latest.current) return;
    const record = { ...game.record, resigned: true };
    put({ ...game, record, duel: resign(game.duel, record.player), skipped: undefined });
    endFeedback();
  };

  return (
    <div class="screen duel-screen">
      {unsaved && (
        <p class="duel-words" role="alert">
          {c2.notSaved}
        </p>
      )}
      {!loaded ? (
        <p class="hint-text" role="status">
          {c2.loading}
        </p>
      ) : game ? (
        <Play key={game.record.id} game={game} give={give} giveUp={giveUp} again={() => setGame(undefined)} />
      ) : (
        <div class="duel-panels">
          <h1 class="screen-title">{c2.title}</h1>
          <p class="hint-text">{unreadable ? c2.lostRecord : c2.intro}</p>
          <Setup first={choices.current} start={start} />
          <a class="button" href={routeHref({ name: 'chess2Sea' })}>
            {c2.toSea}
          </a>
        </div>
      )}
      {loaded && (
        <div class="duel-panels">
          <Rules banners={game?.record.banners} />
          <Journal entries={journal} />
        </div>
      )}
    </div>
  );
}

/** The last order of a game that was read from the storage. */
function lastDeed(record: GameRecord): Deed | undefined {
  const orders = ordersOf(record.orders);
  const last = orders.pop();
  if (last === undefined) return undefined;
  const text = record.orders.split(' ').slice(0, -1).join(' ');
  const before = readRecord({ ...record, orders: text, resigned: false })?.duel;
  return before && deedOf(before.position, last, play(before, last).position);
}

