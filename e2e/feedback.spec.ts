import { expect, test, type Page } from './test.ts';
import { expectNoSidewaysScroll, playMove, watchForErrors } from './helpers.ts';

declare global {
  interface Window {
    /** Lengths in seconds of the sounds that were started, and the vibrations asked for. */
    heard: number[];
    /** The volume each of them went through. */
    gains: number[];
    felt: string[];
  }
}

/** Lengths of the sounds in src/core/sound-synthesis.ts: every sound has its own. */
const LENGTH = { move: 0.2, capture: 0.26, castle: 0.34, wrong: 0.5, check: 0.6, end: 1.2, mate: 1.5 };

async function listen(page: Page): Promise<void> {
  await page.addInitScript(() => {
    window.heard = [];
    window.felt = [];
    window.gains = [];
    const connect = AudioNode.prototype.connect as (this: AudioNode, to: AudioNode) => AudioNode;
    AudioNode.prototype.connect = function (this: AudioNode, to: AudioNode) {
      if (to instanceof GainNode) window.gains.push(Math.round(to.gain.value * 100) / 100);
      return connect.call(this, to);
    } as typeof AudioNode.prototype.connect;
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

  // Three volumes; a tap lets one hear the new one at once, and the choice is kept.
  await expect(page.getByRole('radio', { name: 'Обычно' })).toBeChecked();
  await page.evaluate(() => (window.gains = []));
  for (const name of ['Тихо', 'Обычно', 'Громко']) {
    await page.getByRole('radio', { name }).tap();
    await expect.poll(() => heard(page)).toEqual([LENGTH.move]);
  }
  expect(await page.evaluate(() => window.gains)).toEqual([0.45, 1, 2.7]);
  await page.getByText('Звуки ходов', { exact: true }).tap();
  await expect(page.getByRole('radio', { name: 'Громко' })).toBeDisabled();
  await page.getByText('Вибрация на своих ходах').tap();
  // Written to the database before the page goes away.
  await page.waitForTimeout(300);
  await page.reload();
  await expect(page.getByLabel('Звуки ходов')).not.toBeChecked();
  await expect(page.getByLabel('Вибрация на своих ходах')).not.toBeChecked();
  await expect(page.getByRole('radio', { name: 'Громко' })).toBeChecked();
  await page.goto('./#/board');
  await playMove(page, 'e2e4', 'white');
  await expect(page.locator('.moves')).toContainText('e4');
  await page.waitForTimeout(300);
  expect(await heard(page)).toEqual([]);
  expect(await felt(page)).toEqual([]);

  // The first sound after switching on is not lost while the speaker wakes up.
  await page.goto('./#/settings');
  await page.getByText('Звуки ходов', { exact: true }).tap();
  await expect.poll(() => heard(page)).toEqual([LENGTH.move]);
  expect(problems, 'errors in the browser console').toEqual([]);
});

test('a wrong move, the answer and the mate of a trap have their own sounds', async ({ page }) => {
  await listen(page);
  await page.goto('./#/trap/fools-mate/learn');
  // 1.f3 is the opponent's: heard, not felt.
  await expect(page.locator('.learn-screen .status')).toHaveText('Ваш ход');
  await page.waitForTimeout(300);
  expect(await felt(page), 'the opponent moves without a vibration').toEqual([]);
  await heard(page);
  await playMove(page, 'a7a6', 'black');
  await expect.poll(() => heard(page)).toEqual([LENGTH.wrong]);
  expect(await felt(page)).toEqual(['8', '28,70,28']);
  await playMove(page, 'e7e5', 'black');
  await expect(page.locator('.move-current')).toHaveText(/g4/);
  await page.waitForTimeout(100);
  expect(await heard(page), 'own move and the answer').toEqual([LENGTH.move, LENGTH.move]);
  expect(await felt(page), 'only the own move').toEqual(['8', '14']);
  await playMove(page, 'd8h4', 'black');
  await expect.poll(() => heard(page)).toEqual([LENGTH.mate]);
});

test('nothing is heard while the app is in the background', async ({ page }) => {
  await listen(page);
  await page.goto('./#/trap/fools-mate/learn');
  await expect(page.locator('.learn-screen .status')).toHaveText('Ваш ход');
  await playMove(page, 'e7e5', 'black');
  // The phone is locked before the answer comes.
  const hide = (hidden: boolean) =>
    page.evaluate((value) => {
      Object.defineProperty(document, 'hidden', { value, configurable: true });
      document.dispatchEvent(new Event('visibilitychange'));
    }, hidden);
  await hide(true);
  await heard(page);
  await expect(page.locator('.move-current')).toHaveText(/g4/);
  await page.waitForTimeout(300);
  expect(await heard(page)).toEqual([]);
  await hide(false);
  await playMove(page, 'd8h4', 'black');
  await expect.poll(() => heard(page), { message: 'the speaker wakes up again' }).toEqual([LENGTH.mate]);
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
  const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd' | 'touchCancel', square?: string) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints: square ? [at(square)] : [] });
  const drag = async (from: string, over: string[]) => {
    await touch('touchStart', from);
    for (const square of over) {
      await touch('touchMove', square);
      await page.waitForTimeout(60);
    }
    await page.waitForTimeout(120);
  };

  await touch('touchStart', 'e2');
  await page.waitForTimeout(150);
  const held = await page.locator('.board piece.dragging').boundingBox();
  expect((held?.width ?? 0) / size, 'a tap alone changes nothing').toBeCloseTo(1, 1);
  await touch('touchEnd');
  await touch('touchStart', 'e2');
  await touch('touchEnd');

  await drag('e2', ['e3', 'e4']);
  const piece = await page.locator('.board piece.dragging').boundingBox();
  if (!piece) throw new Error('nothing is dragged');
  expect(piece.width / size, 'bigger than its square').toBeCloseTo(1.8, 1);
  expect(piece.x + piece.width / 2, 'over the finger').toBeCloseTo(at('e4').x, 0);
  expect((at('e4').y - (piece.y + piece.height / 2)) / size, 'above the finger').toBeCloseTo(0.75, 1);
  await expect(page.locator('.board square.move-dest.hover')).toHaveCount(1);
  const circle = await page.evaluate(() => {
    const square = document.querySelector('.board square.move-dest.hover');
    return square ? parseFloat(getComputedStyle(square, '::after').width) : 0;
  });
  expect(circle / size, 'the circle, in squares').toBeCloseTo(1.5, 1);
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
  // Counted without taking them out: the two may come in different polls.
  await expect.poll(() => page.evaluate(() => window.heard.length), { message: 'both moves' }).toBe(2);
  await heard(page);
  await drag('g1', ['g2', 'g4', 'g5']);
  // Every painted frame from letting go to the end of the way back.
  await page.evaluate(() => {
    const piece = document.querySelector('.board piece.dragging');
    const seen: number[] = [];
    Object.assign(window, { seen });
    const note = () => {
      if (piece) seen.push(Math.round(piece.getBoundingClientRect().bottom));
      if (seen.length < 60) requestAnimationFrame(() => setTimeout(note));
    };
    window.addEventListener('touchend', () => requestAnimationFrame(() => setTimeout(note)), { once: true });
  });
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
  const seen = await page.evaluate(() => (window as unknown as { seen: number[] }).seen);
  expect(seen.length).toBeGreaterThan(3);
  expect(seen[0], 'not painted at home first').toBeLessThan((seen.at(-1) ?? 0) - size);
  expect([...seen].sort((a, b) => a - b), 'only ever closer to home').toEqual(seen);

  // The system takes the touch away in the middle: nothing is left hanging.
  await drag('g1', ['g2', 'f3']);
  await touch('touchCancel');
  await expect(page.locator('.board piece.dragging')).toHaveCount(0);
  await expect(page.locator('.moves')).not.toContainText('Nf3');

  // chessground hides squares it no longer needs and leaves their old key on them. In a long
  // game such a square can come first in the page and take the light of the real one.
  await touch('touchStart', 'g1');
  await page.waitForTimeout(100);
  await page.evaluate(() => {
    const stale = document.createElement('square');
    stale.className = 'move-dest';
    stale.dataset['key'] = 'f3';
    stale.style.display = 'none';
    document.querySelector('.board cg-board')?.prepend(stale);
  });
  for (const square of ['g2', 'f3']) {
    await touch('touchMove', square);
    await page.waitForTimeout(60);
  }
  await expect(page.locator('.board square.move-dest.hover:visible')).toHaveCount(1);
  await touch('touchEnd');
  await expect(page.locator('.moves')).toContainText('Nf3');
});
