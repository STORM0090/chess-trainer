import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { Chess, type Square } from 'chess.js';
import { isPromotionMove, legalDests, turnColor, type Dests, type PromotionPiece } from '../../core/chess-helpers';
import { moveEffect } from '../../core/move-sound';
import {
  explain,
  finalEvaluation,
  isComplete,
  isGoodAnswer,
  isMistake,
  lineSan,
  nextMistake,
  REVIEW_NODES,
  uciOf,
  type Evaluation,
  type GameMove,
  type Judgement,
  type Review,
  type Side,
} from '../../core/review';
import { answerSearch } from '../../engine/bot-analyse';
import { fmt, plural, t } from '../../i18n';
import { routeHref } from '../../router';
import { Board, type BoardHint } from '../board/Board';
import { PromotionPicker } from '../board/PromotionPicker';
import { badgeFeedback, silenceBadge, wrongFeedback } from '../feedback';
import { BadgeIcon } from './BadgeIcon';
import { NoReview } from './ReportScreen';
import { runReview, updateReview, useReview, type OpenReview } from './review-state';

const NO_DESTS: Dests = new Map();
/** Half-moves shown of the engine's line, the best move included. */
const LINE_LENGTH = 5;

/** What the board shows: the move of the game, its position with the best move, or an exercise. */
type Mode =
  | { kind: 'game' }
  | { kind: 'best' }
  | { kind: 'find'; state: 'asked' | 'checking' | 'right' | 'wrong' | 'failed'; san?: string; fen?: string; squares?: [Square, Square] };

const numberOf = (move: GameMove): number => Math.floor(move.ply / 2) + 1;

/** The game move by move, with the badges and the better moves. */
export function ReportMovesScreen() {
  const open = useReview();
  return open ? <Moves key={open.review.moves.length} open={open} /> : <NoReview />;
}

function Moves({ open }: { open: OpenReview }) {
  const { review, side, ply, orientation } = open;
  const { moves, judgements, evaluations } = review;
  const [mode, setMode] = useState<Mode>({ kind: 'game' });
  /** The last change of the board was a jump and makes no sound. */
  const [quiet, setQuiet] = useState(true);
  const [syncKey, setSyncKey] = useState(0);
  const [promotion, setPromotion] = useState<{ from: Square; to: Square }>();
  /** Counts the changes of the screen: an answer of the engine for an earlier one is dropped. */
  const turn = useRef(0);
  useEffect(
    () => () => {
      turn.current++;
      silenceBadge();
    },
    [],
  );

  const move = moves[ply - 1];
  const judgement = judgements[ply - 1];
  const before = evaluations[ply - 1];
  const after = evaluations[ply];
  const inGame = mode.kind === 'game';
  const tried = mode.kind === 'find' ? mode.fen : undefined;
  const fen = tried ?? (inGame ? move?.after : move?.before) ?? moves[0]?.before ?? '';
  const chess = useMemo(() => new Chess(fen), [fen]);
  const finding = mode.kind === 'find' && (mode.state === 'asked' || mode.state === 'wrong' || mode.state === 'failed') && !promotion;
  const dests = useMemo(() => (finding ? legalDests(chess) : NO_DESTS), [chess, finding]);
  const shown = inGame ? move : moves[ply - 2];
  const lastMove: [Square, Square] | undefined = tried && mode.kind === 'find' ? mode.squares : shown && [shown.from, shown.to];
  const best = before?.best;
  const hint = useMemo<BoardHint | undefined>(
    () => (mode.kind === 'best' && best ? { kind: 'move', from: best.slice(0, 2) as Square, to: best.slice(2, 4) as Square } : undefined),
    [mode.kind, best],
  );

  const change = (next: Mode, silent = true) => {
    turn.current++;
    setPromotion(undefined);
    setQuiet(silent);
    setMode(next);
  };
  /** Shows another move of the game. A step forward sounds like a move, everything else is a jump. */
  const goTo = (target: number, sound: 'step' | 'jump' | 'none') => {
    const next = moves[target - 1];
    change({ kind: 'game' }, sound !== 'step');
    updateReview({ ply: target });
    if (sound === 'none' || !next) silenceBadge();
    else badgeFeedback(judgements[target - 1]?.badge, sound === 'jump' ? moveEffect(next.before, next.after, [next.from, next.to]) : undefined);
  };
  const forward = () => goTo(ply + 1, inGame ? 'step' : 'jump');
  const complete = isComplete(review);
  const mistake = nextMistake(review, side, ply - 1);
  // While the engine still works "the next one" is not known at the end: no jump back to the first.
  const target = mistake && (complete || mistake.ply >= ply) ? mistake : undefined;

  const answer = async (from: Square, to: Square, piece?: PromotionPiece) => {
    if (!move || !before) return;
    const board = new Chess(move.before);
    let played;
    try {
      played = board.move({ from, to, promotion: piece });
    } catch {
      setSyncKey((key) => key + 1);
      return;
    }
    const seen = { san: played.san, fen: board.fen(), squares: [from, to] as [Square, Square] };
    change({ kind: 'find', state: 'checking', ...seen }, false);
    const mine = turn.current;
    const attempt: GameMove = { ...move, uci: uciOf(played), san: played.san, from, to, after: board.fen() };
    try {
      let good = attempt.uci === before.best;
      if (!good && attempt.uci !== move.uci) {
        const reply = finalEvaluation(board) ?? (await answerSearch(board.fen(), { nodes: REVIEW_NODES.position }));
        good = isGoodAnswer(attempt, before, reply);
      }
      // The move stays on the board for a moment before it is taken back.
      if (!good) await new Promise((resolve) => setTimeout(resolve, 350));
      if (turn.current !== mine) return;
      if (good) return change({ kind: 'find', state: 'right', ...seen });
      wrongFeedback();
      change({ kind: 'find', state: 'wrong', san: played.san });
      setSyncKey((key) => key + 1);
    } catch {
      if (turn.current !== mine) return;
      change({ kind: 'find', state: 'failed' });
      setSyncKey((key) => key + 1);
    }
  };

  return (
    <div class="screen board-screen report-moves">
      <div class="report-head">
        <a class="button button-quiet" href={routeHref({ name: 'report' })}>
          {t.analysis.toReport}
        </a>
        <h1 class="screen-title">{move ? fmt(t.analysis.moveTitle[move.side], { n: numberOf(move) }) : t.traps.startPosition}</h1>
        <button
          type="button"
          class="button button-quiet"
          onClick={() => updateReview({ orientation: orientation === 'white' ? 'black' : 'white' })}
        >
          {t.analysis.turn}
        </button>
      </div>
      <div class="report-board">
        <Board
          fen={fen}
          orientation={orientation}
          turnColor={turnColor(chess)}
          movableColor={finding ? move?.side : undefined}
          dests={dests}
          lastMove={lastMove}
          inCheck={chess.isCheck()}
          syncKey={syncKey}
          silent={quiet}
          hint={hint}
          onMove={(from, to) => {
            if (!finding) return;
            if (isPromotionMove(chess, from, to)) setPromotion({ from, to });
            else void answer(from, to);
          }}
        />
        {inGame && move && judgement?.badge && (
          <span class="report-mark" style={cornerOf(move.to, orientation)}>
            <BadgeIcon badge={judgement.badge} />
          </span>
        )}
      </div>
      <MoveRow review={review} ply={ply} onPick={(picked) => goTo(picked, 'none')} />
      <section class="panel report-panel" aria-live="polite">
        {move && inGame && <GameText move={move} judgement={judgement} before={before} after={after} failed={open.failed} />}
        {!move && <p>{t.analysis.startHelp}</p>}
        {move && before && mode.kind === 'best' && <BestText move={move} before={before} />}
        {move && mode.kind === 'find' && <FindText mode={mode} side={move.side} />}
        {move && isMistake(judgement?.badge) && (
          <div class="panel-actions">
            {inGame ? (
              <button type="button" class="button" onClick={() => change({ kind: 'find', state: 'asked' })}>
                {t.analysis.find}
              </button>
            ) : (
              <button type="button" class="button" onClick={() => change({ kind: 'game' })}>
                {t.analysis.toGame}
              </button>
            )}
            {mode.kind !== 'best' && (
              <button type="button" class="button" onClick={() => change({ kind: 'best' })}>
                {t.analysis.showBest}
              </button>
            )}
          </div>
        )}
      </section>
      <div class="controls report-controls">
        <button type="button" class="button" disabled={ply === 0} onClick={() => goTo(ply - 1, 'none')}>
          {t.analysis.back}
        </button>
        <button type="button" class="button" disabled={!target} onClick={() => target && goTo(target.ply + 1, 'jump')}>
          {t.analysis.nextMistake}
        </button>
        <button type="button" class="button" disabled={ply >= moves.length} onClick={forward}>
          {t.analysis.forward}
        </button>
      </div>
      {promotion && move && (
        <PromotionPicker
          color={move.side}
          onPick={(piece) => void answer(promotion.from, promotion.to, piece)}
          onCancel={() => {
            setPromotion(undefined);
            setSyncKey((key) => key + 1);
          }}
        />
      )}
    </div>
  );
}

/** The top right corner of a square, kept inside the board. */
function cornerOf(square: Square, orientation: Side): { left: string; top: string } {
  const file = square.charCodeAt(0) - 'a'.charCodeAt(0);
  const rank = Number(square[1]) - 1;
  const column = orientation === 'white' ? file : 7 - file;
  const row = orientation === 'white' ? 7 - rank : rank;
  return { left: `${Math.min(column * 12.5 + 9.5, 93.5)}%`, top: `${Math.max(row * 12.5 - 3, 0)}%` };
}

/** All moves in one row that scrolls sideways; the current one is kept in the middle. */
function MoveRow({ review, ply, onPick }: { review: Review; ply: number; onPick: (ply: number) => void }) {
  const list = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const row = list.current;
    const item = row?.children[Math.max(0, ply - 1)] as HTMLElement | undefined;
    if (row && item) row.scrollLeft = item.offsetLeft - row.offsetLeft - (row.clientWidth - item.offsetWidth) / 2;
  }, [ply]);
  return (
    <ol class="report-row" ref={list}>
      {review.moves.map((move) => {
        const badge = review.judgements[move.ply]?.badge;
        const text = move.side === 'white' ? `${numberOf(move)}. ${move.san}` : move.san;
        const current = move.ply === ply - 1;
        return (
          <li key={move.ply}>
            <button
              type="button"
              class={`report-move${current ? ' report-move-current' : ''}`}
              aria-current={current ? 'step' : undefined}
              aria-label={badge ? `${text}, ${t.analysis.badges[badge]}` : text}
              onClick={() => onPick(move.ply + 1)}
            >
              {text}
              {/* The place is kept from the start: a badge that arrives does not move the row. */}
              {badge ? <BadgeIcon badge={badge} /> : <span class="badge-icon" />}
            </button>
          </li>
        );
      })}
    </ol>
  );
}

interface GameTextProps {
  move: GameMove;
  judgement: Judgement | undefined;
  before: Evaluation | undefined;
  after: Evaluation | undefined;
  failed: boolean;
}

function GameText({ move, judgement, before, after, failed }: GameTextProps) {
  if (!judgement || !before || !after) {
    if (!failed) return <p class="hint-text">{t.analysis.pending}</p>;
    return (
      <>
        <p class="verdict verdict-bad">{t.analysis.failed}</p>
        <button type="button" class="button" onClick={runReview}>
          {t.play.retry}
        </button>
      </>
    );
  }
  const { badge, sacrificed } = judgement;
  if (!badge) return <p>{t.analysis.forced}</p>;
  return (
    <>
      <p class="panel-title">{t.analysis.badges[badge]}</p>
      <p>{isMistake(badge) ? mistakeText(move, before, after) : praiseText(badge, sacrificed)}</p>
    </>
  );
}

function praiseText(badge: NonNullable<Judgement['badge']>, sacrificed: Judgement['sacrificed']): string {
  if (badge === 'brilliant') return fmt(t.analysis.sacrifice, { piece: t.analysis.pieceOf[sacrificed ?? 'n'] });
  return t.analysis.praise[badge as keyof typeof t.analysis.praise];
}

function mistakeText(move: GameMove, before: Evaluation, after: Evaluation): string {
  const why = explain(move, before, after);
  switch (why.kind) {
    case 'missedMate':
    case 'allowsMate':
      return fmt(t.analysis.why[why.kind], { n: why.moves, moves: plural(why.moves, t.plural.move) });
    case 'hanging':
      return fmt(t.analysis.why.hanging[why.piece as keyof typeof t.analysis.why.hanging], { square: why.square });
    case 'material':
      return fmt(t.analysis.why.material, { n: why.points, points: plural(why.points, t.plural.point) });
    case 'better':
      return t.analysis.why.better;
  }
}

function BestText({ move, before }: { move: GameMove; before: Evaluation }) {
  const [best, ...rest] = lineSan(move.before, before.pv, LINE_LENGTH);
  return (
    <>
      <p class="panel-title">{fmt(t.analysis.best, { best: best ?? '', played: move.san })}</p>
      {rest.length > 0 && <p>{fmt(t.analysis.line, { line: rest.join(' ') })}</p>}
    </>
  );
}

function FindText({ mode, side }: { mode: Extract<Mode, { kind: 'find' }>; side: Side }) {
  const kind = mode.state === 'right' ? ' verdict-ok' : mode.state === 'wrong' || mode.state === 'failed' ? ' verdict-bad' : '';
  return (
    <p class={`verdict${kind}`}>
      {mode.state === 'asked' ? t.analysis.findAsk[side] : fmt(t.analysis.findState[mode.state], { san: mode.san ?? '' })}
    </p>
  );
}
