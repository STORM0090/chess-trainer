import { expect, test, type Page } from '@playwright/test';
import { expectNoSidewaysScroll, playMove, watchForErrors } from './helpers.ts';

declare global {
  interface Window {
    /** Lengths in seconds of the sounds that were started, and the vibrations asked for. */
    heard: number[];
    felt: string[];
  }
}

/** Lengths of the sounds in src/core/sound-synthesis.ts: every sound has its own. */
const LENGTH = { move: 0.2, capture: 0.26, castle: 0.34, wrong: 0.5, check: 0.6, end: 1.2, mate: 1.5 };

async function listen(page: Page): Promise<void> {
  await page.addInitScript(() => {
    window.heard = [];
    window.felt = [];
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      window.heard.push(Math.round((this.buffer?.duration ?? 0) * 100) / 100);
      return start.apply(this, args);
    };
    navigator.vibrate = (pattern) => {
      window.felt.push(String(pattern));
      return true;
    };
  });
}

const heard = (page: Page) => page.evaluate(() => window.heard.splice(0));
const felt = (page: Page) => page.evaluate(() => window.felt.splice(0));

test('moves are heard and felt, and both switches work and are kept', async ({ page }) => {
  const problems = watchForErrors(page);
  await listen(page);
  await page.goto('./#/board');
  await playMove(page, 'e2e4', 'white');
  await expect.poll(() => heard(page)).toEqual([LENGTH.move]);
  expect(await felt(page), 'a tick on taking the piece, then the move').toEqual(['8', '14']);
  await playMove(page, 'd7d5', 'white');
  await expect.poll(() => heard(page)).toEqual([LENGTH.move]);
  await felt(page);
  await playMove(page, 'e4d5', 'white');
  await expect.poll(() => heard(page)).toEqual([LENGTH.capture]);
  expect(await felt(page)).toEqual(['8', '32']);
  await page.getByRole('button', { name: 'Отменить ход' }).tap();
  await page.waitForTimeout(300);
  expect(await heard(page), 'a step back is silent').toEqual([]);

  await page.goto('./#/settings');
  await page.getByText('Послушать звуки').tap();
  await page.getByRole('button', { name: 'Мат', exact: true }).tap();
  await expect.poll(() => heard(page)).toEqual([LENGTH.mate]);
  await expectNoSidewaysScroll(page);
  await page.getByText('Звуки ходов').tap();
  await page.getByText('Вибрация на своих ходах').tap();
  // Written to the database before the page goes away.
  await page.waitForTimeout(300);
  await page.reload();
  await expect(page.getByLabel('Звуки ходов')).not.toBeChecked();
  await expect(page.getByLabel('Вибрация на своих ходах')).not.toBeChecked();
  await page.goto('./#/board');
  await playMove(page, 'e2e4', 'white');
  await expect(page.locator('.moves')).toContainText('e4');
  await page.waitForTimeout(300);
  expect(await heard(page)).toEqual([]);
  expect(await felt(page)).toEqual([]);

  // The first sound after switching on is not lost while the speaker wakes up.
  await page.goto('./#/settings');
  await page.getByText('Звуки ходов').tap();
  await expect.poll(() => heard(page)).toEqual([LENGTH.move]);
  expect(problems, 'errors in the browser console').toEqual([]);
});

test('a wrong move, the answer and the mate of a trap have their own sounds', async ({ page }) => {
  await listen(page);
  await page.goto('./#/trap/fools-mate/learn');
  // 1.f3 is the opponent's: heard, not felt.
  await expect(page.locator('.learn-screen .status')).toHaveText('Ваш ход');
  await playMove(page, 'a7a6', 'black');
  await expect.poll(async () => (await heard(page)).at(-1)).toBe(LENGTH.wrong);
  expect((await felt(page)).at(-1)).toBe('28,70,28');
  await playMove(page, 'e7e5', 'black');
  await expect.poll(async () => (await heard(page)).length, { message: 'own move and the answer' }).toBeGreaterThan(0);
  await expect(page.locator('.move-current')).toHaveText(/g4/);
  await heard(page);
  await playMove(page, 'd8h4', 'black');
  await expect.poll(() => heard(page)).toEqual([LENGTH.mate]);
});

test('a dragged piece grows above the finger, lights the target and glides back', async ({ page }) => {
  await listen(page);
  await page.goto('./#/board');
  const board = page.locator('.board cg-board');
  const box = await board.boundingBox();
  if (!box) throw new Error('no board');
  const size = box.width / 8;
  const at = (square: string) => ({
    x: box.x + (square.charCodeAt(0) - 96.5) * size,
    y: box.y + (8.5 - Number(square[1])) * size,
  });
  const cdp = await page.context().newCDPSession(page);
  const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', square?: string) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints: square ? [at(square)] : [] });
  const drag = async (from: string, over: string[]) => {
    await touch('touchStart', from);
    for (const square of over) {
      await touch('touchMove', square);
      await page.waitForTimeout(60);
    }
    await page.waitForTimeout(120);
  };

  await drag('e2', ['e3', 'e4']);
  const piece = await page.locator('.board piece.dragging').boundingBox();
  if (!piece) throw new Error('nothing is dragged');
  expect(piece.width / size, 'bigger than its square').toBeCloseTo(1.8, 1);
  expect(piece.x + piece.width / 2, 'over the finger').toBeCloseTo(at('e4').x, 0);
  expect((at('e4').y - (piece.y + piece.height / 2)) / size, 'above the finger').toBeCloseTo(0.75, 1);
  await expect(page.locator('.board square.move-dest.hover')).toHaveCount(1);
  await touch('touchEnd');
  await expect(page.locator('.moves')).toContainText('e4');
  await expect(page.locator('.board piece.dragging')).toHaveCount(0);

  // The edge of the screen: the piece hangs over it, the page does not get wider.
  await drag('h7', ['h6', 'h5']);
  await expectNoSidewaysScroll(page);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  await touch('touchEnd');
  await expect(page.locator('.moves')).toContainText('h5');

  // Not a legal square: no move, no sound, and the piece is on its way home.
  await heard(page);
  await drag('g1', ['g2', 'g4', 'g5']);
  await touch('touchEnd');
  await expect
    .poll(() => page.evaluate(() => document.querySelector('.board')?.getAnimations({ subtree: true }).length ?? 0), {
      intervals: [10],
    })
    .toBeGreaterThan(0);
  await page.waitForTimeout(400);
  expect(await heard(page)).toEqual([]);
  await expect(page.locator('.moves')).not.toContainText('Ng5');
  const home = await page.locator('.board piece.white.knight:not(.ghost)').last().boundingBox();
  expect(home?.width ?? 0).toBeCloseTo(size, 0);
});
