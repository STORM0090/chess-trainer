import { expect, test, type Page } from './test.ts';
import { expectNoSidewaysScroll, playMove, tapSquare, watchForErrors } from './helpers.ts';

const choice = (page: Page, group: string, name: string) =>
  page.getByRole('radiogroup', { name: group, exact: true }).getByRole('radio', { name, exact: true });

/** The pictures that an element shows. */
const pictureOf = (page: Page, selector: string) =>
  page.locator(selector).first().evaluate((element) => getComputedStyle(element).backgroundImage);

/** The squares of the board that have a piece of this kind. */
const squaresOf = (page: Page, piece: string) =>
  page.locator(`.board piece.${piece}`).evaluateAll((list) => list.map((one) => (one as HTMLElement & { cgKey: string }).cgKey).sort());

test('a style for pieces and board: ready-made, mixed, and still there after a restart', async ({ page }) => {
  const problems = watchForErrors(page);
  await page.goto('./#/more');
  await page.getByRole('link', { name: /Оформление/ }).tap();
  await expect(page.getByRole('heading', { level: 1, name: 'Оформление' })).toBeVisible();
  await expect(choice(page, 'Готовый стиль', 'Классика')).toHaveAttribute('aria-checked', 'true');
  await expectNoSidewaysScroll(page);
  const classic = await pictureOf(page, '.board piece.white.knight');

  // Pieces and board change together.
  const plain = await pictureOf(page, '.board cg-board');
  await choice(page, 'Готовый стиль', 'Киберпанк').tap();
  await expect(choice(page, 'Готовый стиль', 'Киберпанк')).toHaveAttribute('aria-checked', 'true');
  await expect.poll(() => pictureOf(page, '.board piece.white.knight')).not.toBe(classic);
  const neon = await pictureOf(page, '.board piece.white.knight');
  const dark = await pictureOf(page, '.board cg-board');
  expect(dark).not.toBe(plain);

  // The board of another style: no ready-made one is chosen any more.
  await choice(page, 'Только доска', 'Турнирный').tap();
  await expect(page.getByText('Сейчас своё сочетание. Фигуры: Киберпанк. Доска: Турнирный.')).toBeVisible();
  await expect(page.getByRole('radiogroup', { name: 'Готовый стиль' }).getByRole('radio', { checked: true })).toHaveCount(0);
  await expect.poll(() => pictureOf(page, '.board cg-board')).not.toBe(dark);
  expect(await pictureOf(page, '.board piece.white.knight')).toBe(neon);
  const board = await pictureOf(page, '.board cg-board');

  // A piece on the sample can be moved, and goes back.
  await tapSquare(page, 'b8', 'white');
  await expect(page.locator('.board square.selected')).toHaveCount(1);
  await expect(page.locator('.board square.move-dest')).toHaveCount(2);
  await tapSquare(page, 'b8', 'white');
  await playMove(page, 'b8c6', 'white');
  await expect.poll(() => squaresOf(page, 'black.knight')).toEqual(['b8', 'g8']);

  // After a restart the exercises are shown like this, and so is the choice of a promotion.
  await page.goto('./#/board');
  await page.reload();
  await expect.poll(() => pictureOf(page, '.board piece.white.knight')).toBe(neon);
  expect(await pictureOf(page, '.board cg-board')).toBe(board);
  for (const move of ['a2a4', 'b7b5', 'a4b5', 'a7a6', 'b5a6', 'c8b7', 'a6b7', 'h7h5', 'b7a8']) await playMove(page, move, 'white');
  await expect(page.getByRole('dialog')).toBeVisible();
  expect(await pictureOf(page, '.promotion-piece.queen')).toContain(board);
  await page.getByRole('button', { name: 'Конь' }).tap();
  await expect.poll(() => squaresOf(page, 'white.knight')).toEqual(['a8', 'b1', 'g1']);

  // Back to the classic look: the same pieces as at the beginning.
  await page.goto('./#/style');
  await choice(page, 'Готовый стиль', 'Классика').tap();
  await expect.poll(() => pictureOf(page, '.board piece.white.knight')).toBe(classic);
  expect(await pictureOf(page, '.board cg-board')).not.toBe(board);
  expect(problems, 'errors in the browser console').toEqual([]);
});

test('the choices stay under the finger when a line of text changes', async ({ page }) => {
  await page.goto('./#/style');
  const place = async () => (await choice(page, 'Только фигуры', 'Ретро').boundingBox())?.y;
  await choice(page, 'Готовый стиль', 'Классика').tap();
  const before = await place();
  await choice(page, 'Только доска', 'Минимализм').tap();
  await choice(page, 'Только фигуры', 'Турнирный').tap();
  await expect(page.getByText('Сейчас своё сочетание. Фигуры: Турнирный. Доска: Минимализм.')).toBeVisible();
  const scrolled = await page.evaluate(() => window.scrollY);
  await page.evaluate(() => window.scrollTo(0, 0));
  expect(await place()).toBe(before);
  // Two taps on the same spot, down on the page.
  await page.evaluate((top) => window.scrollTo(0, top), scrolled);
  await choice(page, 'Готовый стиль', 'Классика').tap();
  await choice(page, 'Только фигуры', 'Минимализм').scrollIntoViewIfNeeded();
  const box = await choice(page, 'Только фигуры', 'Минимализм').boundingBox();
  if (!box) throw new Error('No button');
  for (let i = 0; i < 2; i++) await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
  await expect(choice(page, 'Только фигуры', 'Минимализм')).toHaveAttribute('aria-checked', 'true');
});

test('a style sheet that did not come is asked for again, without a new start', async ({ page }) => {
  let asked = 0;
  await page.route(/\/tournament-[^/]*\.css$/, (route) => (++asked === 1 ? route.abort() : route.continue()));
  await page.goto('./#/style');
  await expect(page.getByText(/^Не удалось открыть/)).toBeVisible();
  await page.goto('./#/more');
  await page.getByRole('link', { name: /Оформление/ }).tap();
  await expect(page.getByRole('heading', { level: 1, name: 'Оформление' })).toBeVisible();
  const classic = await pictureOf(page, '.board piece.white.knight');
  await choice(page, 'Готовый стиль', 'Турнирный').tap();
  await expect.poll(() => pictureOf(page, '.board piece.white.knight')).not.toBe(classic);
  expect(asked).toBe(2);
});

test('whoever had chosen the realistic style, which is gone, sees the classic one', async ({ page }) => {
  await page.goto('./#/style');
  await choice(page, 'Готовый стиль', 'Ретро').tap();
  await expect(page.locator('html')).toHaveAttribute('data-pieces', 'retro');
  // The settings as an earlier build of M12 left them.
  await page.evaluate(async () => {
    const [found] = await indexedDB.databases();
    const db = await new Promise<IDBDatabase>((done, fail) => {
      const opening = indexedDB.open(found?.name ?? '');
      opening.onsuccess = () => done(opening.result);
      opening.onerror = () => fail(opening.error);
    });
    const store = db.transaction('settings', 'readwrite').objectStore('settings');
    await new Promise<void>((done) => {
      const reading = store.get('settings');
      reading.onsuccess = () => (store.put({ ...reading.result, pieces: 'realistic', board: 'realistic' }, 'settings').onsuccess = () => done());
    });
    db.close();
  });
  await page.reload();
  await expect(choice(page, 'Готовый стиль', 'Классика')).toHaveAttribute('aria-checked', 'true');
  await expect(page.locator('html')).toHaveAttribute('data-pieces', 'classic');
  await expect(page.locator('html')).toHaveAttribute('data-board', 'classic');
  await expect(page.locator('.board piece.white.knight').first()).toBeVisible();
});

test('all five styles show pieces of their own, and the board stays in sight under the finger', async ({ page }) => {
  await page.goto('./#/style');
  const seen = new Set<string>();
  for (const name of ['Классика', 'Ретро', 'Киберпанк', 'Турнирный', 'Минимализм']) {
    await choice(page, 'Только фигуры', name).tap();
    await expect(choice(page, 'Только фигуры', name)).toHaveAttribute('aria-checked', 'true');
    await expect
      .poll(async () => {
        const shown = await pictureOf(page, '.board piece.black.queen');
        return shown.includes('url(') && !seen.has(shown);
      })
      .toBe(true);
    seen.add(await pictureOf(page, '.board piece.black.queen'));
    await expect(page.locator('.style-preview')).toBeInViewport({ ratio: 0.99 });
  }
  expect(seen.size).toBe(5);
});
