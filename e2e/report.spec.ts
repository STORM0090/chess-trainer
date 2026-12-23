import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from './test.ts';
import { chesscomFile, chesscomGame, MISSED_MATE } from '../tests/fixtures/chesscom.ts';
import { databaseName, expectNoSidewaysScroll, playMove, watchForErrors } from './helpers.ts';

declare global {
  interface Window {
    /** Lengths in seconds of the sounds that were started. */
    sounds: number[];
  }
}

// The engine analyses whole games here, and a CI machine is several times slower than a desktop.
test.setTimeout(150_000);

const LENGTH = { capture: 0.26, brilliant: 1.3 };
/** Legal's mate with the sacrifice of the queen; Black's 4...g6 and 5...Bxd1 are mistakes. */
const LEGAL = ['e4', 'e5', 'Nf3', 'd6', 'Bc4', 'Bg4', 'Nc3', 'g6', 'Nxe5', 'Bxd1', 'Bxf7+', 'Ke7', 'Nd5#'];
const FILE = chesscomFile([
  chesscomGame({ white: 'tester-name', black: 'rival-one', moves: LEGAL, day: 2 }),
  chesscomGame({ white: 'tester-name', black: 'rival-two', moves: MISSED_MATE, result: '*', day: 1 }),
]);

async function listen(page: Page): Promise<void> {
  await page.addInitScript(() => {
    window.sounds = [];
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      window.sounds.push(Math.round((this.buffer?.duration ?? 0) * 100) / 100);
      return start.apply(this, args);
    };
  });
}
const heard = (page: Page) => page.evaluate(() => window.sounds.splice(0));

async function chooseGame(page: Page, opponent: string): Promise<void> {
  await page.goto('./#/games');
  await page.getByRole('textbox').fill(FILE);
  await page.getByRole('button', { name: 'Прочитать' }).tap();
  await page.getByRole('radio', { name: /tester-name/ }).tap();
  await page.getByRole('button', { name: 'Разобрать одну партию' }).tap();
  await page.getByRole('link', { name: new RegExp(opponent) }).tap();
  await expect(page.getByRole('heading', { level: 1, name: 'Отчёт о партии' })).toBeVisible();
}
const finished = (page: Page) => expect(page.locator('[data-accuracy="own"]')).toHaveText(/%/, { timeout: 90_000 });
const next = (page: Page) => page.getByRole('button', { name: 'Вперёд' });
const title = (page: Page) => page.getByRole('heading', { level: 1 });

test('the report of a game, the badge on the board, and its sound', async ({ page }) => {
  const problems = watchForErrors(page);
  await listen(page);
  await page.goto('./#/games');
  await page.getByRole('textbox').fill(FILE);
  await page.getByRole('button', { name: 'Прочитать' }).tap();
  await page.getByRole('radio', { name: /tester-name/ }).tap();
  await page.getByRole('button', { name: 'Разобрать одну партию' }).tap();
  // Newest first: opponent, colour, date and length.
  const games = page.locator('.line-button');
  await expect(games).toHaveCount(2);
  await expect(games.first()).toContainText('rival-one');
  await expect(games.first()).toContainText('02.11.2026');
  await expect(games.first()).toContainText('7 ходов');
  await games.first().tap();
  await finished(page);
  await expect(page.getByText('rival-one')).toHaveCount(0);

  const row = page.locator('[data-row="brilliant"]');
  await expect(row).toContainText('Блестяще');
  await expect(row.getByRole('link')).toHaveCount(1);
  const own = parseInt((await page.locator('[data-accuracy="own"]').textContent()) ?? '');
  const rival = parseInt((await page.locator('[data-accuracy="rival"]').textContent()) ?? '');
  expect(own).toBeGreaterThan(rival);
  await expectNoSidewaysScroll(page);

  // The number opens the move: the board jumps, so the badge is heard without a knock.
  await heard(page);
  await row.getByRole('link', { name: /Вы, Блестяще: 1/ }).tap();
  await expect(title(page)).toHaveText('Ход 5 белых');
  await expect(page.getByText('Жертва ферзя: позиция не хуже.')).toBeVisible();
  await expect(page.locator('.report-mark [data-badge="brilliant"]')).toBeVisible();
  await expect.poll(() => heard(page)).toEqual([LENGTH.brilliant]);

  // Everything fits a phone without scrolling, and the board has the full width.
  const size = await page.evaluate(() => ({
    over: document.documentElement.scrollHeight - document.documentElement.clientHeight,
    board: document.querySelector('.board')?.clientWidth,
  }));
  expect(size.over, 'no scrolling').toBeLessThanOrEqual(0);
  expect(size.board).toBe(384);

  // Back is silent; forward is the knock of the piece and then the badge.
  await page.getByRole('button', { name: 'Назад' }).tap();
  await expect(title(page)).toHaveText('Ход 4 чёрных');
  await page.waitForTimeout(400);
  expect(await heard(page)).toEqual([]);
  await next(page).tap();
  await expect.poll(() => page.evaluate(() => window.sounds.length)).toBe(2);
  expect(await heard(page)).toEqual([LENGTH.capture, LENGTH.brilliant]);

  // The badge moves with a turned board.
  const place = () => page.locator('.report-mark').boundingBox();
  const before = await place();
  await page.getByRole('button', { name: 'Повернуть' }).tap();
  expect((await place())?.y).not.toBe(before?.y);

  // The switch of the sounds holds for badges too, and a review survives a look at the settings.
  await page.goto('./#/settings');
  await page.getByText('Звуки ходов', { exact: true }).tap();
  await heard(page);
  await page.goto('./#/report/moves');
  await page.getByRole('button', { name: 'Назад' }).tap();
  await next(page).tap();
  await expect(title(page)).toHaveText('Ход 5 белых');
  await page.waitForTimeout(400);
  expect(await heard(page)).toEqual([]);

  // The queen was taken: Black allows mate in two.
  await next(page).tap();
  await expect(page.getByText('После этого хода можно поставить мат в 2 хода.')).toBeVisible();

  // Back in the report, and from there back to the list of games.
  await page.getByRole('link', { name: 'Отчёт' }).tap();
  await expect(row).toBeVisible();
  await page.getByRole('link', { name: 'К моим партиям' }).tap();
  await expect(games).toHaveCount(2);
  expect(problems, 'errors in the browser console').toEqual([]);
});

test('a mistake: the next one, the best move, and finding it oneself', async ({ page }) => {
  const problems = watchForErrors(page);
  await chooseGame(page, 'rival-two');
  // The game can be opened while the engine works.
  await page.getByRole('link', { name: 'Смотреть партию' }).tap();
  await expect(title(page)).toHaveText('Ход 1 белых');
  // Badges that arrive do not push the current move out of the row.
  const far = page.locator('.report-move').nth(7);
  await far.evaluate((button: HTMLElement) => button.click());
  await expect(far.locator('svg')).toBeVisible({ timeout: 60_000 });
  await expect(far).toBeInViewport({ ratio: 1 });
  await page.getByRole('link', { name: 'Отчёт' }).tap();
  await finished(page);
  await page.getByRole('link', { name: 'Смотреть партию' }).tap();

  await page.getByRole('button', { name: 'Следующая ошибка' }).tap();
  await expect(title(page)).toHaveText('Ход 5 белых');
  await expect(page.getByText('Упущен мат', { exact: true })).toBeVisible();
  await expect(page.getByText('Здесь был мат в 1 ход.')).toBeVisible();
  // No arrow before it is asked for.
  await expect(page.locator('.board svg line')).toHaveCount(0);

  await page.getByRole('button', { name: 'Найди сам' }).tap();
  await expect(page.getByText('Найдите ход сильнее. Ходят белые.')).toBeVisible();
  await playMove(page, 'a2a3', 'white');
  await expect(page.getByText('a3: есть ход сильнее. Попробуйте ещё раз.')).toBeVisible();
  await playMove(page, 'f3f6', 'white');
  await expect(page.getByText('Qf6: есть ход сильнее. Попробуйте ещё раз.')).toBeVisible({ timeout: 20_000 });
  await playMove(page, 'f3f7', 'white');
  await expect(page.getByText('Верно: Qxf7# — хороший ход.')).toBeVisible();

  await page.getByRole('button', { name: 'Показать лучший ход' }).tap();
  await expect(page.getByText('Сильнее было Qxf7#, а не a3.')).toBeVisible();
  await expect(page.locator('.board svg line')).not.toHaveCount(0);
  await page.getByRole('button', { name: 'К партии' }).tap();
  await expect(page.getByText('Здесь был мат в 1 ход.')).toBeVisible();
  await expect(page.locator('.board svg line')).toHaveCount(0);

  // Nothing of the game is kept: not on the device, not in the progress file.
  await page.goto('./#/data');
  const downloading = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Сохранить файл' }).tap();
  const file = await readFile(await (await downloading).path(), 'utf8');
  const stored = await page.evaluate(
    (name) =>
      new Promise<string>((resolve, reject) => {
        const open = indexedDB.open(name);
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const db = open.result;
          const names = [...db.objectStoreNames];
          const tx = db.transaction(names);
          const requests = names.map((store) => tx.objectStore(store).getAll());
          tx.oncomplete = () => {
            resolve(JSON.stringify([db.version, requests.map((request) => request.result), { ...localStorage }]));
            db.close();
          };
        };
      }),
    databaseName,
  );
  for (const text of [file, stored]) {
    for (const name of ['tester-name', 'rival-one', 'rival-two']) expect(text).not.toContain(name);
  }
  expect(JSON.parse(stored)[0], 'the version of the database').toBe(4);

  // The diagnostics know how fast it was; after a restart there is no review any more.
  await page.goto('./#/diag');
  await expect(page.getByRole('heading', { name: 'Последний разбор партии' })).toBeVisible();
  await page.goto('./#/report');
  await page.reload();
  await expect(page.getByText('Разбор не сохраняется после закрытия приложения.')).toBeVisible();
  expect(problems, 'errors in the browser console').toEqual([]);
});

test('a review that ends just while the report opens is shown as finished', async ({ page }) => {
  // The effects of a new screen run in a timeout without a delay. Made slow, the last search ends before them.
  await page.addInitScript(() => {
    const original = window.setTimeout;
    const slow = (handler: () => void, delay?: number) =>
      original(handler, delay === undefined && document.documentElement.dataset.slow ? 3_000 : delay);
    window.setTimeout = slow as typeof window.setTimeout;
  });
  await chooseGame(page, 'rival-two');
  await page.getByRole('link', { name: 'Смотреть партию' }).tap();
  // The last move but one has its badge; the engine is at the last one.
  await expect(page.locator('.report-move').nth(7).locator('svg')).toBeVisible({ timeout: 60_000 });
  await page.evaluate(() => (document.documentElement.dataset.slow = '1'));
  await page.getByRole('link', { name: 'Отчёт' }).tap();
  await expect(title(page)).toHaveText('Отчёт о партии');
  await expect(page.locator('[data-accuracy="own"]')).toHaveText(/%/, { timeout: 15_000 });
});

test('a game with the bot is reviewed after it, resigned or not', async ({ page }) => {
  const problems = watchForErrors(page);
  await page.goto('./#/play');
  const start = page.getByRole('button', { name: 'Начать партию' });
  await expect(start).toBeEnabled({ timeout: 30_000 });
  await start.tap();
  await playMove(page, 'f2f3', 'white');
  await expect(page.locator('.movelist-item')).toHaveCount(2, { timeout: 15_000 });
  await page.getByRole('button', { name: 'Сдаться' }).tap();
  await page.getByRole('link', { name: 'Разобрать' }).tap();
  await finished(page);
  await expect(page.locator('[data-accuracy="rival"]')).toHaveText(/%/);
  await page.getByRole('link', { name: 'Смотреть партию' }).tap();
  await expect(page.locator('.report-move')).toHaveCount(2);
  await page.getByRole('link', { name: 'Отчёт' }).tap();
  await page.getByRole('link', { name: 'К игре с ботом' }).tap();
  await expect(start).toBeVisible();
  expect(problems, 'errors in the browser console').toEqual([]);
});
