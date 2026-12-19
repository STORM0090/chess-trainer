import { beforeEach, describe, expect, it, vi } from 'vitest';

// The installed app, with a fake store and a fake native side behind the real Capacitor
// proxy. The proxy matters: a plain object hid that `await` on the plugin never ended.
const plugin = vi.hoisted(() => ({
  display: 'prompt' as string,
  exact: 'denied' as string,
  pending: [] as { id: number; schedule?: { at?: string } }[],
  scheduleError: undefined as unknown,
  asked: 0,
  scheduled: [] as { id: number; isExactNotification?: boolean }[],
}));
const store = vi.hoisted(() => ({
  settings: { remindersOn: false, reminderTime: '19:00' },
  days: {} as Record<string, { metAt: number | null }>,
}));

vi.mock('../src/platform/native', () => ({ isNativeApp: () => true }));
vi.mock('../src/storage/store', () => ({
  getStore: () => ({ data: store }),
  subscribeStore: () => () => undefined,
  updateSettings: (change: Partial<typeof store.settings>) => Object.assign(store.settings, change),
}));
vi.mock('@capacitor/local-notifications', async () => {
  const { registerPlugin } = await import('@capacitor/core');
  const fake = {
    checkPermissions: async () => ({ display: plugin.display }),
    requestPermissions: async () => {
      plugin.asked++;
      plugin.display = 'granted';
      return { display: 'granted' };
    },
    checkExactNotificationSetting: async () => ({ exact_alarm: plugin.exact }),
    getPending: async () => ({ notifications: plugin.pending }),
    cancel: async () => undefined,
    schedule: async ({ notifications }: { notifications: { id: number; isExactNotification?: boolean }[] }) => {
      if (plugin.scheduleError) throw plugin.scheduleError;
      plugin.scheduled = notifications;
      return { notifications };
    },
  };
  return { LocalNotifications: registerPlugin('LocalNotifications', { web: async () => fake }) };
});

const { enableReminders, lastReminderError, reminderDiagnostics, reminderWhen, syncReminders } = await import(
  '../src/platform/notifications'
);

beforeEach(() => {
  Object.assign(plugin, { display: 'prompt', exact: 'denied', pending: [], scheduleError: undefined, asked: 0, scheduled: [] });
  Object.assign(store.settings, { remindersOn: false, reminderTime: '19:00' });
  store.days = {};
});

describe('reminders in the installed app', () => {
  it('ask for the permission when switched on, then schedule inexact alarms', async () => {
    expect(await enableReminders()).toBe('granted');
    expect(plugin.asked).toBe(1);
    expect(store.settings.remindersOn).toBe(true);
    expect(plugin.scheduled.length).toBeGreaterThanOrEqual(13);
    expect(plugin.scheduled.every((item) => item.isExactNotification === false)).toBe(true);
  });

  it('do not ask again when the permission is there', async () => {
    plugin.display = 'granted';
    expect(await enableReminders()).toBe('granted');
    expect(plugin.asked).toBe(0);
  });

  it('keep the last scheduling error for the diagnostics instead of losing it', async () => {
    plugin.display = 'granted';
    store.settings.remindersOn = true;
    plugin.scheduleError = Object.assign(new Error('Notifications are disabled'), { code: 'NOTIFICATIONS_DISABLED' });
    await syncReminders(true);
    expect(lastReminderError()?.text).toBe('NOTIFICATIONS_DISABLED: Notifications are disabled');
    expect((await reminderDiagnostics())?.error?.text).toBe('NOTIFICATIONS_DISABLED: Notifications are disabled');
  });

  it('report the permission, the exact setting, the queue and the nearest time', async () => {
    const now = new Date(2026, 10, 27, 12, 0).getTime();
    plugin.display = 'granted';
    plugin.pending = [
      { id: 20261126, schedule: { at: 'Thu Nov 26 19:00:00 CET 2026' } },
      { id: 20261128, schedule: { at: 'Sat Nov 28 19:00:00 CET 2026' } },
      { id: 20261127, schedule: { at: 'Fri Nov 27 19:00:00 CET 2026' } },
    ];
    const report = await reminderDiagnostics(now);
    expect(report).toMatchObject({ permission: 'granted', exact: false, pending: 2 });
    expect(report?.next).toBe(new Date(2026, 10, 27, 19, 0).getTime());
  });
});

describe('reminderWhen', () => {
  const now = new Date(2026, 10, 27, 12, 0).getTime();
  it('names today, tomorrow and later dates', () => {
    expect(reminderWhen(new Date(2026, 10, 27, 19, 5).getTime(), now)).toBe('сегодня в 19:05');
    expect(reminderWhen(new Date(2026, 10, 28, 7, 30).getTime(), now)).toBe('завтра в 07:30');
    expect(reminderWhen(new Date(2026, 11, 3, 19, 0).getTime(), now)).toBe('03.12 в 19:00');
  });
});
