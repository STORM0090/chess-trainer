import type { TrapEntry } from '../../../shared/trap-index.ts';
import { allTraps, useTrap } from '../../content/traps';
import { nextChainStep } from '../../core/chain';
import { dueReviews, emptyProgress, trapInHand, trapStatus, unlockedIds, type AppData } from '../../core/progress';
import { fmt, t } from '../../i18n';
import { routeHref } from '../../router';
import { appNow, useStore } from '../../storage/store';
import { ReliabilityBadge } from '../trap/ReliabilityBadge';
import { trapOrder } from '../trap/access';
import { whenText } from '../trap/labels';

function byStage(traps: readonly TrapEntry[]): [number, TrapEntry[]][] {
  const stages = new Map<number, TrapEntry[]>();
  for (const trap of traps) {
    const list = stages.get(trap.stage);
    if (list) list.push(trap);
    else stages.set(trap.stage, [trap]);
  }
  return [...stages.entries()].sort(([a], [b]) => a - b);
}

/** What to do now: due reviews first, then the next step of the trap in progress. */
function Today({ data }: { data: AppData }) {
  const traps = allTraps();
  const now = appNow();
  const due = dueReviews(trapOrder(), data.traps, now);
  const mastered = traps.filter((trap) => trapStatus(data.traps[trap.id]) === 'mastered').length;
  const currentId = trapInHand(traps, data.traps);
  const current = traps.find((trap) => trap.id === currentId);
  const trap = useTrap(currentId ?? '');
  const step = typeof trap === 'object' ? nextChainStep(trap, data.traps[trap.file.id] ?? emptyProgress(trap.file.id)) : undefined;
  // Learned but not reviewed yet: the trap everything is waiting for.
  const waiting = traps.find((trap) => trapStatus(data.traps[trap.id]) === 'learned');
  const waitingDue = waiting && data.traps[waiting.id]?.dueAt;

  return (
    <section class="panel today">
      <p class="today-count">{fmt(t.home.mastered, { n: mastered, total: traps.length })}</p>
      {due[0] !== undefined && (
        <a class="button button-primary" href={routeHref({ name: 'review', id: due[0] })}>
          {fmt(t.home.reviews, { n: due.length })}
        </a>
      )}
      {current && (
        <a class={due.length > 0 ? 'button' : 'button button-primary'} href={routeHref({ name: 'chain', id: current.id })}>
          <span class="button-two-lines">
            <span>{current.title}</span>
            <span class="button-note">
              {trap === 'loading'
                ? '\u00a0'
                : step?.kind === 'main' && step.depth > 1
                  ? fmt(t.home.chainStep, { n: step.depth, total: current.length })
                  : t.home.chainStart}
            </span>
          </span>
        </a>
      )}
      {!current && waiting && waitingDue != null && due.length === 0 && (
        <p class="hint-text">
          {fmt(t.home.waiting, { title: waiting.title, when: whenText(waitingDue, now) })}
        </p>
      )}
      {mastered === traps.length && <p class="hint-text">{t.home.allMastered}</p>}
    </section>
  );
}

/** Every trap, grouped by ladder stage, with the player's status. Viewing is always open. */
export function TrapListScreen() {
  const { data } = useStore();
  const open = unlockedIds(allTraps(), data.traps);
  const worked = new Set(data.games.filter((game) => game.outcome === 'worked').map((game) => game.trapId));

  return (
    <div class="screen list-screen">
      <h1 class="screen-title">{t.traps.title}</h1>
      <Today data={data} />
      <p class="hint">{t.traps.intro}</p>
      {byStage(allTraps()).map(([stage, traps]) => (
        <section key={stage} class="stage">
          <h2 class="stage-title">{fmt(t.traps.stage, { n: stage })}</h2>
          <ul class="trap-list">
            {traps.map((trap) => {
              const status = trapStatus(data.traps[trap.id]);
              const locked = !open.has(trap.id);
              return (
                <li key={trap.id}>
                  <a
                    class={`trap-card${locked ? ' trap-card-locked' : ''}`}
                    href={routeHref({ name: 'trap', id: trap.id })}
                  >
                    <span class="trap-card-text">
                      <span class="trap-card-title">{trap.title}</span>
                      <span class="trap-card-meta">
                        <span class={`side-dot side-dot-${trap.side}`} aria-hidden="true" />
                        {t.traps.kind[trap.kind]} {t.traps.side[trap.side]}
                      </span>
                      {(status !== 'new' || locked || worked.has(trap.id)) && (
                        <span class="trap-card-meta trap-card-marks">
                          {status !== 'new' && (
                            <span class={`badge badge-status-${status}`}>{t.progress.status[status]}</span>
                          )}
                          {locked && <span class="badge badge-status-locked">{t.progress.lockedShort}</span>}
                          {worked.has(trap.id) && (
                            <span class="badge badge-status-worked">{t.home.worked}</span>
                          )}
                        </span>
                      )}
                    </span>
                    <ReliabilityBadge reliability={trap.reliability} />
                  </a>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
