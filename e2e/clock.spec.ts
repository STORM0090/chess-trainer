import { readFile } from 'node:fs/promises';
import { dayOf, expect, test, type Page } from './test.ts';
import { databaseName, expectNoSidewaysScroll, playMove, tapSquare, watchForErrors } from './helpers.ts';

// These tests let the time jump.
test.use({ season: 'none' });

declare global {
  interface Window {
    /** While true, searches asked of the engine wait; `releaseSearch` lets them go. */
    holdSearch?: boolean;
    releaseSearch?: () => void;
  }
}

const moves = (page: Page) => page.locator('.movelist-item');
const status = (page: Page) => page.locator('.learn-screen .status');
/** The squares of a move made ahead; the board keeps old squares in the page and hides them. */
const ahead = (page: Page) => page.locator('.board square.current-premove').filter({ visible: true });
const clock = (page: Page, who: 'Бот' | 'Вы') => page.locator('.clock-row', { hasText: who }).getByRole('timer');

async function start(page: Page, control: string, side = 'Белые'): Promise<void> {
  // Makes the app's time jump on demand; otherwise it runs as usual.
  await page.clock.install({ time: dayOf() });
  await page.addInitScript(() => {
    // The bot takes its time (1.6 s for a first move in bullet), so a move ahead fits in.
    Math.random = () => 0.999;
    const post = Worker.prototype.postMessage;
    let waiting: (() => void)[] = [];
    Worker.prototype.postMessage = function (this: Worker, ...message: unknown[]) {
      const send = () => Reflect.apply(post, this, message);
      if (window.holdSearch && String(message[0]).startsWith('go')) waiting.push(send);
      else send();
    } as typeof post;
    window.releaseSearch = () => {
      window.holdSearch = false;
      waiting.forEach((send) => send());
      waiting = [];
    };
  });
  await page.goto('./#/play');
  await page.getByRole('radio', { name: control }).tap();
  await page.getByRole('radio', { name: side }).tap();
  const button = page.getByRole('button', { name: 'Начать партию' });
  await expect(button).toBeEnabled({ timeout: 30_000 });
  await button.tap();
}

test('bullet: a move ahead is played, dropped or cancelled, and the time runs out', async ({ page }) => {
  const problems = watchForErrors(page);
  await start(page, 'Пуля');
  await expect(clock(page, 'Вы')).toHaveText('1:00');
  await expect(page.getByRole('button', { name: 'Вернуть ход' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Подсказка' })).toHaveCount(0);

  // Played: the move is on the board right after the answer to the first one.
  await playMove(page, 'e2e4', 'white');
  await playMove(page, 'g1f3', 'white');
  await expect(ahead(page)).toHaveCount(2);
  await expect(moves(page)).toHaveCount(1);
  await expect(moves(page).nth(2)).toHaveText(/Nf3/);
  await expect(ahead(page)).toHaveCount(0);

  // Cancelled by a tap on the board.
  await playMove(page, 'f1e2', 'white');
  await expect(ahead(page)).toHaveCount(2);
  await tapSquare(page, 'e5', 'white');
  await expect(ahead(page)).toHaveCount(0);
  await expect(moves(page)).toHaveCount(4);
  await expect(status(page)).toHaveText(/Ваш ход/);
  await expect(clock(page, 'Вы')).toHaveClass(/clock-running/);

  // Dropped: the pawn can take on h3 only when something stands there, and nothing can come.
  await playMove(page, 'a2a3', 'white');
  await playMove(page, 'g2h3', 'white');
  await expect(ahead(page)).toHaveCount(2);
  await expect(moves(page)).toHaveCount(6);
  await expect(ahead(page)).toHaveCount(0);
  await expect(status(page)).toHaveText(/Ваш ход/);
  await expectNoSidewaysScroll(page);

  // The page sleeps for a minute and wakes up.
  await page.clock.fastForward(61_000);
  await expect(status(page)).toHaveText('Ваше время вышло. Бот выиграл');
  await expect(clock(page, 'Вы')).toHaveText('0:00.0');
  await expect(page.getByText('Пуля не меняет уровень бота.')).toBeVisible();
  // The board is closed.
  await playMove(page, 'b2b3', 'white');
  await expect(moves(page)).toHaveCount(6);

  // The same clocks and the same level again.
  await page.getByRole('button', { name: 'Ещё партия' }).tap();
  await expect(clock(page, 'Вы')).toHaveText('1:00');
  await expect(moves(page)).toHaveCount(0);
  expect(problems, 'errors in the browser console').toEqual([]);
});

test('bullet: the bot loses when its search outlasts its time', async ({ page }) => {
  await start(page, 'Пуля', 'Чёрные');
  await expect(moves(page)).toHaveCount(1);
  // Two searches of half a minute: after a whole minute the engine itself counts as dead.
  const slowAnswer = async (move: string) => {
    await page.evaluate(() => {
      window.holdSearch = true;
    });
    await playMove(page, move, 'black');
    await expect(clock(page, 'Бот')).toHaveClass(/clock-running/);
    await page.clock.fastForward(31_000);
    await page.evaluate(() => window.releaseSearch?.());
  };
  await slowAnswer('a7a6');
  await expect(moves(page)).toHaveCount(3);
  await expect(clock(page, 'Бот')).toHaveText(/^0:2\d$/);
  await slowAnswer('h7h6');
  await expect(status(page)).toHaveText('У бота вышло время. Вы выиграли');
  await expect(page.getByText('Победа!')).toBeVisible();
  await expect(page.getByText('Пуля не меняет уровень бота.')).toBeVisible();
});

test('ten minutes: the screen dark for twenty seconds costs the player, not the bot', async ({ page }) => {
  await start(page, '10 минут', 'Чёрные');
  await expect(clock(page, 'Бот')).toHaveText('10:00');
  // The first move of each side is free. The bot may take several seconds for its move.
  await page.clock.runFor(8000);
  await expect(moves(page)).toHaveCount(1);
  await expect(page.getByRole('button', { name: 'Вернуть ход' })).toHaveCount(0);
  await page.evaluate(() => {
    window.holdSearch = true;
  });
  await playMove(page, 'e7e5', 'black');
  await expect(clock(page, 'Бот')).toHaveClass(/clock-running/);
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { value: true, configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.clock.fastForward(20_000);
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { value: false, configurable: true });
    window.releaseSearch?.();
  });
  await expect(moves(page)).toHaveCount(3);
  await expect(clock(page, 'Вы')).toHaveClass(/clock-running/);
  // The bot is charged its own thinking (at most 6.6 s here), the player the rest.
  await expect(clock(page, 'Бот')).toHaveText(/^9:5[3-9]$/);
  await expect(clock(page, 'Вы')).toHaveText(/^9:4\d$/);

  // The result moves the level, as without a clock.
  await page.getByRole('button', { name: 'Сдаться' }).tap();
  await expect(page.getByText('Следующая партия: снова уровень 1.')).toBeVisible();
  const stopped = await clock(page, 'Вы').textContent();
  await page.clock.fastForward(5000);
  await expect(clock(page, 'Вы')).toHaveText(stopped ?? '');
});

test('no clock: a hint shows the piece and then the move, a move is taken back', async ({ page }) => {
  const problems = watchForErrors(page);
  await start(page, 'Без часов');
  const back = page.getByRole('button', { name: 'Вернуть ход' });
  await expect(back).toBeDisabled();
  await expect(page.getByRole('timer')).toHaveCount(0);
  await playMove(page, 'e2e4', 'white');
  await expect(moves(page)).toHaveCount(2);

  await page.getByRole('button', { name: 'Подсказка' }).tap();
  await expect(page.getByText('Ходит отмеченная фигура.')).toBeVisible();
  await expect(page.locator('.board svg.cg-shapes circle')).toHaveCount(1);
  await page.getByRole('button', { name: 'Показать ход' }).tap();
  await expect(page.getByText('Ход показан стрелкой. Сделайте его.')).toBeVisible();
  await expect(page.locator('.board svg.cg-shapes line')).toHaveCount(1);
  await expectNoSidewaysScroll(page);

  await playMove(page, 'g1f3', 'white');
  await expect(page.locator('.board svg.cg-shapes line')).toHaveCount(0);
  await expect(moves(page)).toHaveCount(4);
  await back.tap();
  await expect(moves(page)).toHaveCount(2);
  await back.tap();
  await expect(moves(page)).toHaveCount(0);
  await expect(back).toBeDisabled();
  await playMove(page, 'd2d4', 'white');
  await expect(moves(page)).toHaveCount(2);
  await expect(moves(page).first()).toHaveText(/d4/);

  await page.getByRole('button', { name: 'Сдаться' }).tap();
  await expect(page.getByText('Был возврат хода или подсказка, поэтому уровень бота не меняется.')).toBeVisible();
  expect(problems, 'errors in the browser console').toEqual([]);
});

test('in the lines of a trap the hint is the move of the trap', async ({ page }) => {
  await page.addInitScript(() => {
    Math.random = () => 0;
  });
  await page.goto('./#/play/trap/fools-mate');
  await expect(status(page)).toHaveText('Ваш ход', { timeout: 30_000 });
  await playMove(page, 'e7e5', 'black');
  await expect(moves(page)).toHaveCount(3);
  await page.getByRole('button', { name: 'Подсказка' }).tap();
  await page.getByRole('button', { name: 'Показать ход' }).tap();
  await expect(page.getByText('Ход показан стрелкой. Сделайте его.')).toBeVisible();
  // Back to the first move: the game is still in the lines.
  await page.getByRole('button', { name: 'Вернуть ход' }).tap();
  await expect(moves(page)).toHaveCount(1);
  await expect(page.getByText('Бот играет по вариантам ловушки.')).toBeVisible();
});

/** The time control in the database. */
const saved = (page: Page) =>
  page.evaluate(
    (name) =>
      new Promise<string | undefined>((resolve, reject) => {
        const open = indexedDB.open(name);
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const read = open.result.transaction('settings').objectStore('settings').get('settings');
          read.onsuccess = () => {
            open.result.close();
            resolve((read.result as { timeControl?: string } | undefined)?.timeControl);
          };
          read.onerror = () => reject(read.error);
        };
      }),
    databaseName,
  );

test('the time control is kept and goes into the progress file', async ({ page }) => {
  await page.goto('./#/play');
  await page.getByRole('radio', { name: '10 минут' }).tap();
  // A reload in the same instant would cut the write off.
  await expect.poll(() => saved(page)).toBe('ten');
  await page.reload();
  await expect(page.getByRole('radio', { name: '10 минут' })).toHaveAttribute('aria-checked', 'true');
  await page.goto('./#/data');
  const downloading = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Сохранить файл' }).tap();
  const file = JSON.parse(await readFile(await (await downloading).path(), 'utf8')) as {
    format: number;
    data: { settings: { timeControl: string } };
  };
  expect(file.format).toBe(11);
  expect(file.data.settings.timeControl).toBe('ten');
});
