import type { Page } from '@playwright/test';
import { CELLS, WIDTH } from '../src/chess2/sea/map.ts';
import { placeOf } from '../src/chess2/sea3d/camera.ts';
import { expect, test } from './test.ts';
import { expectNoSidewaysScroll, settled, testClock, watchForErrors } from './helpers.ts';
import { button, calmly, canvas, drawn, places, rested, tap, words } from './sea.ts';

// The map itself: cells, fingers, and what happens when it cannot be drawn. The battles are in
// chess2-sea.spec.ts; what moves and how is tested in tests/chess2-sea3d-board.test.ts.

test.describe.configure({ timeout: 180_000 });
// Fewer points to draw; the places on the page are the same.
test.use({ deviceScaleFactor: 1 });

test.beforeEach(async ({ page }) => {
  test.skip(!testClock, 'the prototype is not in this build (build with VITE_TEST_CLOCK=1)');
  await calmly(page);
});

async function start(page: Page): Promise<void> {
  await page.goto('./#/chess2/sea');
  await page.getByRole('button', { name: 'В бой' }).click();
  await drawn(page);
}

/** Of these places the ones where a finger would touch something else than the map. */
const covered = (page: Page, list: readonly { cell: number; x: number; y: number }[]): Promise<number[]> =>
  page.evaluate((all) => all.filter(({ x, y }) => !document.elementFromPoint(x, y)?.classList.contains('deep-canvas')).map(({ cell }) => cell), list);

const ALL = Array.from({ length: CELLS }, (_, cell) => cell);

test('every one of the 500 cells can be touched, from afar, from above and from near', async ({ page }) => {
  const errors = watchForErrors(page);
  await start(page);
  await button(page, 'Вся карта').tap();
  for (const isAbove of [false, true]) {
    if (isAbove) await button(page, 'Вид сверху').tap();
    await expect(button(page, 'Вид сверху')).toHaveAttribute('aria-pressed', String(isAbove));
    const list = await places(page, ALL);
    expect(list).toHaveLength(CELLS);
    expect(await covered(page, list)).toEqual([]);
  }
  // Near, the four corners are where a button would hide them. The small map brings them.
  await button(page, 'К королю').tap();
  await settled(async () => (await rested(page)).far).toBeLessThan(30);
  const small = page.locator('.deep-small');
  for (const cell of [0, WIDTH - 1, CELLS - WIDTH, CELLS - 1]) {
    const box = await small.boundingBox();
    if (!box) throw new Error('No small map');
    const [column, row] = [cell % WIDTH, Math.floor(cell / WIDTH)];
    await page.touchscreen.tap(box.x + ((column + 0.5) / WIDTH) * box.width, box.y + ((row + 0.5) / (CELLS / WIDTH)) * box.height);
    // A cell at the edge comes into the middle of the picture too: then nothing can lie over it.
    await settled(async () => placeOf(await rested(page), 1, cell).map((part) => Math.round(part * 100))).toEqual([50, 50]);
    const near = await places(page, ALL);
    expect(near.length).toBeLessThan(CELLS);
    expect(near.map((place) => place.cell)).toContain(cell);
    expect(await covered(page, near)).toEqual([]);
    const place = near.find((one) => one.cell === cell);
    if (place) await page.touchscreen.tap(place.x, place.y);
    // Nobody has looked there yet.
    await expect(words(page)).toContainText(/туман|неизвестн/i);
  }
  await expectNoSidewaysScroll(page);
  expect(errors).toEqual([]);
});

test('a piece is chosen and goes, by touches on the map', async ({ page }) => {
  const errors = watchForErrors(page);
  await start(page);
  await tap(page, 'i7');
  await expect(words(page)).toContainText('Пешка');
  await tap(page, 'i9');
  // One of the three orders is spent.
  await expect(page.locator('.sea-order-spent')).toHaveCount(1);
  await tap(page, 'i9');
  await expect(words(page)).toContainText('Пешка');
  expect(errors).toEqual([]);
});

test('the map goes with one finger, comes closer with two, and is found again', async ({ page }) => {
  const errors = watchForErrors(page);
  await start(page);
  const before = await rested(page);
  const box = await canvas(page).boundingBox();
  if (!box) throw new Error('No canvas');
  const fingers = await page.context().newCDPSession(page);
  const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', ...points: [number, number][]) =>
    fingers.send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([x, y], id) => ({ x: box.x + x, y: box.y + y, id })) });
  await touch('touchStart', [150, 100]);
  for (let step = 1; step <= 5; step++) await touch('touchMove', [150, 100 + step * 30]);
  await touch('touchEnd');
  await settled(async () => (await rested(page)).z).toBeLessThan(before.z - 1);
  const pushed = await rested(page);
  expect(pushed.far).toBeCloseTo(before.far, 3);
  // Pushing the map chooses nothing and gives no order.
  await expect(words(page)).toContainText('Коснитесь фигуры');
  await touch('touchStart', [150, 200], [220, 200]);
  for (let step = 1; step <= 5; step++) await touch('touchMove', [150 - step * 10, 200], [220 + step * 10, 200]);
  await touch('touchEnd');
  await settled(async () => (await rested(page)).far).toBeLessThan(pushed.far * 0.8);
  await button(page, 'К королю').tap();
  await settled(async () => (await rested(page)).z).toBeGreaterThan(pushed.z + 1);
  expect(errors).toEqual([]);
});

test('when 3D does not start, the game says so and what to do, and goes on when it comes', async ({ page }) => {
  await page.addInitScript(() => {
    const context = HTMLCanvasElement.prototype.getContext as (this: HTMLCanvasElement, kind: string, ...rest: unknown[]) => unknown;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, ...rest: unknown[]) {
      return kind === 'webgl2' && !(window as { has3d?: boolean }).has3d ? null : context.call(this, kind, ...rest);
    } as typeof HTMLCanvasElement.prototype.getContext;
  });
  await page.goto('./#/chess2/sea');
  await page.getByRole('button', { name: 'В бой' }).click();
  const alert = page.getByRole('alert');
  await expect(alert.getByRole('heading', { name: '3D не запустилось' })).toBeVisible({ timeout: 30_000 });
  await expect(alert).toContainText('Обновите браузер или включите в его настройках аппаратное ускорение. Битва сохранена.');
  await expectNoSidewaysScroll(page);
  await button(page, 'Попробовать ещё раз').tap();
  await expect(alert).toBeVisible();
  await page.evaluate(() => ((window as { has3d?: boolean }).has3d = true));
  await button(page, 'Попробовать ещё раз').tap();
  await drawn(page);
  await expect(alert).toBeHidden();
  await tap(page, 'i7');
  await expect(words(page)).toContainText('Пешка');
});
