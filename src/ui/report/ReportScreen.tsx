import { useMemo } from 'preact/hooks';
import { moveEffect } from '../../core/move-sound';
import { BADGES, countBadges, firstWith, gameAccuracy, isComplete, type Badge, type Side } from '../../core/review';
import { fmt, t } from '../../i18n';
import { routeHref } from '../../router';
import { badgeFeedback } from '../feedback';
import { BadgeIcon } from './BadgeIcon';
import { runReview, updateReview, useReview, type Origin } from './review-state';

const MOVES = routeHref({ name: 'reportMoves' });

function backTo(origin: Origin): { href: string; label: string } {
  if (origin.kind === 'games') return { href: routeHref({ name: 'games' }), label: t.games.toList };
  if (origin.kind === 'trap') return { href: routeHref({ name: 'trap', id: origin.id }), label: t.learn.toTrap };
  return { href: routeHref({ name: 'play' }), label: t.analysis.toBot };
}

/** After a restart of the app: a review is never stored. */
export function NoReview() {
  return (
    <div class="screen list-screen">
      <h1 class="screen-title">{t.analysis.title}</h1>
      <p class="hint">{t.analysis.none}</p>
      <a class="button button-primary" href={routeHref({ name: 'games' })}>
        {t.games.toList}
      </a>
    </div>
  );
}

/** How the game went in numbers: accuracy and badges of both sides. */
export function ReportScreen() {
  const open = useReview();
  const review = open?.review;
  const complete = review !== undefined && isComplete(review);
  const accuracy = useMemo(() => (review && complete ? gameAccuracy(review.evaluations) : undefined), [review, complete]);
  if (!open || !review) return <NoReview />;

  const own = open.side;
  const rival: Side = own === 'white' ? 'black' : 'white';
  const counts = countBadges(review);
  const rows = BADGES.filter((badge) => counts[badge].white + counts[badge].black > 0);
  const back = backTo(open.origin);

  /** The board jumps to the move, so the badge is heard without the knock of a piece. */
  const openFirst = (side: Side, badge: Badge) => {
    const move = firstWith(review, side, badge);
    if (!move) return;
    updateReview({ ply: move.ply + 1 });
    badgeFeedback(badge, moveEffect(move.before, move.after, [move.from, move.to]));
  };
  const count = (side: Side, badge: Badge) => {
    const n = counts[badge][side];
    if (n === 0) return <span class="report-count report-zero">0</span>;
    const who = side === own ? t.analysis.you : t.analysis.opponent;
    const label = fmt(t.analysis.openFirst, { who, badge: t.analysis.badges[badge], n });
    return (
      <a class="report-count" href={MOVES} aria-label={label} onClick={() => openFirst(side, badge)}>
        {n}
      </a>
    );
  };
  const percent = (side: Side) => {
    if (!complete) return '…';
    return accuracy ? `${Math.round(accuracy[side])}%` : t.analysis.noData;
  };

  return (
    <div class="screen list-screen report-screen">
      <h1 class="screen-title">{t.analysis.title}</h1>
      <section class="panel report-accuracy">
        <p>
          <span>{t.analysis.you}</span>
          <strong data-accuracy="own">{percent(own)}</strong>
        </p>
        <p class="hint-text">
          {t.analysis.accuracy}
          <br />
          {t.analysis.formula}
        </p>
        <p>
          <span>{t.analysis.opponent}</span>
          <strong data-accuracy="rival">{percent(rival)}</strong>
        </p>
      </section>
      {!complete && !open.failed && (
        <p class="hint-text report-progress">
          {fmt(t.analysis.running, { done: review.judgements.length, total: review.moves.length })}
        </p>
      )}
      {open.failed && (
        <section class="panel" role="status">
          <p class="verdict verdict-bad">{t.analysis.failed}</p>
          <button type="button" class="button" onClick={runReview}>
            {t.play.retry}
          </button>
        </section>
      )}
      {rows.length > 0 && (
        <>
          <ul class="report-rows">
            {rows.map((badge) => (
              <li key={badge} data-row={badge}>
                {count(own, badge)}
                <span class="report-name">
                  <BadgeIcon badge={badge} />
                  {t.analysis.badges[badge]}
                </span>
                {count(rival, badge)}
              </li>
            ))}
          </ul>
          <p class="hint-text report-progress">{t.analysis.tapHint}</p>
        </>
      )}
      <div class="report-actions">
        <a class="button" href={back.href}>
          {back.label}
        </a>
        <a class="button button-primary" href={MOVES} onClick={() => updateReview({ ply: 1 })}>
          {t.analysis.watch}
        </a>
      </div>
    </div>
  );
}
