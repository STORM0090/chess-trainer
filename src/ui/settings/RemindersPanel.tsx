import { useEffect, useState } from 'preact/hooks';
import { fmt, t } from '../../i18n';
import {
  enableReminders,
  openExactAlarmSetting,
  reminderDiagnostics,
  reminderWhen,
  syncReminders,
  type ReminderDiagnostics,
} from '../../platform/notifications';
import { updateSettings, useStore } from '../../storage/store';

/** Daily notifications in the installed app. The time is the one of the calendar reminder. */
export function RemindersPanel() {
  const { data } = useStore();
  const on = data.settings.remindersOn;
  const [status, setStatus] = useState<ReminderDiagnostics>();
  const [failed, setFailed] = useState(false);

  const refresh = () => reminderDiagnostics().then(setStatus);
  useEffect(() => void refresh(), []);

  const toggle = async (wanted: boolean) => {
    if (wanted) {
      // Android 13 and later ask here, when the player switches reminders on, never earlier.
      setFailed((await enableReminders()) === 'failed');
    } else {
      updateSettings({ remindersOn: false });
      await syncReminders(true);
    }
    // Always read the state back, so the switch never shows what did not happen.
    await refresh();
  };

  const granted = status?.permission === 'granted';
  return (
    <section class="panel" id="reminders">
      <h2 class="panel-title">{t.settings.notificationsTitle}</h2>
      <label class="toggle">
        <input type="checkbox" checked={on && granted} onChange={(event) => void toggle(event.currentTarget.checked)} />
        <span>{t.settings.notificationsToggle}</span>
      </label>
      <p class="hint-text">{t.settings.notificationsHelp}</p>
      {on && granted && (
        <p class="hint-text" role="status">
          {status.next === undefined
            ? t.settings.notificationsNone
            : fmt(t.settings.notificationsNext, { when: reminderWhen(status.next) })}
        </p>
      )}
      {failed && <p class="verdict">{t.settings.notificationsFailed}</p>}
      {status?.permission === 'denied' && <p class="verdict">{t.settings.notificationsDenied}</p>}
      {on && granted && !status.exact && (
        <>
          <p class="hint-text">{t.settings.notificationsInexact}</p>
          <button
            type="button"
            class="button"
            onClick={() =>
              void openExactAlarmSetting().then(async () => {
                await syncReminders(true);
                await refresh();
              })
            }
          >
            {t.settings.notificationsExactButton}
          </button>
        </>
      )}
    </section>
  );
}
