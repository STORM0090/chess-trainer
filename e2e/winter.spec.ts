import { expect, test, type Page } from './test.ts';
import { expectNoSidewaysScroll, playMove, watchForErrors } from './helpers.ts';

test.use({ season: 'winter' });

declare global {
  interface Window {
    /** Lengths in seconds of the sounds that were started. */
    sounds: number[];
  }
}

/** Lengths of the sounds: every sound has its own. */
const LENGTH = { move: 0.2, crunch: 0.24, bells: 2.9 };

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
const sounds = (page: Page) => page.evaluate(() => window.sounds.splice(0));

/** Starts the practice of Fool's Mate against the bot: the player is Black, 1.f3 is played at once. */
async function startGame(page: Page): Promise<void> {
  await page.addInitScript(() => {
    // The bot takes the first line of the trap.
    Math.random = () => 0;
  });
  await page.goto('./#/play/trap/fools-mate');
  await expect(page.locator('.learn-screen .status')).toHaveText('Ваш ход', { timeout: 30_000 });
}

/**
 * How solid the snow on the ground is in the middle and in the corner of a square, on the board as
 * Black sees it: 0 is bare wood, 255 is snow.
 */
const groundAt = (page: Page, square: string) =>
  page.locator('.snow-ground').evaluate((node, name) => {
    const canvas = node as HTMLCanvasElement;
    const size = canvas.width / 8;
    const left = (7 - (name.charCodeAt(0) - 97)) * size;
    const top = (Number(name[1]) - 1) * size;
    const solid = (x: number, y: number) => canvas.getContext('2d')?.getImageData(Math.round(left + x * size), Math.round(top + y * size), 1, 1).data[3];
    return { middle: solid(0.5, 0.5), corner: solid(0.06, 0.06) };
  }, square);

/** The squares on which a piece has snow. */
const snowyPieces = (page: Page) =>
  page.locator('.board cg-board piece').evaluateAll((list) =>
    list
      .filter((piece) => (piece as HTMLElement).style.getPropertyValue('--snow') !== '')
      .map((piece) => (piece as HTMLElement & { cgKey: string }).cgKey)
      .sort(),
  );

/** What the canvas with the falling snow shows, as one number. */
const flakes = (page: Page) =>
  page.locator('.snow-air').evaluate((node) => {
    const canvas = node as HTMLCanvasElement;
    const data = canvas.getContext('2d')?.getImageData(0, 0, canvas.width, canvas.height).data ?? new Uint8ClampedArray();
    return data.reduce((sum, value, index) => (sum * 31 + value * (index % 977)) % 1_000_003, 7);
  });

const hide = (page: Page, hidden: boolean) =>
  page.evaluate((value) => {
    Object.defineProperty(document, 'hidden', { value, configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
  }, hidden);

const RANKS = (ranks: string) => [...'abcdefgh'].flatMap((file) => [...ranks].map((rank) => file + rank));

test('a game against the bot begins under snow; a piece shakes it off and treads it down', async ({ page }) => {
  const problems = watchForErrors(page);
  await listen(page);
  await startGame(page);
  // White has played f3. Everything else is covered.
  await expect.poll(() => snowyPieces(page)).toEqual(RANKS('1278').filter((square) => square !== 'f2').sort());
  expect(await groundAt(page, 'f3')).toEqual({ middle: 0, corner: 255 });
  expect(await groundAt(page, 'f2')).toEqual({ middle: 0, corner: 255 });
  expect(await groundAt(page, 'e5')).toEqual({ middle: 255, corner: 255 });
  await sounds(page);

  await playMove(page, 'e7e5', 'black');
  await expect(page.locator('.movelist-item')).toHaveCount(3);
  // e5, and g4 as the bot's answer: each with a knock and a crunch.
  await expect.poll(async () => (await snowyPieces(page)).length).toBe(29);
  expect(await snowyPieces(page)).not.toContain('e5');
  for (const square of ['e7', 'e5', 'g2', 'g4']) expect(await groundAt(page, square), square).toEqual({ middle: 0, corner: 255 });
  expect(await sounds(page)).toEqual([LENGTH.move, LENGTH.crunch, LENGTH.move, LENGTH.crunch]);
  await expectNoSidewaysScroll(page);
  expect(problems, 'errors in the browser console').toEqual([]);
});

test('on the other boards snow only falls, and stops with the page', async ({ page }) => {
  await listen(page);
  await page.goto('./#/board');
  await expect(page.locator('.snow-air')).toBeVisible();
  const before = await flakes(page);
  await expect.poll(() => flakes(page)).not.toBe(before);
  await playMove(page, 'e2e4', 'white');
  await expect.poll(() => sounds(page), { message: 'no crunch without snow on the squares' }).toEqual([LENGTH.move]);
  await expect(page.locator('.snow-ground')).toHaveCount(0);
  expect(await snowyPieces(page)).toEqual([]);

  await hide(page, true);
  await page.waitForTimeout(100);
  const still = await flakes(page);
  await page.waitForTimeout(400);
  expect(await flakes(page), 'nothing is drawn in the background').toBe(still);
  await hide(page, false);
  await expect.poll(() => flakes(page)).not.toBe(still);
});

test('nothing moves for whoever asked the device for less motion, and the snow still lies', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await startGame(page);
  await expect.poll(async () => (await snowyPieces(page)).length).toBe(31);
  expect(await groundAt(page, 'e5')).toEqual({ middle: 255, corner: 255 });
  await expect(page.locator('.snow-air')).toHaveCount(0);
});

test('the switches: no snow for this winter, no bells, and both are kept', async ({ page }) => {
  await listen(page);
  await page.goto('./#/settings');
  await expect(page.getByRole('heading', { name: 'Зимний режим' })).toBeVisible();
  await expect(page.getByLabel('Снег на досках')).toBeChecked();
  await expect(page.getByLabel('Бубенцы', { exact: true })).toBeChecked();
  await expectNoSidewaysScroll(page);
  await page.getByRole('button', { name: 'Бубенцы' }).tap();
  await expect.poll(() => sounds(page)).toEqual([LENGTH.bells]);
  await page.getByRole('button', { name: 'Хруст снега' }).tap();
  await expect.poll(() => sounds(page)).toEqual([LENGTH.crunch]);

  await page.getByText('Снег на досках').tap();
  await expect(page.getByLabel('Бубенцы', { exact: true })).toBeDisabled();
  await page.goto('./#/board');
  await page.reload();
  await expect(page.locator('.board cg-board piece')).toHaveCount(32);
  await page.waitForTimeout(400);
  await expect(page.locator('.snow-air')).toHaveCount(0);
  await page.goto('./#/settings');
  await expect(page.getByLabel('Снег на досках')).not.toBeChecked();
  await page.getByText('Снег на досках').tap();
  await page.goto('./#/board');
  await expect(page.locator('.snow-air')).toBeVisible();
});

test('bells ring once in one to three minutes of time with a board, unless they are switched off', async ({ page }) => {
  await listen(page);
  await page.clock.install();
  await page.goto('./#/board');
  await expect(page.locator('.snow-air')).toBeVisible();
  await playMove(page, 'e2e4', 'white');
  await expect.poll(() => sounds(page)).toEqual([LENGTH.move]);
  await page.clock.fastForward(55_000);
  expect(await sounds(page), 'not in the first minute').toEqual([]);
  await page.clock.fastForward(126_000);
  await expect.poll(() => sounds(page)).toEqual([LENGTH.bells]);

  // The time of a screen without a board does not count.
  await page.goto('./#/settings');
  await expect(page.getByLabel('Бубенцы', { exact: true })).toBeVisible();
  await page.clock.fastForward(300_000);
  expect(await sounds(page)).toEqual([]);
  await page.getByText('Бубенцы').first().tap();
  await page.goto('./#/board');
  await expect(page.locator('.snow-air')).toBeVisible();
  await page.clock.fastForward(181_000);
  await page.clock.fastForward(181_000);
  expect(await sounds(page), 'switched off').toEqual([]);
});

test.describe('out of season', () => {
  test.use({ season: 'summer' });
  test('there is no snow and nothing to switch', async ({ page }) => {
    await startGame(page);
    await page.waitForTimeout(400);
    await expect(page.locator('.snow-air, .snow-ground')).toHaveCount(0);
    await page.goto('./#/settings');
    await expect(page.getByRole('heading', { name: 'Звуки и вибрация' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Зимний режим' })).toHaveCount(0);
  });
});
