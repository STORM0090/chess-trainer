import { expect, test, type Page } from './test.ts';
import { watchForErrors } from './helpers.ts';

// The built app as it runs inside the APK: the real bundle and the real Capacitor proxy,
// with a fake of the native side only. What Android does with the alarms needs a phone.

// These tests stop the clock at a day of their own.
test.use({ season: 'none' });

interface Call {
  method: string;
  options: { notifications?: { id: number; schedule?: { at: string }; isExactNotification?: boolean }[] };
}

async function openInstalledApp(page: Page, permission: 'granted' | 'prompt'): Promise<void> {
  // Noon, so the default reminder time (19:00) is still to come today.
  await page.clock.setFixedTime(new Date(2026, 10, 27, 12, 0));
  await page.addInitScript((initial) => {
    let display: string = initial;
    let pending: { id: number }[] = [];
    const calls: unknown[] = [];
    const answers: Record<string, (options: { notifications: { id: number }[] }) => unknown> = {
      checkPermissions: () => ({ display }),
      requestPermissions: () => ({ display: (display = 'granted') }),
      checkExactNotificationSetting: () => ({ exact_alarm: 'denied' }),
      // As Android sends it: the text of a Java date, with the short name of the time zone.
      getPending: () => ({
        notifications: pending.map(({ id }) => ({ id, schedule: { at: 'Fri Nov 27 19:00:00 CET 2026' } })),
      }),
      cancel: () => undefined,
      schedule: ({ notifications }) => {
        pending = notifications;
        return { notifications };
      },
    };
    Object.assign(window, {
      androidBridge: {},
      nativeCalls: calls,
      Capacitor: {
        PluginHeaders: [
          { name: 'LocalNotifications', methods: Object.keys(answers).map((name) => ({ name, rtype: 'promise' })) },
        ],
        nativePromise: async (_plugin: string, method: string, options: never) => {
          const sent = JSON.parse(JSON.stringify(options ?? {}));
          calls.push({ method, options: sent });
          return answers[method]?.(sent);
        },
      },
    });
  }, permission);
  await page.goto('./#/settings');
}

const nativeCalls = (page: Page): Promise<Call[]> =>
  page.evaluate(() => (window as unknown as { nativeCalls: Call[] }).nativeCalls);

for (const permission of ['granted', 'prompt'] as const) {
  test(`installed app: the switch schedules reminders (permission: ${permission})`, async ({ page }) => {
    const problems = watchForErrors(page);
    await openInstalledApp(page, permission);
    const toggle = page.getByRole('checkbox', { name: 'Напоминать каждый день' });
    await expect(toggle).not.toBeChecked();
    await toggle.tap();
    await expect(page.getByText('Ближайшее напоминание: сегодня в 19:00.')).toBeVisible();
    await expect(toggle).toBeChecked();

    const calls = await nativeCalls(page);
    expect(calls.filter((call) => call.method === 'requestPermissions')).toHaveLength(permission === 'prompt' ? 1 : 0);
    const scheduled = calls.findLast((call) => call.method === 'schedule')?.options.notifications ?? [];
    expect(scheduled).toHaveLength(14);
    expect(scheduled[0]?.id).toBe(20261127);
    expect(scheduled[0]?.schedule?.at).toBe(new Date(2026, 10, 27, 19, 0).toISOString());
    expect(scheduled.every((item) => item.isExactNotification === false)).toBe(true);

    await page.goto('./#/diag');
    const row = (label: string) => page.locator('.diag-row', { hasText: label }).locator('dd');
    await expect(row('Разрешение на уведомления')).toHaveText('есть');
    await expect(row('В очереди')).toHaveText('14');
    await expect(row('Ближайшее')).toHaveText('сегодня в 19:00');
    await expect(row('Последняя ошибка')).toHaveText('нет');
    expect(problems).toEqual([]);
  });
}
