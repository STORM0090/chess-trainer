import type { Page } from '@playwright/test';
import { cellOf, floorOf, LAND } from '../src/chess2/world/diorama.ts';
import { middleOf } from '../src/chess2/world/terrain.ts';
import { project, viewOf, type Camera } from '../src/ui/board3d/camera.ts';
import { expect, test } from './test.ts';
import { expectNoSidewaysScroll, testClock, watchForErrors } from './helpers.ts';

// The 3D showcase of the hidden mode. Only previews and test builds have it. It is drawn without a
// graphics card here, so the tests ask for calm: then a picture is drawn only when something changes.

test.describe.configure({ timeout: 90_000 });

test.beforeEach(async ({ page }) => {
  test.skip(!testClock, 'the showcase is not in this build (build with VITE_TEST_CLOCK=1)');
  await page.emulateMedia({ reducedMotion: 'reduce' });
});

const canvas = (page: Page) => page.locator('.world-canvas');

/** Waits until nothing moves, and tells where everything stands. */
async function rested(page: Page): Promise<{ camera: Camera; men: string[] }> {
  await expect(canvas(page)).toHaveAttribute('data-rest', /men/, { timeout: 60_000 });
  return JSON.parse((await canvas(page).getAttribute('data-rest')) ?? '') as { camera: Camera; men: string[] };
}

async function open(page: Page): Promise<void> {
  await page.goto('./#/chess2/3d');
  await expect(canvas(page)).toHaveAttribute('data-state', 'ready', { timeout: 60_000 });
}

/** Taps the foot of what stands on a cell. */
async function tap(page: Page, name: string): Promise<void> {
  const { camera } = await rested(page);
  const box = await canvas(page).boundingBox();
  if (!box) throw new Error('No canvas');
  const [x, z] = middleOf(LAND, cellOf(name));
  const [across, down] = project(viewOf(camera, box.width / box.height), [x, floorOf(cellOf(name)) + 0.05, z]);
  await page.mouse.click(box.x + across * box.width, box.y + down * box.height);
}

test('the showcase opens, changes its look and fits the phone', async ({ page }) => {
  const errors = watchForErrors(page);
  await open(page);
  const { men } = await rested(page);
  expect(men).toHaveLength(16);
  await page.getByRole('radio', { name: 'Закат' }).click();
  await expect(page.getByRole('radio', { name: 'Закат' })).toHaveAttribute('aria-checked', 'true');
  await rested(page);
  await expectNoSidewaysScroll(page);
  // The look is still there after another visit.
  await page.reload();
  await expect(page.getByRole('radio', { name: 'Закат' })).toHaveAttribute('aria-checked', 'true');
  expect(errors).toEqual([]);
});

test('the variations stand beside their officers, and say what they can do', async ({ page }) => {
  const errors = watchForErrors(page);
  await open(page);
  await page.getByRole('button', { name: 'Вариации' }).click();
  await expect.poll(async () => (await rested(page)).men).toEqual(expect.arrayContaining(['w bastion e1', 'w thunderer f1', 'w petrel d2', 'w siren e2', 'w mockingbird d3', 'w frost e3', 'b frost e6']));
  await tap(page, 'e3');
  await expect(page.getByText('Стужа вместо слона: замораживает на ход.')).toBeVisible();
  await tap(page, 'd4');
  await expect.poll(async () => (await rested(page)).men).toContain('w frost d4');
  // The demonstration is played by the chess pieces.
  await page.getByRole('button', { name: 'Вариации' }).click();
  await expect.poll(async () => (await rested(page)).men).toContain('w p d4');
  expect(errors).toEqual([]);
});

test('a piece is moved by touch, and takes another one', async ({ page }) => {
  const errors = watchForErrors(page);
  await open(page);
  await tap(page, 'd4');
  await tap(page, 'd5');
  await expect.poll(async () => (await rested(page)).men).toContain('w p d5');
  await tap(page, 'e6');
  await tap(page, 'd5');
  await expect.poll(async () => (await rested(page)).men).toContain('b b d5');
  expect((await rested(page)).men).not.toContain('w p d5');
  expect(errors).toEqual([]);
});
