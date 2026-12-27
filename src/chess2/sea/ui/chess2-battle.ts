// (The builder names the shared files of Chess 2 after this one: only what begins with "chess2" stays out of the files
// that are installed with the trainer, and "npm run check:size" fails when something slips through.)
//
// A battle that goes on: every order of the player and of the bot, what is heard and said, and how long it stays on the
// screen. Where the battle is kept, the screen says that shows it.

import { useEffect, useRef, useState } from 'preact/hooks';
import { sea } from '../../../i18n/chess2-sea.ru';
import { endFeedback } from '../../../ui/feedback';
import { discreet, playOf } from '../../sea3d/timeline';
import { SeaBot } from '../ask';
import { shown, viewFor } from '../fog';
import { giveUp, play, type Order } from '../play';
import { beginningOf, botOf, startOf, withOrders, type AnyRecord } from '../record';
import { ORDERS, type Happening, type State } from '../state';
import { heard } from './sounds';
import { newsOf, sightedText } from './words';

/** How long an order of the bot stays before the next one, when the player can see it. */
const PAUSE_MS = 620;
/** A longer silence is not thinking: the phone was put away. */
const LONGEST_THOUGHT_MS = 120_000;

export interface Game<Kept extends AnyRecord = AnyRecord> {
  record: Kept;
  /** The whole truth. Nothing but `play` and the view of the player is taken from it. */
  state: State;
  happened: Happening[];
  /** What was seen in this turn. */
  news: string[];
}

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

/** `keep` stores the battle after every order. */
export function useBattle<Kept extends AnyRecord>(keep: (record: Kept, state: State) => Promise<void>) {
  const [game, setGame] = useState<Game<Kept>>();
  const [unsaved, setUnsaved] = useState(false);
  const [failed, setFailed] = useState(false);
  const [tries, setTries] = useState(0);
  /** The state that was put last: an order given to an older one comes too late. */
  const latest = useRef<Game<Kept>>(undefined);
  const bot = useRef<SeaBot>(undefined);
  const since = useRef(Date.now());
  /** When what was played last on the board has come to its end. */
  const playedUntil = useRef(0);

  useEffect(() => () => bot.current?.stop(), []);

  /** Shows the new state of the battle and saves it. */
  const put = (next: Game<Kept>) => {
    latest.current = next;
    setGame(next);
    keep(next.record, next.state).then(
      () => setUnsaved(false),
      () => setUnsaved(true),
    );
  };

  /** One order of either side. True when the player has noticed something. */
  const advance = (before: Game<Kept>, one: Order): boolean => {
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
    // A blow takes its time: it is heard when it is seen, and the next order waits for its end.
    const { long, bang } = !window.matchMedia('(prefers-reduced-motion: reduce)').matches ? playOf(happened, old, view, state.map.terrain) : { long: 0, bang: 0 };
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
    const think = async (ask: SeaBot) => {
      const [answer] = await Promise.all([ask.ask({ start: beginningOf(asked.record), orders: asked.record.orders, who: botOf(asked.record) }), wait(pause())]);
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

  return {
    game,
    failed,
    unsaved,
    /** There is no storage. */
    noStorage: () => setUnsaved(true),
    begin: (record: Kept) => {
      since.current = Date.now();
      put({ record, state: startOf(beginningOf(record)), happened: [], news: [] });
    },
    /** A battle from the storage goes on. */
    resume: (found: Pick<Game<Kept>, 'record' | 'state'>) => {
      latest.current = { ...found, happened: [], news: [] };
      setGame(latest.current);
    },
    leave: () => setGame(undefined),
    retry: () => setTries(tries + 1),
    give: (one: Order) => {
      if (game && game === latest.current && game.state.side === 0 && !game.state.end) advance(game, one);
    },
    surrender: () => {
      if (!game || game !== latest.current) return;
      put({ ...game, record: { ...game.record, resigned: true }, state: giveUp(game.state, 0), happened: [] });
      endFeedback();
    },
  };
}
