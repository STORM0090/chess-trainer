import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { fmt } from '../../../i18n';
import { sea } from '../../../i18n/chess2-sea.ru';
import { routeHref } from '../../../router';
import { Choice } from '../../../ui/Choice';
import { endFeedback, pickFeedback } from '../../../ui/feedback';
import { READY, isArmy } from '../army';
import { SeaBot } from '../ask';
import { SKILLS, type Skill } from '../bot';
import { shown, viewFor } from '../fog';
import { CATAPULT, KNIGHT, KRAKEN, kindOf } from '../kinds';
import { nameOf } from '../map';
import { attacks, isInCheck, reach } from '../moves';
import { END, campOrders, countWinner, giveUp, isSafe, landingsOf, ordersOf, play, type Order } from '../play';
import { bribeOf, ransomOf } from '../pirates';
import { entryOf, newRecord, readRecord, startOf, withOrders, type SeaChoices, type SeaEntry, type SeaRecord } from '../record';
import { DAWN, LAST_ROUND, ORDERS, SIEGE, passengersOf, pieceAt, type Happening, type Piece, type State } from '../state';
import { loadSea, saveArmy, saveSea } from '../store';
import { ArmyCount, ArmyPick } from './ArmyPick';
import { Journal, Rules } from './Papers';
import { Omen } from './Omen';
import { SeaBoard } from './SeaBoard';
import { Shop } from './Shop';
import type { Marked } from './scene';
import { heard } from './sounds';
import { cardOf, coinsText, groundText, newsOf, pieceName, raidText, sightedText } from './words';
import './sea.css';

/** How long an order of the bot stays before the next one, when the player can see it. */
const PAUSE_MS = 620;
/** A longer silence is not thinking: the phone was put away. */
const LONGEST_THOUGHT_MS = 120_000;
/** Rounds before the dawn and before the count in which they are spoken of. */
const SOON = 5;

interface Game {
  record: SeaRecord;
  /** The whole truth. Nothing but `play` and the view of the player is taken from it. */
  state: State;
  happened: Happening[];
  /** What was seen in this turn. */
  news: string[];
}

/** What the next touch of the map is for, apart from choosing a piece. */
type Aim = { kind: 'use'; load?: number } | { kind: 'land'; passenger: number } | { kind: 'hire'; hired: number };

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));
const names = SKILLS.map(String) as string[];
const TRUMPS = ['none', 'kraken'] as const;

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

interface BattleProps {
  game: Game;
  give: (one: Order) => void;
  surrender: () => void;
  again: () => void;
  failed: boolean;
  retry: () => void;
}

function Battle({ game, give, surrender, again, failed, retry }: BattleProps) {
  const { state, happened, news } = game;
  const view = useMemo(() => viewFor(state, 0), [state]);
  const [touched, setTouched] = useState<number>();
  const [aim, setAim] = useState<Aim>();
  const [asking, setAsking] = useState(false);
  const [shopping, setShopping] = useState(false);
  // The kraken is out of the water: the big card, also after the app was opened again.
  const [omen, setOmen] = useState(() => Boolean(view.beast?.marks.length));
  const looks = useRef(0);
  const [attention, setAttention] = useState<{ cell: number; n: number }>();

  const { end } = state;
  const ownTurn = !end && state.side === 0;
  const check = ownTurn && isInCheck(view, 0);
  const piece = touched === undefined ? undefined : pieceAt(view, touched);
  const orders = useMemo(() => (piece ? ordersFor(view, piece) : []), [view, piece]);

  // The setup is longer than the screen: the battle begins at its top.
  useEffect(() => window.scrollTo(0, 0), []);

  // A piece that has acted is let go; what happens out of sight is looked at.
  useEffect(() => {
    setAim(undefined);
    if (state.side === 0 && happened.some(({ what, owner }) => what !== 'refused' && owner === 0)) setTouched(undefined);
    const loud = happened.find(({ what, owner }) => ['hit', 'sink', 'raid', 'surface', 'strike', 'boom'].includes(what) && (owner === 0 || what !== 'hit'));
    if (loud) setAttention({ cell: loud.at, n: ++looks.current });
    if (happened.some(({ what }) => what === 'surface')) setOmen(true);
  }, [state]);

  const camp = useMemo(() => (ownTurn ? campOrders(view) : []), [view, ownTurn]);

  const targets = useMemo((): { one: Order; mark: Marked }[] => {
    const mark = (one: Order, cell: number, kind: Marked['kind']) => ({ one, mark: { cell, kind } });
    if (aim?.kind === 'use') {
      const uses = orders.filter((one) => one.do === 'use');
      // A catapult is told first whom to throw, then where.
      if (piece?.kind === CATAPULT && aim.load === undefined) return uses.filter((one, i) => uses.findIndex(({ n }) => n === one.n) === i).map((one) => mark(one, one.n, 'use'));
      return uses.filter(({ n }) => aim.load === undefined || n === aim.load).map((one) => mark(one, one.to, 'use'));
    }
    if (aim?.kind === 'land') return orders.filter((one) => one.do === 'land' && one.n === aim.passenger).map((one) => mark(one, one.to, 'use'));
    if (aim?.kind === 'hire') return camp.filter((one) => one.do === 'hire' && one.n === aim.hired).map((one) => mark(one, one.to, 'use'));
    return orders
      .filter((one) => one.do === 'go')
      .map((one) => {
        const other = pieceAt(view, one.to);
        // An own ship next to it: the piece goes on board.
        return mark(one, one.to, other ? (other.owner === 0 ? 'use' : 'hit') : view.seen[0][one.to] ? 'go' : 'maybe');
      });
  }, [view, orders, aim, piece, camp]);

  const marks = useMemo((): Marked[] => {
    const last = happened.find(({ what, owner }) => what === 'go' && owner !== 0);
    return [
      ...(last ? [{ cell: last.at, kind: 'last' as const }] : []),
      ...(touched !== undefined && piece ? [{ cell: touched, kind: 'chosen' as const }] : []),
      ...(piece && piece.owner !== 0 ? threatsOf(view, piece).map((cell) => ({ cell, kind: 'foe' as const })) : []),
      ...targets.map(({ mark }) => mark),
    ];
  }, [view, touched, piece, targets]);

  const onTap = (cell: number) => {
    const target = targets.find(({ mark }) => mark.cell === cell);
    if (target && ownTurn) {
      if (aim?.kind === 'use' && piece?.kind === CATAPULT && aim.load === undefined) return setAim({ kind: 'use', load: target.one.n });
      return give(target.one);
    }
    setAim(undefined);
    if (cell !== touched && pieceAt(view, cell)?.owner === 0) pickFeedback();
    setTouched(cell === touched ? undefined : cell);
  };

  const endTurn = () => {
    setTouched(undefined);
    give(END);
  };

  const card = piece && cardOf(view, piece);
  const canUse = orders.some((one) => one.do === 'use');
  const landing = piece ? passengersOf(view, piece).filter(({ id }) => orders.some((one) => one.do === 'land' && one.n === id)) : [];
  const hint = !aim
    ? undefined
    : aim.kind === 'use'
      ? piece?.kind === CATAPULT && aim.load !== undefined
        ? sea.throwHint
        : sea.useHint[piece?.kind ?? 0]
      : aim.kind === 'land'
        ? fmt(sea.landHint, { name: pieceName(view.pieces[aim.passenger]?.kind ?? KNIGHT).toLowerCase() })
        : fmt(sea.shop.where, { name: pieceName(aim.hired).toLowerCase() });

  const hire = (kind: number) => {
    const place = camp.find((one) => one.do === 'hire' && one.n === kind);
    if (!place) return;
    setShopping(false);
    setTouched(undefined);
    setAim({ kind: 'hire', hired: kind });
    setAttention({ cell: place.to, n: ++looks.current });
  };
  const closeOmen = () => {
    setOmen(false);
    // Straight to the place: the answer is given there.
    if (view.beast) setAttention({ cell: view.beast.at, n: ++looks.current });
  };
  const deals = camp.filter((one) => one.do === 'pay' || one.do === 'set');

  const warnings: string[] = [];
  if (!end) {
    if (view.beast?.marks.length) warnings.push(fmt(sea.kraken.soon, { cell: nameOf(view.beast.at) }));
    const raid = raidText(view);
    if (raid) warnings.push(raid);
    if (view.siege[1] > 0) warnings.push(fmt(sea.siegeFoe, { n: view.siege[1], last: SIEGE }));
    if (view.siege[0] > 0) warnings.push(fmt(sea.siegeOwn, { n: view.siege[0], last: SIEGE }));
    if (view.round < DAWN && view.round >= DAWN - SOON) warnings.push(fmt(sea.dawnSoon, { n: DAWN }));
    if (view.round > LAST_ROUND - 2 * SOON) warnings.push(fmt(sea.countSoon, { last: LAST_ROUND, who: countWinner(view) === 0 ? sea.leader.you : sea.leader.bot }));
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
        <span class="sea-count">{fmt(sea.round, { n: view.round, last: LAST_ROUND })}</span>
        <span class="sea-count">{fmt(sea.spoils, { own: view.spoils[0], theirs: view.spoils[1] })}</span>
      </div>
      <SeaBoard view={view} marks={marks} happened={happened} attention={attention} onTap={onTap}>
        <span class="sea-coins" role="img" aria-label={coinsText(view.coins[0])}>
          <i /> {view.coins[0]}
        </span>
      </SeaBoard>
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
            <button type="button" class="button button-primary" onClick={again}>
              {sea.again}
            </button>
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
        ) : shopping ? (
          <Shop view={view} camp={camp} hire={hire} close={() => setShopping(false)} />
        ) : (
          <div class="sea-buttons">
            {aim ? (
              <button type="button" class="button" onClick={() => setAim(undefined)}>
                {sea.cancel}
              </button>
            ) : (
              <>
                {canUse && piece && (
                  <button type="button" class="button button-primary" onClick={() => setAim({ kind: 'use' })}>
                    {sea.use[piece.kind]}
                  </button>
                )}
                {landing.map(({ id, kind }) => (
                  <button key={id} type="button" class="button button-primary" onClick={() => setAim({ kind: 'land', passenger: id })}>
                    {fmt(sea.land, { name: pieceName(kind).toLowerCase() })}
                  </button>
                ))}
              </>
            )}
            {!aim &&
              deals.map((one) => (
                <button key={one.do} type="button" class="button" onClick={() => give(one)}>
                  {fmt(sea.raid[one.do as 'pay' | 'set'], { coins: coinsText((one.do === 'pay' ? ransomOf : bribeOf)(view, 0)) })}
                </button>
              ))}
            {!aim && ownTurn && !check && view.trade && (
              <button type="button" class="button" onClick={() => setShopping(true)}>
                {sea.shop.open}
              </button>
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

/** Chess 2 on the big sea map: another prototype next to the duel (docs/CHESS2.md, section 11). */
export function Chess2Sea() {
  const [loaded, setLoaded] = useState(false);
  const [game, setGame] = useState<Game>();
  const [journal, setJournal] = useState<SeaEntry[]>([]);
  const [unsaved, setUnsaved] = useState(false);
  const [unreadable, setUnreadable] = useState(false);
  const [failed, setFailed] = useState(false);
  const [tries, setTries] = useState(0);
  const [choices, setChoices] = useState<SeaChoices>({ skill: 2, beast: false, army: [...READY.even] });
  /** The state that was put last: an order given to an older one comes too late. */
  const latest = useRef<Game>(undefined);
  const bot = useRef<SeaBot>(undefined);
  const since = useRef(Date.now());

  useEffect(() => {
    let alive = true;
    loadSea().then(
      (found) => {
        if (!alive) return;
        const read = found.game === undefined ? undefined : readRecord(found.game);
        if (read) {
          latest.current = { ...read, happened: [], news: [] };
          setGame(latest.current);
          setChoices({ skill: read.record.skill, beast: read.record.beast, army: read.record.army });
        } else if (found.army && isArmy(found.army)) setChoices((now) => ({ ...now, army: found.army as number[] }));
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
      bot.current?.stop();
    };
  }, []);

  /** Shows the new state of the battle and saves it; one that has ended goes into the journal. */
  const put = (next: Game) => {
    latest.current = next;
    setGame(next);
    const entry = next.state.end && entryOf(next.record, next.state, Date.now());
    if (entry) setJournal((entries) => [...entries.filter(({ id }) => id !== entry.id), entry]);
    saveSea(next.record, entry).then(
      () => setUnsaved(false),
      () => setUnsaved(true),
    );
  };

  /** One order of either side. True when the player has noticed something. */
  const advance = (before: Game, one: Order): boolean => {
    const { record, state } = before;
    const after = play(state, one);
    const happened = shown(state, after, 0);
    const view = viewFor(after, 0);
    const own = state.side === 0;
    const words = newsOf(happened, view, own);
    const sighted = sightedText(viewFor(state, 0), view);
    // The news of the bot's turn stay until the player's next order.
    const fresh = own || state.left === ORDERS;
    const now = Date.now();
    const spent = own ? Math.min(LONGEST_THOUGHT_MS, now - since.current) : 0;
    since.current = now;
    heard(happened, after, own);
    put({
      record: withOrders(record, [one], spent),
      state: after,
      happened,
      news: [...(fresh ? [] : before.news), ...words, ...(sighted ? [sighted] : [])].slice(-4),
    });
    return happened.length > 0;
  };

  const { state, record } = game ?? {};
  const turn = state && !state.end && state.side === 1 ? `${record?.id} ${state.round}` : undefined;
  useEffect(() => {
    const asked = latest.current;
    if (!turn || !asked) return;
    let alive = true;
    setFailed(false);
    bot.current ??= new SeaBot();
    const { seed, army, beast, orders, skill } = asked.record;
    const think = async (ask: SeaBot) => {
      const [answer] = await Promise.all([ask.ask({ start: { seed, army, beast }, orders, skill }), wait(PAUSE_MS)]);
      let noticed = false;
      for (const one of answer) {
        const now = latest.current;
        if (!alive || !now || now.state.end) return;
        if (!advance(now, one)) continue;
        noticed = true;
        if (!latest.current?.state.end) await wait(PAUSE_MS);
      }
      const quiet = latest.current;
      if (alive && quiet && !quiet.state.end && quiet.news.length === 0) put({ ...quiet, news: [noticed ? sea.nothingNew : sea.quiet] });
    };
    think(bot.current).catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, [turn, tries]);

  const start = () => {
    setUnreadable(false);
    since.current = Date.now();
    const fresh = newRecord(choices, Date.now(), Math.random);
    // For the next visit; without it the battle goes on all the same.
    saveArmy(fresh.army).catch(() => undefined);
    put({ record: fresh, state: startOf(fresh), happened: [], news: [] });
  };
  const give = (one: Order) => {
    if (game && game === latest.current && game.state.side === 0 && !game.state.end) advance(game, one);
  };
  const surrender = () => {
    if (!game || game !== latest.current) return;
    put({ ...game, record: { ...game.record, resigned: true }, state: giveUp(game.state, 0), happened: [] });
    endFeedback();
  };

  return (
    <div class={`screen sea-screen${game ? ' sea-playing' : ''}`}>
      {unsaved && (
        <p class="sea-words" role="alert">
          {sea.notSaved}
        </p>
      )}
      {!loaded ? (
        <p class="hint-text" role="status">
          {sea.loading}
        </p>
      ) : game ? (
        <Battle key={game.record.id} game={game} give={give} surrender={surrender} again={() => setGame(undefined)} failed={failed} retry={() => setTries(tries + 1)} />
      ) : (
        <div class="duel-panels">
          <h1 class="screen-title">{sea.title}</h1>
          <p class="hint-text">{unreadable ? sea.lostRecord : sea.intro}</p>
          <section class="panel">
            <h2>{sea.setup.skill}</h2>
            <Choice
              kind="duel-choice"
              label={sea.setup.skill}
              names={names}
              texts={sea.setup.skills as Record<string, string>}
              chosen={`${choices.skill}`}
              choose={(name) => setChoices({ ...choices, skill: Number(name) as Skill })}
            />
            <p class="hint-text">{sea.setup.skillHelp[choices.skill]}</p>
          </section>
          <section class="panel">
            <h2>{sea.setup.trump}</h2>
            <Choice
              kind="duel-choice sea-ready"
              label={sea.setup.trump}
              names={TRUMPS}
              texts={sea.setup.trumps}
              chosen={choices.beast ? 'kraken' : 'none'}
              choose={(name) => setChoices({ ...choices, beast: name === 'kraken' })}
            />
            <p class="hint-text">{sea.setup.trumpHelp[choices.beast ? 'kraken' : 'none']}</p>
          </section>
          <ArmyPick army={choices.army} choose={(army) => setChoices({ ...choices, army })} />
          <div class="sea-start">
            <ArmyCount army={choices.army} />
            <button type="button" class="button button-primary" disabled={!isArmy(choices.army)} onClick={start}>
              {sea.setup.start}
            </button>
          </div>
          <a class="button" href={routeHref({ name: 'chess2World' })}>
            {sea.toWorld}
          </a>
          <a class="button" href={routeHref({ name: 'chess2' })}>
            {sea.toDuel}
          </a>
        </div>
      )}
      {loaded && (
        <div class="duel-panels">
          <Rules />
          <Journal entries={journal} />
        </div>
      )}
    </div>
  );
}
