import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { Chess, type Square } from 'chess.js';
import { isPromotionMove, lastMoveSquares, legalDests, turnColor, type Dests, type PromotionPiece } from '../../core/chess-helpers';
import { ENDINGS, type Ending } from '../../../shared/endings.ts';
import { bestMove, defence, distance, endingState, movesToGoal, newEnding, prepareEnding } from '../../core/endings';
import { fmt, t } from '../../i18n';
import { routeHref } from '../../router';
import type { BoardHint } from '../board/Board';
import { GameBoard } from '../board/GameBoard';
import { PromotionPicker } from '../board/PromotionPicker';
import { endFeedback, wrongFeedback } from '../feedback';
import { Loading } from '../Loading';
import { GameMoves } from '../play/GameMoves';
import { useSnow } from '../winter/useSnow';

const NO_DESTS: Dests = new Map();
/** The player should see their own move land before Black answers. */
const ANSWER_MS = 500;

/** The three basic endings. */
export function EndingsScreen() {
  return (
    <div class="screen list-screen">
      <h1 class="screen-title">{t.endings.title}</h1>
      <p class="hint">{t.endings.intro}</p>
      <ul class="trap-list">
        {ENDINGS.map((ending) => (
          <li key={ending}>
            <a class="trap-card" href={routeHref({ name: 'ending', ending })}>
              <span class="trap-card-text">
                <span class="trap-card-title">{t.endings.name[ending]}</span>
                <span class="trap-card-meta theme-help">{t.endings.help[ending]}</span>
              </span>
            </a>
          </li>
        ))}
      </ul>
      <a class="button button-quiet" href={routeHref({ name: 'puzzles' })}>
        {t.endings.toPuzzles}
      </a>
    </div>
  );
}

/** One ending, position after position. */
export function EndingScreen({ ending }: { ending: Ending }) {
  const [ready, setReady] = useState(false);
  const [game, setGame] = useState({ fen: '', key: 0 });
  const another = () => setGame(({ key }) => ({ fen: newEnding(ending, Math.random), key: key + 1 }));

  // Solving the ending takes a moment on a phone: first the screen says so, then the work begins.
  useEffect(() => {
    const timer = setTimeout(() => {
      prepareEnding(ending);
      another();
      setReady(true);
    }, 50);
    return () => clearTimeout(timer);
  }, []);

  if (!ready) return <Loading failed={false} />;
  return (
    <EndingGame
      key={game.key}
      ending={ending}
      fen={game.fen}
      onAgain={() => setGame(({ fen, key }) => ({ fen, key: key + 1 }))}
      onAnother={another}
    />
  );
}

function EndingGame({ ending, fen, onAgain, onAnother }: { ending: Ending; fen: string; onAgain: () => void; onAnother: () => void }) {
  const chessRef = useRef<Chess | undefined>(undefined);
  chessRef.current ??= new Chess(fen);
  const chess = chessRef.current;
  const [, setRevision] = useState(0);
  const [syncKey, setSyncKey] = useState(0);
  const [pendingPromotion, setPendingPromotion] = useState<{ from: Square; to: Square }>();
  /** The hint belongs to one position: the piece first, then the move. */
  const [hint, setHint] = useState<{ fen: string; level: 1 | 2 }>();
  const [used, setUsed] = useState({ hints: 0, takenBack: 0 });
  const [best] = useState(() => movesToGoal(distance(chess)));

  const history = chess.history();
  const ply = history.length;
  const state = endingState(chess, ending);
  const playing = state === 'playing';
  const myMove = playing && chess.turn() === 'w';
  const canMove = myMove && !pendingPromotion;

  const changed = () => {
    setSyncKey((key) => key + 1);
    setRevision((revision) => revision + 1);
  };

  useEffect(() => {
    if (!playing || chess.turn() === 'w') return;
    const timer = setTimeout(() => {
      const move = defence(chess, ending, Math.random);
      if (move) chess.move(move);
      changed();
    }, ANSWER_MS);
    return () => clearTimeout(timer);
  }, [ply, playing]);

  // A mate is heard with its move. Anything else that ends the exercise comes after the sound of the move.
  useEffect(() => {
    if (playing || chess.isCheckmate()) return;
    const timer = setTimeout(state === 'won' ? endFeedback : wrongFeedback, 300);
    return () => clearTimeout(timer);
  }, [playing]);

  const play = (from: Square, to: Square, promotion?: PromotionPiece) => {
    try {
      chess.move({ from, to, promotion });
    } catch {
      // The board offers only legal moves; if the two ever disagree, snap back.
    }
    changed();
  };
  const handleMove = (from: Square, to: Square) => {
    if (!canMove) return;
    if (isPromotionMove(chess, from, to)) setPendingPromotion({ from, to });
    else play(from, to);
  };

  /** Back to the player's last own decision. */
  const back = pendingPromotion || state === 'won' ? 0 : chess.turn() === 'w' ? Math.min(ply, 2) : playing ? 0 : 1;
  const takeBack = () => {
    for (let undone = 0; undone < back; undone++) chess.undo();
    setUsed((before) => ({ ...before, takenBack: before.takenBack + 1 }));
    changed();
  };

  const level = hint?.fen === chess.fen() ? hint.level : 0;
  const move = useMemo(() => (level > 0 ? bestMove(chess, ending) : undefined), [level > 0, chess.fen()]);
  const shape: BoardHint | undefined =
    move && myMove ? (level === 1 ? { kind: 'piece', square: move.from } : { kind: 'move', from: move.from, to: move.to }) : undefined;
  const nextHint = () => {
    setHint({ fen: chess.fen(), level: level === 0 ? 1 : 2 });
    if (level === 0) setUsed((before) => ({ ...before, hints: before.hints + 1 }));
  };

  const dests = useMemo(() => (canMove ? legalDests(chess) : NO_DESTS), [chess.fen(), canMove]);
  const snow = useSnow(chess);
  const moves = Math.ceil(ply / 2);
  const reason = state === 'taken' ? t.endings.taken[ending] : state === 'playing' || state === 'won' ? '' : t.endings.over[state];

  return (
    <div class="screen board-screen learn-screen" data-start={fen}>
      <div class="trap-head">
        <h1 class="screen-title">{t.endings.name[ending]}</h1>
        <p class="trap-meta">
          <span class="side-dot side-dot-white" aria-hidden="true" />
          {t.learn.playAs.white}. {fmt(t.endings.goal[ending], { n: best })}
        </p>
      </div>
      <p class={`status${state === 'won' ? ' status-done' : ''}`} role="status">
        {state === 'won' ? t.endings.won[ending] : !playing ? t.endings.slipped : myMove ? t.learn.yourMove : t.learn.opponentMoves}
      </p>
      <GameBoard
        fen={chess.fen()}
        orientation="white"
        turnColor={turnColor(chess)}
        movableColor={canMove ? 'white' : undefined}
        dests={dests}
        lastMove={lastMoveSquares(chess)}
        inCheck={chess.isCheck()}
        syncKey={syncKey}
        onMove={handleMove}
        hint={shape}
        snow={snow}
        waiting={pendingPromotion}
        track={undefined}
        ply={ply}
      />
      <GameMoves history={history} />
      <div class="trap-body">
        <section class="panel" aria-live="polite">
          {state === 'won' && (
            <>
              <p class="verdict verdict-ok">{fmt(moves <= best ? t.endings.fastest : t.endings.result, { n: moves, best })}</p>
              {used.hints + used.takenBack > 0 && <p>{fmt(t.endings.helped, used)}</p>}
            </>
          )}
          {reason && <p class="verdict">{reason}</p>}
          <div class="panel-actions">
            {!playing && (
              <button type="button" class="button button-primary" onClick={state === 'won' ? onAnother : takeBack}>
                {state === 'won' ? t.endings.another : t.play.takeBack}
              </button>
            )}
            {playing && (
              <>
                <button type="button" class="button" disabled={back === 0} onClick={takeBack}>
                  {t.play.takeBack}
                </button>
                <button type="button" class="button" disabled={!canMove || level === 2} onClick={nextHint}>
                  {level === 0 ? t.learn.hintButton : t.play.hintMove}
                </button>
              </>
            )}
            {!playing && (
              <button type="button" class="button" onClick={onAgain}>
                {t.endings.again}
              </button>
            )}
          </div>
          {playing && (
            <p class="hint-text game-hint" role="status">
              {!shape ? '' : level === 1 ? t.learn.hintPiece : move?.promotion ? fmt(t.learn.hintArrowPromotion, { piece: t.board.pieces[move.promotion] }) : t.learn.hintArrow}
            </p>
          )}
          {state !== 'won' && (
            <button type="button" class="button button-quiet" onClick={onAnother}>
              {t.endings.another}
            </button>
          )}
        </section>
        <section class="panel">
          <h2 class="panel-title">{t.endings.howTitle}</h2>
          <ol class="checklist-items">
            {t.endings.how[ending].map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </section>
        <a class="button button-quiet" href={routeHref({ name: 'endings' })}>
          {t.endings.toList}
        </a>
      </div>
      {pendingPromotion && (
        <PromotionPicker
          color="white"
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
