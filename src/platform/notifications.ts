// Daily reminders as local notifications, in the installed app only. No server: the app
// schedules 14 days ahead every time it starts or comes back to the screen, and whenever
// something that changes the plan happens (the time, the switch, the norm met today).
//
// Nothing depends on it. Without the permission, with the switch off, or in the browser, the
// app works the same; the calendar file on the settings screen is the other way to remind.

import type { PlannedReminder } from '../core/reminders';
import { planReminders, reminderMomentOfId, staleReminders } from '../core/reminders';
import { dayKey, daysBetweenKeys } from '../core/days';
import { fmt, t } from '../i18n';
import { getStore, subscribeStore, updateSettings } from '../storage/store';
import { isNativeApp } from './native';

export type ReminderPermission = 'granted' | 'denied' | 'prompt' | 'unavailable';

/** The last failure of the notification plugin, for the diagnostics screen. Kept in memory: every start schedules again, so a lasting failure shows up again. */
export interface ReminderError {
  text: string;
  at: number;
}

let lastError: ReminderError | undefined;

function remember(error: unknown): void {
  let text = String(error);
  if (typeof error === 'object' && error !== null) {
    const { message, code } = error as { message?: unknown; code?: unknown };
    if (typeof message === 'string') text = typeof code === 'string' ? `${code}: ${message}` : message;
  }
  lastError = { text, at: Date.now() };
}

export function lastReminderError(): ReminderError | undefined {
  return lastError;
}

export interface ReminderStatus {
  permission: ReminderPermission;
  /** Android 12 and later: whether the app may use exact alarms. Without them a reminder can come up to an hour late. */
  exact: boolean;
}

/**
 * The plugin, always inside an object. A Capacitor plugin is a proxy that answers to every
 * name, `then` included, so a promise must never resolve to the plugin itself: `await`
 * takes it for another promise, calls `then()` on the native side and waits for ever. That
 * is why no reminder came in the first APKs.
 */
async function plugin() {
  const { LocalNotifications } = await import('@capacitor/local-notifications');
  return { notifications: LocalNotifications };
}

/** No answer from the native side in this time is an error, not a silent wait. */
const ANSWER_MS = 10_000;

function answered<T>(work: Promise<T>, what: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`${what}: no answer in ${ANSWER_MS / 1000} s`)), ANSWER_MS);
  });
  return Promise.race([work, late]).finally(() => clearTimeout(timer));
}

export async function reminderStatus(): Promise<ReminderStatus> {
  if (!isNativeApp()) return { permission: 'unavailable', exact: false };
  const { notifications } = await plugin();
  const { display } = await notifications.checkPermissions();
  let exact = false;
  try {
    exact = (await notifications.checkExactNotificationSetting()).exact_alarm === 'granted';
  } catch {
    // Not on Android, or an old Android without the setting: alarms are exact there anyway.
    exact = true;
  }
  const permission: ReminderPermission = display === 'granted' ? 'granted' : display === 'denied' ? 'denied' : 'prompt';
  return { permission, exact };
}

/** Asks for the notification permission (Android 13 and later show a dialog). */
export async function askReminderPermission(): Promise<ReminderPermission> {
  if (!isNativeApp()) return 'unavailable';
  const { display } = await (await plugin()).notifications.requestPermissions();
  return display === 'granted' ? 'granted' : display === 'denied' ? 'denied' : 'prompt';
}

/**
 * Switches daily reminders on, as the switch on the settings screen does: asks for the
 * permission first (Android 13 and later show a dialog), then schedules. `failed` means the
 * plugin threw; the error is on the diagnostics screen.
 */
export async function enableReminders(): Promise<ReminderPermission | 'failed'> {
  if (!isNativeApp()) return 'unavailable';
  let permission: ReminderPermission;
  try {
    const status = await answered(reminderStatus(), 'checkPermissions');
    permission = status.permission === 'granted' ? 'granted' : await askReminderPermission();
  } catch (error) {
    remember(error);
    return 'failed';
  }
  if (permission !== 'granted') return permission;
  updateSettings({ remindersOn: true });
  // The switch may already have been on (an imported file, a permission taken away and
  // given back): then no setting changes, and the reminders must be scheduled all the same.
  await syncReminders(true);
  return 'granted';
}

export interface ReminderDiagnostics extends ReminderStatus {
  /** Scheduled notifications still to come. */
  pending: number;
  /** The nearest one still to come. */
  next: number | undefined;
  error: ReminderError | undefined;
}

/** What the diagnostics screen shows about reminders; `undefined` in the browser. */
export async function reminderDiagnostics(now = Date.now()): Promise<ReminderDiagnostics | undefined> {
  if (!isNativeApp()) return undefined;
  try {
    const status = await answered(reminderStatus(), 'checkPermissions');
    const { notifications } = await plugin();
    const scheduled = (await answered(notifications.getPending(), 'getPending')).notifications;
    // The time comes as the text of a Java date ("... 19:00:00 CET 2026"), which JavaScript
    // cannot read in every time zone. The id is the date, and the time is the setting: every
    // change of it schedules the whole plan again. Fired ones stay in the plugin's record.
    const { reminderTime } = getStore().data.settings;
    const times = scheduled.map((item) => reminderMomentOfId(item.id, reminderTime)).filter((at) => at > now);
    const next = times.length > 0 ? Math.min(...times) : undefined;
    return { ...status, pending: times.length, next, error: lastError };
  } catch (error) {
    remember(error);
    return { permission: 'unavailable', exact: false, pending: 0, next: undefined, error: lastError };
  }
}

/** "сегодня в 19:00", "завтра в 19:00", "28.11 в 19:00": local time, as the notification fires. */
export function reminderWhen(at: number, now = Date.now()): string {
  const moment = new Date(at);
  const two = (value: number) => String(value).padStart(2, '0');
  const time = `${two(moment.getHours())}:${two(moment.getMinutes())}`;
  const days = daysBetweenKeys(dayKey(now), dayKey(at));
  const day =
    days === 0
      ? t.reminders.today
      : days === 1
        ? t.reminders.tomorrow
        : fmt(t.reminders.onDate, { date: `${two(moment.getDate())}.${two(moment.getMonth() + 1)}` });
  return fmt(t.reminders.when, { day, time });
}

/** Opens the system screen "Alarms & reminders" for this app. */
export async function openExactAlarmSetting(): Promise<boolean> {
  if (!isNativeApp()) return false;
  try {
    const status = await (await plugin()).notifications.changeExactNotificationSetting();
    return status.exact_alarm === 'granted';
  } catch (error) {
    remember(error);
    return false;
  }
}

function textOf(item: PlannedReminder): { title: string; body: string } {
  const texts = t.reminders.texts;
  const body = texts[item.text % texts.length] ?? texts[0] ?? '';
  return { title: t.reminders.title, body };
}

let syncing: Promise<void> = Promise.resolve();
let lastSignature = '';

/**
 * Makes the scheduled notifications match the plan. Runs one at a time; a failure never
 * reaches the app (a reminder must never break it): it is kept for the diagnostics screen
 * and tried again on the next change.
 *
 * The whole plan is scheduled again every time, not only what seems to be missing. The
 * plugin's list of pending notifications is its own record, not what Android really holds:
 * after a force stop, after Samsung's battery management, or when "Alarms & reminders" is
 * switched off, Android drops the alarms while the record stays. Scheduling an id again
 * replaces its alarm, so this is safe, and it also applies a changed time or exactness.
 * Only cancelling uses the list: ids that are not wanted any more.
 *
 * Times come from the real clock, not the app's test clock: a notification fires by the
 * device's time.
 */
export function syncReminders(force = false): Promise<void> {
  if (!isNativeApp()) return Promise.resolve();
  const run = async () => {
    const now = Date.now();
    const { data } = getStore();
    const { remindersOn, reminderTime } = data.settings;
    const metToday = data.days[dayKey(now)]?.metAt != null;
    const status = remindersOn ? await reminderStatus() : undefined;
    // The permission and the exact-alarm setting are part of the signature: granting
    // either changes what must be scheduled although no setting of the app changed.
    const signature = [remindersOn, reminderTime, metToday, dayKey(now), status?.permission, status?.exact].join('|');
    if (!force && signature === lastSignature) return;
    const { notifications } = await plugin();
    const plan =
      remindersOn && status?.permission === 'granted'
        ? planReminders(reminderTime, metToday, now, t.reminders.texts.length)
        : [];
    const pending = (await notifications.getPending()).notifications.map((item) => item.id);
    const cancel = staleReminders(plan, pending);
    if (cancel.length > 0) await notifications.cancel({ notifications: cancel.map((id) => ({ id })) });
    if (plan.length > 0) {
      await notifications.schedule({
        notifications: plan.map((item) => ({
          id: item.id,
          ...textOf(item),
          schedule: { at: new Date(item.at), allowWhileIdle: true },
          // Exact only when the user allowed it; never send them to the settings unasked.
          isExactNotification: status?.exact === true,
        })),
      });
    }
    lastSignature = signature;
  };
  syncing = syncing.then(async () => {
    try {
      await answered(run(), 'schedule');
    } catch (error) {
      remember(error);
      lastSignature = '';
    }
  });
  return syncing;
}

/** Keeps the reminders in step with the app: on start, on every change, when the app comes back. */
export function startReminders(): void {
  if (!isNativeApp()) return;
  void syncReminders(true);
  subscribeStore(() => void syncReminders());
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') void syncReminders(true);
  });
}
