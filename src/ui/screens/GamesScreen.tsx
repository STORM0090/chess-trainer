import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import {
  gameChoices,
  gamesOf,
  likelyPlayer,
  MAX_PGN_CHARS,
  mineGame,
  ownEntry,
  playerNames,
  readGames,
  type OwnExercise,
  type PlayerGame,
  type PlayerName,
  type ReadGame,
  type Side,
} from '../../core/own-games';
import { isClean } from '../../core/progress';
import { compilePuzzle } from '../../core/puzzle-model';
import { duePuzzleIds, isPuzzleDue } from '../../core/tactics';
import { browserAnalyse } from '../../engine/bot-analyse';
import { fmt, plural, t } from '../../i18n';
import { routeHref } from '../../router';
import { withScreenOn } from '../../platform/wake-lock';
import {
  addOwnExercises,
  appNow,
  clearOwnExercises,
  getStore,
  recordPuzzle,
  removeOwnExercise,
  useStore,
} from '../../storage/store';
import { openReview } from '../report/review-state';
import { LineDrill, type DrillResult } from '../drill/LineDrill';
import { PuzzleHead } from '../puzzle/PuzzleParts';
import { EngineNotice, useEngine } from './PlayScreen';

/** More games than this in one go would keep the phone busy for minutes. */
const MAX_GAMES = 20;
/** Names offered when it is not clear who the player is. */
const MAX_NAMES = 6;
/** Games of the list to choose from that are shown at once. */
const LIST_STEP = 30;

/** What one run did, and where the next one goes on. */
interface RunResult {
  games: number;
  added: number;
  known: number;
  removed: number;
  refused: number;
  end: 'finished' | 'stopped' | 'failed';
  /** The player's games of the whole text; the names are not among them. */
  queue: PlayerGame[];
  next: number;
}

type Stage =
  | { step: 'input'; problem?: 'unreadable' | 'tooBig' }
  | { step: 'reading'; done: number; total: number }
  | { step: 'read'; games: ReadGame[]; skipped: number; names: PlayerName[]; choosing?: boolean }
  | { step: 'running'; game: number; games: number; done: number; total: number; stopping: boolean }
  | { step: 'done'; result: RunResult };

/**
 * The games that were read last, for the way back from a review to the list. In memory only,
 * until other games are read or the player leaves the list.
 */
let kept: { stage: Extract<Stage, { step: 'read' }>; who: string } | undefined;

/** Import of the player's own games and the list of exercises made from them. */
export function GamesScreen() {
  const { data } = useStore();
  const [engine, retry] = useEngine();
  const [text, setText] = useState('');
  const [stage, setStage] = useState<Stage>(() => kept?.stage ?? { step: 'input' });
  /** The key of a name from the games, or a colour when the games have no names. */
  const [who, setWho] = useState(() => kept?.who);
  const [listed, setListed] = useState(LIST_STEP);
  const [confirmClear, setConfirmClear] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const alive = useRef(true);
  const stop = useRef(false);
  useEffect(() => {
    alive.current = true;
    kept = undefined;
    return () => {
      alive.current = false;
    };
  }, []);

  const now = appNow();
  const exercises = Object.values(data.own);
  const due = duePuzzleIds(data.puzzles, now).filter((id) => Object.hasOwn(data.own, id)).length;
  const running = stage.step === 'running';

  const read = async (source: string) => {
    if (source.length > MAX_PGN_CHARS) return setStage({ step: 'input', problem: 'tooBig' });
    setStage({ step: 'reading', done: 0, total: 0 });
    const found = await readGames(source, {
      onProgress: (done, total) => setStage({ step: 'reading', done, total }),
      isAlive: () => alive.current,
    });
    if (!found || !alive.current) return;
    const names = playerNames(found.games);
    setWho(likelyPlayer(names, found.games.length));
    setStage({ step: 'read', ...found, names });
  };

  const readFile = async (file: File) => {
    // Checked before reading: a huge file would fill the memory of the phone first.
    if (file.size > MAX_PGN_CHARS) return setStage({ step: 'input', problem: 'tooBig' });
    let source: string;
    try {
      source = await file.text();
    } catch {
      if (alive.current) setStage({ step: 'input', problem: 'unreadable' });
      return;
    }
    if (alive.current) await read(source);
  };

  /** Analyses the next games of the queue. What a game gives is saved before the next one starts. */
  const run = async (queue: PlayerGame[], from: number) => {
    // The names are not needed any more.
    setText('');
    setWho(undefined);
    setConfirmClear(false);
    stop.current = false;
    const to = Math.min(queue.length, from + MAX_GAMES);
    const result: RunResult = { games: 0, added: 0, known: 0, removed: 0, refused: 0, end: 'finished', queue, next: from };
    try {
      for (const [index, game] of queue.slice(from, to).entries()) {
        const show = (done: number, total: number) =>
          setStage({ step: 'running', game: index + 1, games: to - from, done, total, stopping: stop.current });
        show(0, 0);
        const found = await mineGame(
          game.moves,
          game.side,
          browserAnalyse,
          appNow(),
          undefined,
          show,
          () => alive.current && !stop.current,
        );
        const saved = addOwnExercises(found);
        result.games++;
        result.next++;
        result.added += saved.added;
        result.known += saved.known;
        result.removed += saved.removed;
        result.refused += saved.refused;
      }
    } catch {
      result.end = stop.current ? 'stopped' : 'failed';
    }
    if (alive.current) setStage({ step: 'done', result });
  };

  const queue = stage.step === 'read' ? queueOf(stage.games, stage.names, who) : [];
  const choices =
    stage.step === 'read' && stage.choosing && who !== undefined ? gameChoices(stage.games, who, stage.names.length === 0) : [];
  const askStop = () => {
    stop.current = true;
    setStage((current) => (current.step === 'running' ? { ...current, stopping: true } : current));
  };

  return (
    <div class="screen list-screen">
      <h1 class="screen-title">{t.games.screenTitle}</h1>
      <p class="hint">{t.games.intro}</p>

      <section class="panel">
        <h2 class="panel-title">{t.games.listTitle}</h2>
        <p>
          {exercises.length === 0
            ? t.games.listEmpty
            : fmt(t.games.listCount, { n: exercises.length, exercises: plural(exercises.length, t.plural.exercise), due })}
        </p>
        {/* Not during a run: the way to the practice would end it. */}
        {exercises.length > 0 && !running && (
          <div class="panel-actions">
            <a class="button button-primary" href={routeHref({ name: 'gamesPractice' })}>
              {t.games.practise}
            </a>
            {confirmClear ? (
              <>
                <button
                  type="button"
                  class="button"
                  onClick={() => {
                    clearOwnExercises();
                    setConfirmClear(false);
                  }}
                >
                  {t.games.clearYes}
                </button>
                <button type="button" class="button" onClick={() => setConfirmClear(false)}>
                  {t.progress.knownNo}
                </button>
              </>
            ) : (
              <button type="button" class="button button-quiet" onClick={() => setConfirmClear(true)}>
                {t.games.clear}
              </button>
            )}
          </div>
        )}
      </section>

      <section class="panel">
        <h2 class="panel-title">{t.games.importTitle}</h2>
        <EngineNotice state={engine} retry={retry} />
        {stage.step === 'done' && <RunSummary result={stage.result} onNext={() => void withScreenOn(() => run(stage.result.queue, stage.result.next))} />}
        {(stage.step === 'input' || stage.step === 'done') && (
          <>
            <p class="hint-text">{t.games.importHelp}</p>
            <textarea
              class="pgn-input"
              rows={6}
              value={text}
              placeholder={t.games.placeholder}
              aria-label={t.games.importTitle}
              onInput={(event) => setText(event.currentTarget.value)}
            />
            <input
              ref={fileInput}
              class="visually-hidden"
              type="file"
              aria-label={t.games.chooseFile}
              onChange={(event) => {
                const file = event.currentTarget.files?.[0];
                if (file) void readFile(file);
                event.currentTarget.value = '';
              }}
            />
            <div class="panel-actions">
              <button type="button" class="button button-primary" disabled={text.trim() === ''} onClick={() => void read(text)}>
                {t.games.read}
              </button>
              <button type="button" class="button" onClick={() => fileInput.current?.click()}>
                {t.games.chooseFile}
              </button>
            </div>
          </>
        )}
        {stage.step === 'reading' && <p>{fmt(t.games.reading, { done: stage.done, total: stage.total })}</p>}
        <div aria-live="polite">
          {stage.step === 'input' && stage.problem && <p class="verdict verdict-bad">{t.games[stage.problem]}</p>}
          {stage.step === 'read' && stage.games.length === 0 && (
            <>
              <p class="verdict verdict-bad">{t.games.noGames}</p>
              <button type="button" class="button" onClick={() => setStage({ step: 'input' })}>
                {t.games.back}
              </button>
            </>
          )}
          {stage.step === 'read' && stage.games.length > 0 && !stage.choosing && (
            <>
              <p>
                {fmt(t.games.readCount, { n: stage.games.length })}{' '}
                {stage.skipped > 0 && fmt(t.games.skipped, { n: stage.skipped })}
              </p>
              <p class="hint-text">{stage.names.length > 0 ? t.games.whoName : t.games.whoColour}</p>
              <div class="choice" role="radiogroup" aria-label={t.games.who}>
                {optionsOf(stage.names, stage.games.length).map(({ key, label }) => (
                  <button
                    key={key}
                    type="button"
                    role="radio"
                    aria-checked={who === key}
                    class={`button player-name${who === key ? ' button-chosen' : ''}`}
                    onClick={() => setWho(key)}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <p class="hint-text">
                {who === undefined ? t.games.chooseFirst : fmt(t.games.willRead, { n: queue.length })}{' '}
                {queue.length > MAX_GAMES &&
                  fmt(stage.games.some((game) => game.date !== '') ? t.games.batchNewest : t.games.batchInOrder, { max: MAX_GAMES })}
              </p>
              <div class="panel-actions">
                <button
                  type="button"
                  class="button button-primary"
                  disabled={engine !== 'ready' || queue.length === 0}
                  onClick={() => void withScreenOn(() => run(queue, 0))}
                >
                  {t.games.find}
                </button>
                <button
                  type="button"
                  class="button"
                  disabled={queue.length === 0}
                  onClick={() => {
                    setListed(LIST_STEP);
                    setStage({ ...stage, choosing: true });
                  }}
                >
                  {t.games.reviewOne}
                </button>
                <button type="button" class="button" onClick={() => setStage({ step: 'input' })}>
                  {t.games.back}
                </button>
              </div>
            </>
          )}
          {stage.step === 'running' && <p>{fmt(t.games.running, { game: stage.game, games: stage.games })}</p>}
        </div>
        {stage.step === 'read' && stage.choosing && who !== undefined && (
          <>
            <p class="hint-text">{t.games.chooseGame}</p>
            <ul class="line-list">
              {choices.slice(0, listed).map(({ moves, side, opponent, date }, index) => (
                <li key={index}>
                  <a
                    class="line-button"
                    href={routeHref({ name: 'report' })}
                    onClick={() => {
                      kept = { stage, who };
                      openReview(moves, side, { kind: 'games' });
                    }}
                  >
                    <span class="line-button-text">
                      <span class="line-button-title player-line">{opponent || t.games.noName}</span>
                      <span class="line-button-move">
                        <span class={`side-dot side-dot-${side}`} aria-hidden="true" />
                        {[t.learn.playAs[side], date].filter(Boolean).join(', ')}
                      </span>
                    </span>
                    <span class="line-button-result">
                      {fmt(t.games.gameLength, { n: Math.ceil(moves.length / 2), moves: plural(Math.ceil(moves.length / 2), t.plural.move) })}
                    </span>
                  </a>
                </li>
              ))}
            </ul>
            {choices.length > listed && (
              <button type="button" class="button" onClick={() => setListed(listed + LIST_STEP)}>
                {fmt(t.games.moreGames, { n: choices.length - listed })}
              </button>
            )}
            <button type="button" class="button" onClick={() => setStage({ ...stage, choosing: false })}>
              {t.games.back}
            </button>
          </>
        )}
        {stage.step === 'running' && (
          <>
            {/* Outside the live region: a screen reader would read every move. */}
            <p>{stage.total === 0 ? '\u00a0' : fmt(t.games.runningMoves, { done: stage.done, total: stage.total })}</p>
            <p class="hint-text">{t.games.runningHelp}</p>
            <button type="button" class="button" disabled={stage.stopping} onClick={askStop}>
              {stage.stopping ? t.games.stopping : t.games.stop}
            </button>
          </>
        )}
      </section>

      <p class="hint-text">{t.games.privacy}</p>
      <a class="button button-quiet" href={routeHref({ name: 'more' })}>
        {t.more.back}
      </a>
    </div>
  );
}

/** Who the player may be: the names of the games, or the two colours when there are none. */
function optionsOf(names: PlayerName[], total: number): { key: string; label: string }[] {
  if (names.length === 0) {
    return (['white', 'black'] as const).map((side) => ({ key: side, label: t.play.side[side] }));
  }
  if (total === 1) return names.map(({ key, name }) => ({ key, label: name }));
  return names.slice(0, MAX_NAMES).map(({ key, name, games }) => ({ key, label: fmt(t.games.whoCount, { name, n: games, total }) }));
}

/** The games to analyse for the chosen player, without the names. */
function queueOf(games: ReadGame[], names: PlayerName[], who: string | undefined): PlayerGame[] {
  if (who === undefined) return [];
  if (names.length === 0) return games.map(({ moves }) => ({ moves, side: who as Side }));
  return gamesOf(games, who);
}

function RunSummary({ result, onNext }: { result: RunResult; onNext: () => void }) {
  const left = result.queue.length - result.next;
  return (
    <div role="status">
      {result.end === 'failed' && <p class="verdict verdict-bad">{t.games.failed}</p>}
      <p class={result.end === 'failed' ? undefined : 'verdict verdict-ok'}>
        {fmt(t.games.done, { games: result.games, added: result.added })}{' '}
        {result.known > 0 && `${fmt(t.games.known, { n: result.known })} `}
        {result.removed > 0 && `${fmt(t.games.removedBefore, { n: result.removed })} `}
        {result.refused > 0 && fmt(t.games.full, { n: result.refused })}
      </p>
      {left > 0 && (
        <>
          <p>{fmt(t.games.left, { n: left })}</p>
          <button type="button" class="button button-primary" onClick={onNext}>
            {fmt(t.games.nextBatch, { n: Math.min(left, MAX_GAMES) })}
          </button>
        </>
      )}
    </div>
  );
}

/** The next exercise to show: one that is due (the longest waiting first), else the one tried longest ago. */
function chooseOwn(exclude?: string): OwnExercise | undefined {
  const { data } = getStore();
  const now = appNow();
  const all = Object.values(data.own).filter((exercise) => exercise.id !== exclude);
  const dueId = duePuzzleIds(data.puzzles, now).find((id) => Object.hasOwn(data.own, id) && id !== exclude);
  if (dueId !== undefined) return data.own[dueId];
  return [...all].sort((a, b) => (data.puzzles[a.id]?.lastAt ?? 0) - (data.puzzles[b.id]?.lastAt ?? 0))[0];
}

/** Practice of the exercises from own games, one after another. */
export function GamesPracticeScreen() {
  const [exercise, setExercise] = useState(() => chooseOwn());
  const [run, setRun] = useState(0);
  const [result, setResult] = useState<DrillResult>();
  const [wasDue, setWasDue] = useState(false);
  const puzzle = useMemo(() => exercise && compilePuzzle(ownEntry(exercise)), [exercise]);
  const listHref = routeHref({ name: 'games' });

  if (!exercise || !puzzle) {
    return (
      <div class="screen list-screen">
        <h1 class="screen-title">{t.games.screenTitle}</h1>
        <p class="hint">{Object.keys(getStore().data.own).length === 0 ? t.games.listEmpty : t.games.noMore}</p>
        <a class="button button-primary" href={listHref}>
          {t.games.toList}
        </a>
      </div>
    );
  }

  const finish = (drill: DrillResult) => {
    setWasDue(isPuzzleDue(getStore().data.puzzles[exercise.id], appNow()));
    setResult(drill);
    recordPuzzle(exercise.id, 0, drill, false);
  };
  const next = (remove = false) => {
    const upcoming = chooseOwn(exercise.id);
    if (remove) removeOwnExercise(exercise.id);
    setExercise(upcoming);
    setRun((current) => current + 1);
    setResult(undefined);
  };
  const clean = result !== undefined && isClean(result);

  return (
    <div class="screen board-screen learn-screen" data-puzzle={exercise.id}>
      <PuzzleHead title={t.games.practiceTitle} puzzle={puzzle}>
        <p class="trap-meta">{t.puzzles.test.goal}</p>
      </PuzzleHead>
      <LineDrill key={run} trap={puzzle} line={puzzle.line} startPly={0} doneStatus={t.puzzles.done} onDone={finish}>
        <section class="panel" aria-live="polite">
          <p class={clean ? 'verdict verdict-ok' : 'verdict'}>
            {clean ? t.puzzles.clean : fmt(t.learn.stats, { errors: result?.errors ?? 0, hints: result?.hints ?? 0 })}
          </p>
          <p>{fmt(t.games.played, { san: exercise.played })}</p>
          {!wasDue && <p class="hint-text">{t.games.notDue}</p>}
          <div class="panel-actions">
            <button type="button" class="button button-primary" onClick={() => next()}>
              {t.puzzles.next}
            </button>
            <a class="button" href={listHref}>
              {t.games.toList}
            </a>
          </div>
          <button type="button" class="button button-quiet" onClick={() => next(true)}>
            {t.games.remove}
          </button>
          <p class="hint-text">{t.games.source}</p>
        </section>
      </LineDrill>
    </div>
  );
}
