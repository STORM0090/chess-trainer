import type { Page } from '@playwright/test';
import { spotOf } from '../src/ui/board3d/men.ts';
import { project, viewOf, type Camera } from '../src/ui/board3d/camera.ts';
import { expect, test } from './test.ts';
import { expectNoSidewaysScroll, heard, listen, testClock, watchForErrors } from './helpers.ts';

// The prototype of the other door to the hidden mode: the board that is turned over. It is drawn without
// a graphics card here, so the tests ask for calm; the flight itself is looked at on a real screen.

// One point per pixel is much less work for a machine without a graphics chip.
test.use({ deviceScaleFactor: 1 });
test.describe.configure({ timeout: 180_000 });

test.beforeEach(async ({ page }) => {
  test.skip(!testClock, 'the prototype is not in this build (build with VITE_TEST_CLOCK=1)');
  await page.emulateMedia({ reducedMotion: 'reduce' });
});

const board = (page: Page) => page.locator('.board3d canvas');
const secret = (page: Page) => page.locator('.flip-layer');

async function open(page: Page): Promise<void> {
  await page.goto('./#/chess2/flip');
  await expect(page.getByRole('button', { name: 'Проиграть сразу' })).toBeEnabled({ timeout: 60_000 });
}

/** Taps a square of the 3D board of the game. */
async function tap(page: Page, square: string): Promise<void> {
  await expect(board(page)).toHaveAttribute('data-rest', /yaw/, { timeout: 60_000 });
  const camera = JSON.parse((await board(page).getAttribute('data-rest')) ?? '') as Camera;
  const box = await board(page).boundingBox();
  if (!box) throw new Error('No board');
  const [x, z] = spotOf(square as Parameters<typeof spotOf>[0], false);
  const [across, down] = project(viewOf(camera, box.width / box.height), [x, 0, z]);
  await page.touchscreen.tap(box.x + across * box.width, box.y + down * box.height);
}

test('there is nothing of the secret before the game is lost, and it takes no move away', async ({ page }) => {
  const errors = watchForErrors(page);
  await open(page);
  await expect(secret(page)).toHaveCount(0);
  await expect(page.locator('canvas')).toHaveCount(1);
  // A long touch on the king, and then he castles: with him it all begins later.
  await tap(page, 'e1');
  await page.waitForTimeout(900);
  await expect(secret(page)).toHaveCount(0);
  await tap(page, 'g1');
  await expect(page.getByText('Чёрные думают…')).toBeVisible();
  await expect(secret(page)).toHaveAttribute('data-flip', 'screws', { timeout: 60_000 });
  await expect(page.getByText('Мат. Но по углам доски вылезли винты…')).toBeVisible();
  // The page can still be used: whoever does not want the secret goes on.
  await expectNoSidewaysScroll(page);
  await page.getByRole('button', { name: 'Ещё раз' }).tap();
  await expect(secret(page)).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Проиграть сразу' })).toBeEnabled({ timeout: 60_000 });
  expect(errors).toEqual([]);
});

test('without a finger and without movement: the screws, the king, and the way to Chess 2', async ({ page }) => {
  const errors = watchForErrors(page);
  await listen(page);
  await open(page);
  await page.getByRole('button', { name: 'Проиграть сразу' }).tap();
  await expect(secret(page)).toHaveClass(/flip-seen/, { timeout: 90_000 });
  for (const n of [1, 2, 3, 4]) {
    const screw = page.getByRole('button', { name: `Винт ${n}` });
    await screw.focus();
    for (let turn = 0; turn < 5 && (await screw.count()) > 0 && (await screw.isEnabled()); turn++) await page.keyboard.press('Enter');
    if (n < 4) await expect(screw).toBeDisabled({ timeout: 60_000 });
  }
  await expect(secret(page)).toHaveAttribute('data-flip', 'king', { timeout: 60_000 });
  await expect(page.getByText('Тяните короля за корону вверх.')).toBeVisible();
  // Everything behind the board is out of reach now.
  await expect(page.locator('.header')).toHaveAttribute('inert');
  await heard(page);
  await page.getByRole('button', { name: 'Король: вытащить вверх' }).press('Enter');
  await expect(secret(page)).toHaveAttribute('data-flip', 'sea', { timeout: 90_000 });
  expect(await heard(page), 'the board comes down').toContain(1.3);
  await expect(page.getByRole('heading', { name: 'Chess 2' })).toBeVisible();
  await page.getByRole('link', { name: 'В Chess 2' }).click();
  await expect(page).toHaveURL(/#\/chess2$/);
  await expect(page.locator('.header')).not.toHaveAttribute('inert');
  expect(errors).toEqual([]);
});

test('a finger turns a screw out, and the cross ends everything', async ({ page }) => {
  const errors = watchForErrors(page);
  await open(page);
  await page.getByRole('button', { name: 'Проиграть сразу' }).tap();
  await expect(secret(page)).toHaveClass(/flip-seen/, { timeout: 90_000 });
  const screw = page.getByRole('button', { name: 'Винт 2' });
  await page.waitForTimeout(1500);
  const box = await screw.boundingBox();
  if (!box) throw new Error('No screw');
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  await page.mouse.move(x + 20, y);
  await page.mouse.down();
  for (let i = 1; i <= 16; i++) await page.mouse.move(x + 20 * Math.cos(i / 2.55), y - 20 * Math.sin(i / 2.55));
  await page.mouse.up();
  await expect(screw).toBeDisabled({ timeout: 60_000 });
  await page.getByRole('button', { name: 'Закрыть' }).tap();
  await expect(secret(page)).toHaveCount(0);
  await expect(page.locator('.header')).not.toHaveAttribute('inert');
  expect(errors).toEqual([]);
});
