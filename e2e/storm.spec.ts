import { readFile } from 'node:fs/promises';
import { expectNoSidewaysScroll, playMove, scriptedBot, tapSquare, watchForErrors, type Side } from './helpers.ts';
import { expect, test, type Page } from './test.ts';

test.use({ deviceScaleFactor: 1 });
// Whole games, and the 3D piece without a graphics chip in CI: up to 30 seconds there.
test.setTimeout(90_000);

const badge = (page: Page) => page.getByRole('img', { name: /^StormTrack/ });
const mark = (page: Page) => page.locator('.board square.storm-mark:visible');
const moves = (page: Page) => page.locator('.movelist-item');
const plus = (page: Page) => page.locator('.storm-plus');
const status = (page: Page) => page.locator('.learn-screen .status');
const start = (page: Page, name: string) => page.getByRole('radio', { name: new RegExp(`^${name}`) });

/** The piece counts from now on. */
async function choose(page: Page, name: string): Promise<void> {
  await page.goto('./#/pieces');
  await start(page, name).tap();
  await page.getByRole('button', { name: 'Считать взятия этой фигуры' }).tap();
  await expect(page.getByRole('button', { name: 'Больше не считать' })).toBeVisible();
}

async function begin(page: Page, side: 'Белые' | 'Чёрные' = 'Белые'): Promise<void> {
  await page.goto('./#/play');
  await page.getByRole('radio', { name: side, exact: true }).tap();
  await page.getByRole('button', { name: 'Начать партию' }).tap();
  await expect(status(page)).toHaveText('Ваш ход');
}

/** A move, and the answer of the bot. */
async function play(page: Page, move: string, side: Side): Promise<void> {
  const before = await moves(page).count();
  await playMove(page, move, side);
  await expect(moves(page)).toHaveCount(before + 2);
  await expect(status(page)).toHaveText('Ваш ход');
}

/** The number under "Взято всего" on the screen of the piece. */
async function total(page: Page, name: string): Promise<string | null> {
  await page.goto('./#/pieces');
  await start(page, name).tap();
  return page.locator('.storm-total').textContent();
}

/** One mark, on this square. The board draws it with the next frame after a move. */
async function expectMarkOn(page: Page, square: string): Promise<void> {
  const squares = () => mark(page).evaluateAll((all) => all.map((element) => (element as HTMLElement & { cgKey: string }).cgKey));
  await expect.poll(squares).toEqual([square]);
}

test('a game with captures and a move taken back is counted once, at its end', async ({ page }) => {
  const problems = watchForErrors(page);
  await scriptedBot(page, ['b8c6', 'c6d4', 'a7a6', 'a7a6', 'd7d6']);
  await choose(page, 'Конь g1');
  await begin(page);
  await expect(badge(page)).toHaveAccessibleName('StormTrack: Конь g1, взято всего 0');
  await expectMarkOn(page, 'g1');
  await play(page, 'g1f3', 'white');
  await expectMarkOn(page, 'f3');
  await play(page, 'e2e4', 'white');
  await expect(plus(page)).toHaveCount(0);

  // The capture, taken back, and made again: one of them counts.
  await playMove(page, 'f3d4', 'white');
  await expect(plus(page)).toHaveText('+1');
  await expect(moves(page)).toHaveCount(6);
  await expect(status(page)).toHaveText('Ваш ход');
  await page.getByRole('button', { name: 'Вернуть ход' }).tap();
  await expectMarkOn(page, 'f3');
  await expect(plus(page)).toHaveCount(0);
  await play(page, 'f3d4', 'white');
  await expectMarkOn(page, 'd4');
  // The number is the one before the game until it ends.
  await expect(badge(page)).toHaveText('0');
  await expectNoSidewaysScroll(page);
  await page.getByRole('button', { name: 'Сдаться' }).tap();
  await expect(page.getByText('Конь g1: взятий за партию 1, всего 1.')).toBeVisible();
  await expect(badge(page)).toHaveText('1');

  await page.reload();
  expect(await total(page, 'Конь g1')).toBe('1');
  await expect(page.getByText('кони 1')).toBeVisible();
  await expect(page.getByText('1 взятие')).toBeVisible();
  expect(problems, 'errors in the browser console').toEqual([]);
});

test('Black plays with the piece on the other side; a game that is closed does not count', async ({ page }) => {
  await scriptedBot(page, ['b1c3', 'c3d5', 'a2a3', 'b1c3', 'c3d5', 'a2a3']);
  await choose(page, 'Конь g1');
  await begin(page, 'Чёрные');
  await expect(badge(page)).toHaveAccessibleName('StormTrack: Конь g8, взято всего 0');
  await expectMarkOn(page, 'g8');
  await play(page, 'g8f6', 'black');
  await play(page, 'f6d5', 'black');
  // Closed in the middle.
  expect(await total(page, 'Конь g1')).toBe('0');
  await begin(page, 'Чёрные');
  await play(page, 'g8f6', 'black');
  await play(page, 'f6d5', 'black');
  await page.getByRole('button', { name: 'Сдаться' }).tap();
  await expect(page.getByText('Конь g8: взятий за партию 1, всего 1.')).toBeVisible();
  expect(await total(page, 'Конь g1')).toBe('1');
});

test('the mark goes when the piece is taken, and what took it is not counted', async ({ page }) => {
  await scriptedBot(page, ['d7d5', 'd8d5', 'd5g2']);
  await choose(page, 'Пешка e2');
  await begin(page);
  await play(page, 'e2e4', 'white');
  await play(page, 'e4d5', 'white');
  await expect(mark(page)).toHaveCount(0);
  await expect(badge(page)).toBeVisible();
  await play(page, 'b1c3', 'white');
  await playMove(page, 'f1g2', 'white');
  await expect(moves(page)).toHaveCount(7);
  await page.getByRole('button', { name: 'Сдаться' }).tap();
  await expect(page.getByText('Пешка e2: взятий за партию 1, всего 1.')).toBeVisible();
});

test('every piece keeps its own number, also after a file goes out and comes back', async ({ page }) => {
  await scriptedBot(page, ['b8c6', 'c6d4']);
  await choose(page, 'Конь g1');
  await page.getByRole('radio', { name: 'Золото' }).tap();
  await begin(page);
  await play(page, 'g1f3', 'white');
  await play(page, 'e2e4', 'white');
  await playMove(page, 'f3d4', 'white');
  await expect(moves(page)).toHaveCount(5);
  await page.getByRole('button', { name: 'Сдаться' }).tap();
  await expect(page.getByText(/взятий за партию 1/)).toBeVisible();

  await choose(page, 'Ладья h1');
  await expect(page.locator('.storm-total')).toHaveText('0');
  await expect(start(page, 'Конь g1')).toHaveAccessibleName('Конь g1, взято 1');
  await expect(start(page, 'Ладья h1')).toHaveAccessibleName('Ладья h1, считает взятия');

  await page.goto('./#/data');
  const downloading = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Сохранить файл' }).tap();
  const path = await (await downloading).path();
  expect(JSON.parse(await readFile(path, 'utf8')).data.storm).toEqual({
    active: 'h1',
    pieces: { g1: { taken: { p: 0, n: 1, b: 0, r: 0, q: 0 }, best: 1, skin: 'gold' } },
  });
  await choose(page, 'Пешка a2');
  await page.goto('./#/data');
  await page.locator('input[type="file"]').setInputFiles(path);
  await page.getByRole('button', { name: 'Заменить данные на устройстве' }).tap();
  await expect(page.getByText('Данные из файла загружены.')).toBeVisible();
  await page.goto('./#/pieces');
  await expect(start(page, 'Ладья h1')).toHaveAttribute('aria-checked', 'true');
  await start(page, 'Конь g1').tap();
  await expect(page.locator('.storm-total')).toHaveText('1');
  await expect(page.getByRole('radio', { name: 'Золото' })).toHaveAttribute('aria-checked', 'true');
});

test('without a chosen piece, and in the practice of a trap, nothing is counted or marked', async ({ page }) => {
  await scriptedBot(page, ['e7e5']);
  await page.goto('./#/play');
  await expect(page.getByRole('link', { name: 'Выбрать фигуру' })).toBeVisible();
  await begin(page);
  await play(page, 'e2e4', 'white');
  await expect(badge(page)).toHaveCount(0);
  await expect(mark(page)).toHaveCount(0);

  await choose(page, 'Конь g1');
  await page.goto('./#/play/trap/fools-mate');
  await expect(page.locator('.board cg-board')).toBeVisible();
  await tapSquare(page, 'e7', 'black');
  await expect(badge(page)).toHaveCount(0);
  await expect(mark(page)).toHaveCount(0);
});
