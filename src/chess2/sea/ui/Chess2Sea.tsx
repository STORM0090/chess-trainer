import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { fmt } from '../../../i18n';
import { sea } from '../../../i18n/chess2-sea.ru';
import { routeHref } from '../../../router';
import { Choice } from '../../../ui/Choice';
import { endFeedback, pickFeedback } from '../../../ui/feedback';
import { lazyScreen } from '../../../ui/lazy';
import { isFlat, keepFlat } from '../../sea3d/flat';
import { discreet, playOf } from '../../sea3d/timeline';
import { CLASSIC, isArmy, type Army } from '../army';
import { SeaBot } from '../ask';
import { SKILLS, type Skill } from '../bot';
import { shown, viewFor } from '../fog';
import { KNIGHT, KRAKEN, PAWN, PROMOTIONS, kindOf } from '../kinds';
import { kingCell, nameOf } from '../map';
import { attacks, isFarLeap, isInCheck, reach } from '../moves';
import { END, countWinner, giveUp, isSafe, landingsOf, ordersOf, play, type Order } from '../play';
import { entryOf, newRecord, readRecord, startOf, withOrders, type SeaChoices, type SeaEntry, type SeaRecord } from '../record';
import { DAWN, LAST_ROUND, ORDERS, SIEGE, passengersOf, pieceAt, type Happening, type Piece, type State } from '../state';
import { loadSea, saveArmy, saveSea } from '../store';
import { ArmyCount, ArmyPick } from './ArmyPick';
import { Journal, Rules } from './Papers';
import { Omen } from './Omen';
import type { MarkKind, Marked } from './marks';
import { SeaBoard } from './SeaBoard';
import { signUrl } from './signs';
import { heard } from './sounds';
import { cardOf, groundText, newsOf, pieceName, raidText, sightedText } from './words';
import './sea.css';

const SeaBoard3d = lazyScreen(() => import('../../sea3d/Chess2Board3d').then((file) => file.SeaBoard3d));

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
type Aim = { kind: 'use'; ability: number } | { kind: 'land'; passenger: number } | { kind: 'promote'; to: number };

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
  /** The map from above, drawn with signs, instead of the one in 3D. */
  flat: boolean;
  turnOver: (flat: boolean) => void;
  give: (one: Order) => void;
  surrender: () => void;
  again: () => void;
  failed: boolean;
  retry: () => void;
}

function Battle({ game, flat, turnOver, give, surrender, again, failed, retry }: BattleProps) {
  const { state, happened, news } = game;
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
    if (cell !== touched && pieceAt(view, cell)?.owner === 0) pickFeedback();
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
      {flat ? (
        <SeaBoard view={view} marks={marks} happened={happened} attention={attention} onTap={onTap} turnOver={() => turnOver(false)} />
      ) : (
        <SeaBoard3d view={view} marks={marks} happened={happened} attention={attention} onTap={onTap} turnOver={() => turnOver(true)} />
      )}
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
              (touched !== undefined && groundText(view, touched)) || news.join(' ') || (flat ? sea.hint : sea.deep.hint)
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

/** Chess 2 on the big sea map: another prototype next to the duel (docs/CHESS2.md, section 11). */
export function Chess2Sea() {
  const [loaded, setLoaded] = useState(false);
  const [game, setGame] = useState<Game>();
  const [journal, setJournal] = useState<SeaEntry[]>([]);
  const [unsaved, setUnsaved] = useState(false);
  const [unreadable, setUnreadable] = useState(false);
  const [failed, setFailed] = useState(false);
  const [tries, setTries] = useState(0);
  const [flat, setFlat] = useState(isFlat);
  const [choices, setChoices] = useState<SeaChoices>({ skill: 2, beast: false, army: CLASSIC });
  /** The state that was put last: an order given to an older one comes too late. */
  const latest = useRef<Game>(undefined);
  const bot = useRef<SeaBot>(undefined);
  const since = useRef(Date.now());
  /** When what was played last on the board in 3D has come to its end. */
  const playedUntil = useRef(0);
  const isDeep = useRef(!flat);
  isDeep.current = !flat;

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
        } else if (isArmy(found.army)) setChoices((now) => ({ ...now, army: found.army as Army }));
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
    const [old, view] = [viewFor(state, 0), viewFor(after, 0)];
    const happened = discreet(shown(state, after, 0), old, view);
    const own = state.side === 0;
    const words = newsOf(happened, view);
    const sighted = sightedText(old, view);
    // The news of the bot's turn stay until the player's next order.
    const fresh = own || state.left === ORDERS;
    const now = Date.now();
    const spent = own ? Math.min(LONGEST_THOUGHT_MS, now - since.current) : 0;
    since.current = now;
    // In 3D a blow takes its time: it is heard when it is seen, and the next order waits for its end.
    const { long, bang } = isDeep.current && !window.matchMedia('(prefers-reduced-motion: reduce)').matches ? playOf(happened, old, view, state.map.terrain) : { long: 0, bang: 0 };
    playedUntil.current = now + long;
    if (bang > 0) setTimeout(() => heard(happened, after, own), bang);
    else heard(happened, after, own);
    put({
      record: withOrders(record, [one], spent),
      state: after,
      happened,
      news: [...(fresh ? [] : before.news), ...words, ...(sighted ? [sighted] : [])].slice(-4),
    });
    return happened.length > 0;
  };

  /** Until the last order was seen to its end. */
  const pause = () => Math.max(PAUSE_MS, playedUntil.current - Date.now() + 160);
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
      const [answer] = await Promise.all([ask.ask({ start: { seed, army, beast }, orders, skill }), wait(pause())]);
      let noticed = false;
      for (const one of answer) {
        const now = latest.current;
        if (!alive || !now || now.state.end) return;
        if (!advance(now, one)) continue;
        noticed = true;
        if (!latest.current?.state.end) await wait(pause());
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
    saveArmy([...fresh.army]).catch(() => undefined);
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
        <Battle
          key={game.record.id}
          game={game}
          flat={flat}
          turnOver={(next) => {
            setFlat(next);
            keepFlat(next);
          }}
          give={give}
          surrender={surrender}
          again={() => setGame(undefined)}
          failed={failed}
          retry={() => setTries(tries + 1)}
        />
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
