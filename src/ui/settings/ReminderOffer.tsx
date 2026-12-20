import { useState } from 'preact/hooks';
import { fmt, t } from '../../i18n';
import { enableReminders, reminderDiagnostics, reminderWhen, type ReminderPermission } from '../../platform/notifications';

/**
 * Remembers on this device that the offer was answered. A per-device convenience, not
 * progress: it is not in the progress file, and losing it only shows the offer once more.
 */
const ANSWERED_KEY = 'chess-trainer.reminder-offer';

function answered(): boolean {
  try {
    return localStorage.getItem(ANSWERED_KEY) === '1';
  } catch {
    return false;
  }
}

function markAnswered(): void {
  try {
    localStorage.setItem(ANSWERED_KEY, '1');
  } catch {
    // Without storage the offer comes back on the next day with the norm met; nothing else.
  }
}

type OfferState = 'ask' | 'busy' | 'closed' | { done: ReminderPermission | 'failed'; next?: number };

/**
 * Asked once, in the installed app, on a day the norm was met while reminders are off: the
 * moment a reminder for tomorrow makes sense. "Remind" does what the switch on the settings
 * screen does, so the Android permission dialog comes right after the tap.
 */
export function ReminderOffer({ time, remindersOn }: { time: string; remindersOn: boolean }) {
  // Decided once when the screen opens, so the answer stays visible after the switch turns on.
  const [state, setState] = useState<OfferState>(() => (remindersOn || answered() ? 'closed' : 'ask'));
  if (state === 'closed') return null;

  const accept = async () => {
    setState('busy');
    const done = await enableReminders();
    markAnswered();
    // A dialog closed without an answer: the player can still use the switch later.
    if (done === 'prompt' || done === 'unavailable') return setState('closed');
    const next = done === 'granted' ? (await reminderDiagnostics())?.next : undefined;
    setState({ done, next });
  };

  if (typeof state === 'object') {
    const text =
      state.done === 'granted'
        ? state.next === undefined
          ? t.settings.notificationsNone
          : fmt(t.today.reminderDone, { when: reminderWhen(state.next) })
        : state.done === 'denied'
          ? t.settings.notificationsDenied
          : t.settings.notificationsFailed;
    return (
      <section class="panel">
        <p role="status">{text}</p>
      </section>
    );
  }

  return (
    <section class="panel">
      <h2 class="panel-title">{t.today.reminderOffer}</h2>
      <p class="hint-text">{fmt(t.today.reminderOfferHelp, { time })}</p>
      <div class="panel-actions">
        <button type="button" class="button button-primary" disabled={state === 'busy'} onClick={() => void accept()}>
          {t.today.reminderYes}
        </button>
        <button
          type="button"
          class="button button-quiet"
          disabled={state === 'busy'}
          onClick={() => {
            markAnswered();
            setState('closed');
          }}
        >
          {t.today.reminderNo}
        </button>
      </div>
    </section>
  );
}
