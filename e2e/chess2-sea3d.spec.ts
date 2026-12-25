import type { Page } from '@playwright/test';
import { CELLS, WIDTH, cellNamed } from '../src/chess2/sea/map.ts';
import { cellUnder, placeOf, type Eye } from '../src/chess2/sea3d/camera.ts';
import { expect, test } from './test.ts';
import { expectNoSidewaysScroll, settled, testClock, watchForErrors } from './helpers.ts';

// The big sea map in 3D. It is drawn without a graphics card here, so the tests ask for calm: then a
// picture is drawn only when something changes. What moves and how is tested in tests/chess2-sea3d-board.test.ts.

test.describe.configure({ timeout: 180_000 });

test.beforeEach(async ({ page }) => {
  test.skip(!testClock, 'the prototype is not in this build (build with VITE_TEST_CLOCK=1)');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  // The lot of every new battle is the same: an even number, so the map is not turned over.
  await page.addInitScript(() => (Math.random = () => 0.5));
});

const canvas = (page: Page) => page.locator('.deep-canvas');
const words = (page: Page) => page.locator('.sea-words');
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

async function start(page: Page): Promise<void> {
  await page.goto('./#/chess2/sea');
  await page.getByRole('button', { name: 'В бой' }).click();
  await expect(canvas(page)).toHaveAttribute('data-state', 'ready', { timeout: 60_000 });
}

/** Waits until nothing moves, and tells where the eye is. */
async function rested(page: Page): Promise<Eye> {
  await expect(canvas(page)).toHaveAttribute('data-rest', /yaw/, { timeout: 60_000 });
  return JSON.parse((await canvas(page).getAttribute('data-rest')) ?? '') as Eye;
}

/** Where all these cells are on the page; those that are not in the picture are left out. */
async function places(page: Page, cells: readonly number[]): Promise<{ cell: number; x: number; y: number }[]> {
  const eye = await rested(page);
  const box = await canvas(page).boundingBox();
  if (!box) throw new Error('No canvas');
  return cells.flatMap((cell) => {
    const [across, down] = placeOf(eye, box.width / box.height, cell);
    const [x, y] = [across * box.width, down * box.height];
    // Less than a point from the edge a touch may be rounded out of the picture.
    if (x < 1 || y < 1 || x > box.width - 1 || y > box.height - 1) return [];
    expect(cellUnder(eye, box.width / box.height, across, down)).toBe(cell);
    return [{ cell, x: box.x + x, y: box.y + y }];
  });
}

async function tap(page: Page, name: string): Promise<void> {
  const [place] = await places(page, [cellNamed(name)]);
  if (!place) throw new Error(`${name} is not in the picture`);
  await page.touchscreen.tap(place.x, place.y);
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
  // Near, the four corners are where the buttons of the flat map used to be. The small map brings them.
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

test('the flat map stays behind a button, and the choice is remembered', async ({ page }) => {
  const errors = watchForErrors(page);
  await start(page);
  await button(page, 'Плоская карта').tap();
  await expect(page.locator('.sea-board')).toBeVisible();
  await expect(canvas(page)).toHaveCount(0);
  await page.reload();
  await expect(page.locator('.sea-board')).toBeVisible();
  await button(page, 'Карта в 3D').tap();
  await expect(canvas(page)).toHaveAttribute('data-state', 'ready', { timeout: 60_000 });
  await page.reload();
  await expect(canvas(page)).toBeVisible();
  expect(errors).toEqual([]);
});
