import { expect, test } from './test.ts';
import { NO_TEST_CLOCK, nextDay, playMove, testClock, watchForErrors } from './helpers.ts';

// The lines of a trap come when it is opened: from the offline store after the install, and with a
// message when they do not come at all.

test.describe('with the service worker', () => {
  test.use({ serviceWorkers: 'allow' });

  test('every trap opens offline right after the install: its page, Learn, a review, the bot', async ({ page, context }) => {
    test.skip(!testClock, NO_TEST_CLOCK);
    test.setTimeout(90_000);
    const problems = watchForErrors(page);
    // A review picks its line at random; 0 always gives the main line.
    await page.addInitScript(() => (Math.random = () => 0));
    await page.goto('./');
    await expect(page.getByText('Приложение готово к работе без интернета.')).toBeVisible({ timeout: 30_000 });
    await page.getByRole('button', { name: 'Закрыть' }).tap();
    // The engine is kept after its first use only.
    await page.goto('./#/play');
    await expect(page.getByRole('button', { name: 'Начать партию' })).toBeEnabled({ timeout: 30_000 });

    // The page of the very first visit is not served by the worker yet: that begins with the next start.
    await page.goto('./');
    await context.setOffline(true);
    await page.reload();
    await page.goto('./#/traps');
    const cards = page.locator('.trap-card');
    await expect(cards).toHaveCount(48);
    const links = await cards.evaluateAll((all) =>
      all.map((card) => [card.getAttribute('href') ?? '', card.querySelector('.trap-card-title')?.textContent ?? '']),
    );
    for (const [href = '', title = ''] of links) {
      await page.goto(`./${href}`);
      await expect(page.getByRole('heading', { level: 1, name: title, exact: true })).toBeVisible();
      await expect(page.locator('.line-button').first()).toBeVisible();
    }

    await page.goto('./#/trap/fools-mate/learn');
    await expect(page.getByText(/Вариант 1 из \d+/)).toBeVisible();

    await page.goto('./#/trap/fools-mate');
    await page.getByRole('button', { name: 'Я это знаю' }).tap();
    await page.getByRole('button', { name: 'Да, знаю' }).tap();
    await nextDay(page, '#/trap/fools-mate/review');
    // A start with the review itself: nothing was loaded before.
    await page.reload();
    const moves = page.locator('.movelist-item');
    await expect(moves).toHaveCount(1);
    await playMove(page, 'e7e5', 'black');
    await expect(moves).toHaveCount(3);
    await playMove(page, 'd8h4', 'black');
    await expect(page.locator('.learn-screen .status')).toHaveText('Повторение завершено');

    await page.goto('./#/play/trap/fools-mate');
    await page.reload();
    await expect(moves).toHaveCount(1, { timeout: 30_000 });
    expect(problems, 'errors in the browser console').toEqual([]);
  });
});

test('a trap that does not come is said so, and the session keeps its place', async ({ page }) => {
  let online = false;
  await page.route(/\/assets\/fools-mate-[\w-]+\.js$/, (route) => (online ? route.continue() : route.abort()));
  const failed = page.getByText('Не удалось открыть экран');
  await page.goto('./#/trap/fools-mate');
  await expect(failed).toBeVisible();

  await page.goto('./#/session');
  await expect(failed).toBeVisible();
  online = true;
  await page.getByRole('button', { name: 'Перезагрузить' }).tap();
  await expect(page.getByText('Сессия: 1 из 6').first()).toBeVisible();
});
