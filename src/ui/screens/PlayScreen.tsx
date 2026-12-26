import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { Chess, type Square } from 'chess.js';
import { BOT_LEVELS, botLevel } from '../../../shared/bot/levels.ts';
import { chooseMove, paramsFor } from '../../../shared/bot/policy.ts';
import { bookMoves, gameEnd, insideTrapLines, resultFor, takeBackPlies, type GameEnd } from '../../core/bot-game';
import { isPromotionMove, lastMoveSquares, legalDests, turnColor, type Dests, type PromotionPiece } from '../../core/chess-helpers';
import { botMoment, botThinkingTime, FREE_PLIES, newClocks, switchClocks, TIME_RULES, timeLeft, timeOut, type Clocks } from '../../core/clock';
import { hasPlayed } from '../../core/daily';
import { TIME_CONTROLS, type TimeControl } from '../../core/progress';
import { stormPiece, totalOf } from '../../core/storm';
import type { CompiledTrap } from '../../core/trap-model';
import { browserAnalyse, engineRuns, MOVE_TIME_LIMIT_MS, warmUpEngine } from '../../engine/bot-analyse';
import { fmt, t } from '../../i18n';
import { withScreenOn } from '../../platform/wake-lock';
import { routeHref } from '../../router';
import { recordBotGame, recordStorm, updateSettings, useStore } from '../../storage/store';
import { GameBoard } from '../board/GameBoard';
import { PromotionPicker } from '../board/PromotionPicker';
import { endFeedback } from '../feedback';
import { ClockFace } from '../play/ClockFace';
import { useHint } from '../play/useHint';
import { useTrack, type Track } from '../play/useTrack';
import { openReview } from '../report/review-state';
import { stormName, stormNameInside } from '../storm-name';
import { useSnow } from '../winter/useSnow';
import { WithTrap } from '../trap/WithTrap';

type Side = 'white' | 'black';
const NO_DESTS: Dests = new Map();
/** Without a clock the bot never answers faster than this: the player should see their own move land. */
const BOT_MIN_DELAY_MS = 650;

export type EngineState = 'loading' | 'ready' | 'failed';

export function useEngine(): [EngineState, () => void] {
  const [state, setState] = useState<EngineState>(() => (engineRuns() ? 'ready' : 'loading'));
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let alive = true;
    warmUpEngine().then(
      () => alive && setState('ready'),
      () => alive && setState('failed'),
    );
    return () => {
      alive = false;
    };
  }, [attempt]);
  const retry = () => {
    setState('loading');
    setAttempt((current) => current + 1);
  };
  return [state, retry];
}

/**
 * What the start of the engine does. A line that was shown stays when the engine is ready: without it
 * everything below jumps up, and a tap at that moment lands on the wrong button.
 */
export function EngineNotice({ state, retry }: { state: EngineState; retry: () => void }) {
  const shown = useRef(false);
  if (state !== 'ready') shown.current = true;
  if (!shown.current) return null;
  return (
    <section class="panel" role="status">
      <p class={state === 'failed' ? 'verdict verdict-bad' : 'hint-text'}>
        {{ loading: t.play.engineLoading, ready: t.play.engineReady, failed: t.play.engineFailed }[state]}
      </p>
      {state === 'failed' && (
        <button type="button" class="button" onClick={retry}>
          {t.play.retry}
        </button>
      )}
    </section>
  );
}

/** Choose a level and a side, then play. */
export function PlayScreen() {
  const { data } = useStore();
  const [engine, retry] = useEngine();
  const [level, setLevel] = useState(() => data.settings.botLevel);
  const [side, setSide] = useState<Side | 'random'>('white');
  const control = data.settings.timeControl;
  const [game, setGame] = useState<{ side: Side; level: number; control: TimeControl; key: number }>();
  const draw = (): Side => (side === 'random' ? (Math.random() < 0.5 ? 'white' : 'black') : side);

  if (game) {
    return (
      <Game
        key={game.key}
        side={game.side}
        level={game.level}
        control={game.control}
        trap={undefined}
        // "Случайно" draws the colour again for every game.
        onAgain={(next) => setGame({ ...game, side: draw(), level: next, key: game.key + 1 })}
      />
    );
  }

  const offered = data.settings.botLevel;
  return (
    <div class="screen list-screen">
      <h1 class="screen-title">{t.play.title}</h1>
      <EngineNotice state={engine} retry={retry} />
      <section class="panel">
        <h2 class="panel-title">{t.play.levelTitle}</h2>
        <div class="stepper">
          <button type="button" class="button" disabled={level <= 1} onClick={() => setLevel(level - 1)} aria-label={t.play.levelDown}>
            −
          </button>
          <p class="stepper-value" aria-live="polite">
            {fmt(t.play.level, { n: level, total: BOT_LEVELS.length })}
          </p>
          <button
            type="button"
            class="button"
            disabled={level >= BOT_LEVELS.length}
            onClick={() => setLevel(level + 1)}
            aria-label={t.play.levelUp}
          >
            +
          </button>
        </div>
        <p class="hint-text">
          {level === offered ? t.play.levelOffered : fmt(t.play.levelOther, { n: offered })} {t.play.levelHelp}
        </p>
      </section>
      <section class="panel">
        <h2 class="panel-title">{t.play.sideTitle}</h2>
        <div class="choice" role="radiogroup" aria-label={t.play.sideTitle}>
          {(['white', 'black', 'random'] as const).map((choice) => (
            <button
              key={choice}
              type="button"
              role="radio"
              aria-checked={side === choice}
              class={`button${side === choice ? ' button-chosen' : ''}`}
              onClick={() => setSide(choice)}
            >
              {t.play.side[choice]}
            </button>
          ))}
        </div>
      </section>
      <section class="panel">
        <h2 class="panel-title">{t.play.clockTitle}</h2>
        <div class="choice" role="radiogroup" aria-label={t.play.clockTitle}>
          {TIME_CONTROLS.map((choice) => (
            <button
              key={choice}
              type="button"
              role="radio"
              aria-checked={control === choice}
              class={`button${control === choice ? ' button-chosen' : ''}`}
              onClick={() => updateSettings({ timeControl: choice })}
            >
              {t.play.clock[choice]}
            </button>
          ))}
        </div>
        <p class="hint-text">{t.play.clockHelp[control]}</p>
      </section>
      <ChecklistToggle />
      <button
        type="button"
        class="button button-primary"
        disabled={engine !== 'ready'}
        onClick={() => setGame({ side: draw(), level, control, key: 1 })}
      >
        {t.play.start}
      </button>
      <p class="hint-text">{t.play.trapHint}</p>
      <StormPanel />
    </div>
  );
}

/** Which piece counts its captures. */
function StormPanel() {
  const { storm } = useStore().data;
  const { active } = storm;
  return (
    <section class="panel">
      <h2 class="panel-title">{t.storm.title}</h2>
      <p>{active ? fmt(t.storm.now, { piece: stormNameInside(active), total: totalOf(stormPiece(storm, active)) }) : t.storm.nobody}</p>
      <a class="button" href={routeHref({ name: 'pieces' })}>
        {active ? t.storm.change : t.storm.choose}
      </a>
    </section>
  );
}

function ChecklistToggle() {
  const { data } = useStore();
  const on = data.settings.shvuChecklist;
  return (
    <section class="panel">
      <label class="toggle">
        <input type="checkbox" checked={on} onChange={(event) => updateSettings({ shvuChecklist: event.currentTarget.checked })} />
        <span>{t.play.checklistToggle}</span>
      </label>
      <p class="hint-text">{t.play.checklistHelp}</p>
    </section>
  );
}

/** Practice of one trap: the bot opens along the lines of the trap, then plays by itself. */
export function PlayTrapScreen({ id }: { id: string }) {
  return <WithTrap id={id}>{(trap) => <TrapPractice trap={trap} />}</WithTrap>;
}

function TrapPractice({ trap }: { trap: CompiledTrap }) {
  const { data } = useStore();
  const [engine, retry] = useEngine();
  const [key, setKey] = useState(0);
  const [level, setLevel] = useState(() => data.settings.botLevel);
  if (engine !== 'ready' && key === 0) {
    return (
      <div class="screen list-screen">
        <h1 class="screen-title">{trap.file.title}</h1>
        <EngineNotice state={engine} retry={retry} />
      </div>
    );
  }
  return (
    <Game
      key={key}
      side={trap.side}
      level={level}
      control="none"
      trap={trap}
      onAgain={(next) => {
        setLevel(next);
        setKey((current) => current + 1);
      }}
    />
  );
}

interface GameProps {
  side: Side;
  level: number;
  control: TimeControl;
  trap: CompiledTrap | undefined;
  /** Starts another game at the given level. */
  onAgain: (level: number) => void;
}

function Game({ side, level, control, trap, onAgain }: GameProps) {
  const { data } = useStore();
  const chessRef = useRef<Chess | undefined>(undefined);
  chessRef.current ??= new Chess();
  const chess = chessRef.current;
  const rules = TIME_RULES[control];
  const bot: Side = side === 'white' ? 'black' : 'white';
  /** Changed together with the position; a refresh follows every change. */
  const [firstClocks] = useState(() => newClocks(control));
  const clocksRef = useRef<Clocks | undefined>(firstClocks);
  const [, setRevision] = useState(0);
  const [syncKey, setSyncKey] = useState(0);
  const [thinking, setThinking] = useState(false);
  /** An end that is not on the board: a resignation or a fallen flag. */
  const [stopped, setStopped] = useState<GameEnd>();
  /** A take-back or a hint was used: the game says nothing about the level. */
  const [helped, setHelped] = useState(false);
  const [pendingPromotion, setPendingPromotion] = useState<{ from: Square; to: Square }>();
  /** The ply at which the player confirmed the checklist. */
  const [checkedAt, setCheckedAt] = useState(-1);
  /** Ply at which the game left the lines of the trap; undefined while inside them. */
  const [leftBookAt, setLeftBookAt] = useState<number>();
  const [botFailed, setBotFailed] = useState(false);
  const [recorded, setRecorded] = useState<Recorded>();

  const refresh = () => setRevision((revision) => revision + 1);
  const history = chess.history();
  const ply = history.length;
  const end = stopped ?? gameEnd(chess);
  const playerToMove = !end && turnColor(chess) === side;
  const checklist = rules.checklist && data.settings.shvuChecklist && playerToMove && checkedAt !== ply;
  const canMove = playerToMove && !thinking && !checklist && !pendingPromotion;
  const premove = rules.premove && !end;
  const hint = useHint(chess, trap, () => setHelped(true));

  /** A move was made at the moment `at`: the other clock runs, or none when the game is over. */
  const pressClock = (at: number) => {
    if (!clocksRef.current) return;
    const next = chess.history().length >= FREE_PLIES && !gameEnd(chess) ? turnColor(chess) : undefined;
    clocksRef.current = switchClocks(clocksRef.current, next, at);
  };
  /** The game ends off the board: the clocks stop, and a move half made goes back. */
  const stopGame = (how: GameEnd, at: number) => {
    if (clocksRef.current) clocksRef.current = switchClocks(clocksRef.current, undefined, at);
    setPendingPromotion(undefined);
    setThinking(false);
    setStopped(how);
    setSyncKey((key) => key + 1);
  };

  // A long think must not be cut short by the screen going dark.
  useEffect(() => {
    if (!clocksRef.current || end) return;
    let release: (() => void) | undefined;
    void withScreenOn(() => new Promise<void>((resolve) => (release = resolve)));
    return () => release?.();
  }, [end === undefined]);

  // The bot's move.
  useEffect(() => {
    if (end || turnColor(chess) === side || botFailed) return;
    // The board has just played a move made ahead: this position is gone, the bot thinks about the next one.
    if (chess.history().length !== ply) return;
    let alive = true;
    setThinking(true);
    const started = Date.now();
    const fen = chess.fen();
    // After a failure of the engine the clocks stood still.
    if (clocksRef.current && !clocksRef.current.running && ply >= FREE_PLIES) {
      clocksRef.current = switchClocks(clocksRef.current, bot, started);
    }
    const clocks = clocksRef.current;
    const since = clocks?.running ? clocks.since : started;
    const left = clocks?.running ? timeLeft(clocks, bot, since) : undefined;
    let wasHidden = document.hidden;
    const onVisibility = () => {
      wasHidden ||= document.hidden;
    };
    document.addEventListener('visibilitychange', onVisibility);
    // With seconds left the bot does not search longer than it has.
    const analyse: typeof browserAnalyse = (position, options) =>
      browserAnalyse(position, { ...options, movetime: Math.max(50, Math.min(MOVE_TIME_LIMIT_MS, left ?? Infinity)) });
    (async () => {
      let uci: string | undefined;
      let san: string | undefined;
      const book = trap ? bookMoves(trap, chess.history()) : [];
      if (book.length > 0) {
        san = book[Math.min(Math.floor(Math.random() * book.length), book.length - 1)];
      } else {
        const choice = await chooseMove(fen, paramsFor(botLevel(level).strength), analyse, Math.random);
        uci = choice.uci;
      }
      const searched = Date.now() - since;
      const plan =
        control === 'none'
          ? BOT_MIN_DELAY_MS
          : botThinkingTime({ chess, ply, to: uci?.slice(2, 4), takenOn: takenOn(chess) }, control, left ?? Infinity, Math.random);
      const moment = botMoment({ since, left, plan, searched, wasHidden, searchLimit: MOVE_TIME_LIMIT_MS });
      const wait = moment.at - Date.now();
      if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
      if (!alive || chess.fen() !== fen) return;
      if (moment.flag) return stopGame(timeOut(chess, bot), moment.at);
      if (san) chess.move(san);
      else if (uci) chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
      pressClock(moment.at);
      if (trap && leftBookAt === undefined && !insideTrapLines(trap, chess.history())) setLeftBookAt(chess.history().length);
      setThinking(false);
      setSyncKey((key) => key + 1);
      refresh();
    })().catch(() => {
      if (!alive) return;
      // The failure is not the bot's: its clock goes back to the start of the turn and waits.
      if (clocksRef.current) clocksRef.current = { ...clocksRef.current, running: undefined };
      setThinking(false);
      setBotFailed(true);
    });
    return () => {
      alive = false;
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [ply, end === undefined, botFailed]);

  // Practice of a trap does not count: there the bot loses pieces by the book.
  const track = useTrack(chess, side, trap === undefined);

  // The result is recorded once, when the game ends.
  useEffect(() => {
    if (!end || recorded) return;
    // A mate was heard with its move. A draw comes with a move too: first the move, then the end.
    if (end.kind !== 'mate') setTimeout(endFeedback, end.kind === 'resign' ? 0 : 300);
    const result = resultFor(end, side);
    // A trap game does not move the level: in the book the bot plays the trap's mistakes
    // whatever its level, so a win there says little about the bot's own play. The same goes for
    // bullet and for a game with a hint or a take-back.
    const rated = trap === undefined && rules.rated && !helped;
    const next = recordBotGame(level, result, rated);
    if (track) recordStorm(track.start, track.captures.map(({ kind }) => kind));
    const why = trap ? t.play.trapNoLevel : !rules.rated ? t.play.bulletNoLevel : t.play.helpNoLevel;
    setRecorded(rated ? { result, next } : { result, next: trap ? next : level, unrated: why });
  }, [end === undefined]);

  const loseOnTime = (at: number) => stopGame(timeOut(chess, side), at);

  const play = (from: Square, to: Square, promotion?: PromotionPiece) => {
    const now = Date.now();
    if (clocksRef.current && timeLeft(clocksRef.current, side, now) <= 0) return loseOnTime(now);
    try {
      chess.move({ from, to, promotion });
      pressClock(now);
    } catch {
      // The board offers only legal moves; if the two ever disagree, snap back.
    }
    if (trap && leftBookAt === undefined && !insideTrapLines(trap, chess.history())) setLeftBookAt(chess.history().length);
    setSyncKey((key) => key + 1);
    refresh();
  };

  const handleMove = (from: Square, to: Square, ahead: boolean) => {
    if (!canMove) return;
    // A pawn moved ahead becomes a queen: there is no time to ask.
    if (isPromotionMove(chess, from, to) && ahead) play(from, to, 'q');
    else if (isPromotionMove(chess, from, to)) setPendingPromotion({ from, to });
    else play(from, to);
  };

  const back = playerToMove && !pendingPromotion ? takeBackPlies(ply, side) : 0;
  const takeBack = () => {
    for (let undone = 0; undone < back; undone++) chess.undo();
    setHelped(true);
    setCheckedAt(-1);
    if (leftBookAt !== undefined && leftBookAt > chess.history().length) setLeftBookAt(undefined);
    setSyncKey((key) => key + 1);
    refresh();
  };

  const dests = useMemo(() => (canMove ? legalDests(chess) : NO_DESTS), [ply, canMove]);
  const snow = useSnow(chess);
  const status = end
    ? endText(end, side)
    : thinking
      ? t.play.botThinking
      : playerToMove
        ? chess.isCheck()
          ? t.play.yourMoveCheck
          : t.learn.yourMove
        : t.play.botThinking;

  const clocks = clocksRef.current;
  return (
    <div class={`screen board-screen learn-screen${clocks ? ' with-clocks' : ''}`}>
      <div class="trap-head">
        <h1 class="screen-title">{trap ? trap.file.title : t.play.title}</h1>
        <p class="trap-meta">
          <span class={`side-dot side-dot-${side}`} aria-hidden="true" />
          {t.learn.playAs[side]}. {fmt(t.play.level, { n: level, total: BOT_LEVELS.length })}
        </p>
        {trap && (
          <p class="trap-meta">{leftBookAt === undefined ? t.play.inBook : fmt(t.play.leftBook, { n: Math.floor((leftBookAt - 1) / 2) + 1 })}</p>
        )}
      </div>
      <p class={`status${end ? ' status-done' : ''}`} role="status">
        {status}
      </p>
      {clocks && <ClockFace clocks={clocks} side={bot} name={t.play.bot} />}
      <GameBoard
        fen={chess.fen()}
        orientation={side}
        turnColor={turnColor(chess)}
        movableColor={canMove || (premove && !playerToMove) ? side : undefined}
        dests={dests}
        lastMove={lastMoveSquares(chess)}
        inCheck={chess.isCheck()}
        syncKey={syncKey}
        onMove={handleMove}
        premove={premove}
        hint={end ? undefined : hint.shape}
        snow={snow}
        waiting={pendingPromotion}
        track={track}
        ply={ply}
        king={!end && !trap && hasPlayed(data.days) ? chess.findPiece({ type: 'k', color: side === 'white' ? 'w' : 'b' })[0] : undefined}
      >
        {clocks && <ClockFace clocks={clocks} side={side} name={t.play.you} onZero={() => loseOnTime(Date.now())} />}
      </GameBoard>
      <GameMoves history={history} />
      <div class="trap-body">
        {botFailed && (
          <section class="panel">
            <p class="verdict verdict-bad">{t.play.botFailed}</p>
            <button type="button" class="button" onClick={() => setBotFailed(false)}>
              {t.play.retry}
            </button>
          </section>
        )}
        {checklist && (
          <section class="panel checklist" aria-live="polite">
            <h2 class="panel-title">{t.play.checklistTitle}</h2>
            <ol class="checklist-items">
              {t.play.checklist.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ol>
            <button type="button" class="button button-primary" onClick={() => setCheckedAt(ply)}>
              {t.play.checklistDone}
            </button>
          </section>
        )}
        {!end && (
          <section class="panel">
            {rules.help && (
              <>
                <div class="panel-actions">
                  <button type="button" class="button" disabled={back === 0} onClick={takeBack}>
                    {t.play.takeBack}
                  </button>
                  <button
                    type="button"
                    class="button"
                    disabled={!canMove || hint.searching || hint.level === 2}
                    onClick={hint.next}
                  >
                    {hint.level === 0 ? t.learn.hintButton : t.play.hintMove}
                  </button>
                </div>
                <p class="hint-text game-hint" role="status">
                  {hint.searching
                    ? t.play.hintSearching
                    : hint.failed
                      ? t.play.hintFailed
                      : hint.level === 1
                        ? t.learn.hintPiece
                        : hint.level === 2
                          ? hint.promotion
                            ? fmt(t.learn.hintArrowPromotion, { piece: t.board.pieces[hint.promotion] })
                            : t.learn.hintArrow
                          : ''}
                </p>
              </>
            )}
            <button
              type="button"
              class="button button-quiet"
              onClick={() => stopGame({ kind: 'resign', winner: bot }, Date.now())}
            >
              {t.play.resign}
            </button>
          </section>
        )}
        {end && recorded && (
          <AfterGame history={history} side={side} level={level} recorded={recorded} trap={trap} track={track} onAgain={onAgain} />
        )}
      </div>
      {pendingPromotion && (
        <PromotionPicker
          color={side}
          onPick={(piece) => {
            const { from, to } = pendingPromotion;
            setPendingPromotion(undefined);
            play(from, to, piece);
          }}
          onCancel={() => {
            setPendingPromotion(undefined);
            setSyncKey((key) => key + 1);
          }}
        />
      )}
    </div>
  );
}

/** The square on which the last move took something. */
function takenOn(chess: Chess): Square | undefined {
  const last = chess.history({ verbose: true }).at(-1);
  return last?.captured ? last.to : undefined;
}

function endText(end: GameEnd, side: Side): string {
  if (end.kind === 'draw') return t.play.end.draw[end.reason];
  if (end.kind === 'resign') return t.play.end.resigned;
  if (end.kind === 'time') return end.winner === side ? t.play.end.botTime : t.play.end.youTime;
  return end.winner === side ? t.play.end.youMate : t.play.end.botMate;
}

/** Moves of the game with numbers, wrapping onto several rows. */
function GameMoves({ history }: { history: string[] }) {
  if (history.length === 0) return <p class="movelist movelist-empty">{t.traps.startPosition}</p>;
  return (
    <ol class="movelist">
      {history.map((san, index) => (
        <li key={index} class="movelist-item">
          {index % 2 === 0 && <span class="move-number">{index / 2 + 1}.</span>}
          <span class={`move${index === history.length - 1 ? ' move-current' : ''}`}>{san}</span>
        </li>
      ))}
    </ol>
  );
}

interface Recorded {
  result: 'win' | 'draw' | 'loss';
  /** The level of the next game. */
  next: number;
  /** Why the game does not move the level; undefined when it does. */
  unrated?: string;
}

function AfterGame({
  history,
  side,
  level,
  recorded,
  trap,
  track,
  onAgain,
}: {
  history: string[];
  side: Side;
  level: number;
  recorded: Recorded;
  trap: CompiledTrap | undefined;
  track: Track | undefined;
  onAgain: (level: number) => void;
}) {
  return (
    <section class="panel" aria-live="polite">
      <p class={recorded.result === 'win' ? 'verdict verdict-ok' : 'verdict'}>{t.play.result[recorded.result]}</p>
      <p>
        {recorded.unrated
          ? recorded.unrated
          : recorded.next > level
            ? fmt(t.play.nextUp, { n: recorded.next })
            : recorded.next < level
              ? fmt(t.play.nextDown, { n: recorded.next })
              : fmt(t.play.nextSame, { n: recorded.next })}
      </p>
      {track && (
        <p class="storm-after">
          <span class="storm-bolt" aria-hidden="true" />
          {fmt(track.captures.length ? t.storm.after : t.storm.afterNothing, {
            piece: stormName(track.start, side),
            n: track.captures.length,
            total: track.number,
          })}
        </p>
      )}
      <div class="panel-actions">
        <button type="button" class="button button-primary" onClick={() => onAgain(recorded.next)}>
          {t.play.again}
        </button>
        <a class="button" href={trap ? routeHref({ name: 'trap', id: trap.file.id }) : routeHref({ name: 'today' })}>
          {trap ? t.learn.toTrap : t.session.toToday}
        </a>
      </div>

      {history.length >= 2 && (
        <a
          class="button"
          href={routeHref({ name: 'report' })}
          onClick={() => openReview(history, side, trap ? { kind: 'trap', id: trap.file.id } : { kind: 'bot' })}
        >
          {t.play.reviewStart}
        </a>
      )}
    </section>
  );
}
