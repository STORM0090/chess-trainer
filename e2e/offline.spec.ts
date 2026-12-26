import { expect, test } from './test.ts';
import { loadPuzzles, playMove, solvePuzzle, watchForErrors } from './helpers.ts';

// The other tests block the service worker, so its banner cannot move the board between two
// taps. This one needs it: the app must work with the network off after one visit.
test.use({ serviceWorkers: 'allow' });

test('the app works offline after the first visit', async ({ page, context }) => {
  test.setTimeout(90_000);
  const problems = watchForErrors(page);
  const puzzles = await loadPuzzles();

  await page.goto('./');
  await expect(page.getByRole('heading', { level: 1, name: 'Сегодня' })).toBeVisible();
  // The service worker tells the app when everything is cached.
  const ready = page.getByText('Приложение готово к работе без интернета.');
  await expect(ready).toBeVisible({ timeout: 30_000 });
  await page.getByRole('button', { name: 'Закрыть' }).tap();
  await expect(ready).toHaveCount(0);
  // The engine is not part of the first download: it is kept after its first use.
  await page.goto('./#/play');
  await expect(page.getByRole('button', { name: 'Начать партию' })).toBeEnabled({ timeout: 30_000 });
  await page.goto('./');

  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('heading', { level: 1, name: 'Сегодня' })).toBeVisible();

  // Puzzles are a separate file: it must come from the cache too.
  await page.getByRole('link', { name: 'Задачи', exact: true }).tap();
  await expect(page.locator('.trap-list .trap-card')).toHaveCount(9);
  await page.locator('.trap-card', { hasText: 'Мат в 1 ход' }).tap();
  await solvePuzzle(page, puzzles);
  await expect(page.getByText('Решено без ошибок и подсказок.')).toBeVisible();

  // The endings need no engine and no file of their own.
  await page.goto('./#/endings/pawn');
  await expect(page.locator('.learn-screen .status')).toHaveText('Ваш ход');

  // A trap, and the result is saved while offline.
  await page.goto('./#/trap/fools-mate/chain');
  await playMove(page, 'd8h4', 'black');
  await expect(page.getByText('Шаг пройден без ошибок и подсказок.')).toBeVisible();
  await page.reload();
  await page.goto('./');
  await expect(page.getByText(/Норма дня выполнена\. Сегодня сделано упражнений: 2\./)).toBeVisible();

  // Screens whose code is loaded on demand come from the cache as well.
  await page.goto('./#/settings');
  await expect(page.getByText('Послушать звуки')).toBeVisible();
  // The knight comes in a file of its own.
  await page.goto('./#/pieces');
  await expect(page.locator('canvas')).toHaveAttribute('data-state', 'ready', { timeout: 20_000 });
  // A style that was never chosen before is a file too.
  await page.goto('./#/style');
  await page.getByRole('radiogroup', { name: 'Готовый стиль' }).getByRole('radio', { name: 'Киберпанк' }).tap();
  await expect(page.locator('html')).toHaveAttribute('data-pieces', 'cyberpunk');
  await page.goto('./#/games');
  await expect(page.getByRole('heading', { level: 1, name: 'Мои партии' })).toBeVisible();
  // The review needs the engine and the opening book.
  await page.getByRole('textbox').fill('1. e4 e5 2. Nf3 Nc6 *');
  await page.getByRole('button', { name: 'Прочитать' }).tap();
  await page.getByRole('radio', { name: 'Белые' }).tap();
  await page.getByRole('button', { name: 'Разобрать одну партию' }).tap();
  await page.locator('.line-button').tap();
  await expect(page.locator('[data-accuracy="own"]')).toHaveText(/%/, { timeout: 60_000 });
  await expect(page.locator('[data-row="book"]')).toContainText('Книга');
  await page.goto('./#/play');
  await expect(page.getByText('Уровень 1 из 13')).toBeVisible();
  // So is the 3D board.
  await page.getByRole('button', { name: 'Начать партию' }).tap();
  await page.getByRole('button', { name: '3D-доска' }).tap();
  await expect(page.locator('.board3d canvas[role=img]')).toHaveAttribute('data-rest', /yaw/, { timeout: 20_000 });

  // Failed requests for things outside the app (there are none) would show up here.
  expect(problems, 'errors in the browser console').toEqual([]);
});
