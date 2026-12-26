// The big sea map of Chess 2, for the browser tests: where its cells are on the page, and how to touch them.
// It is drawn without a graphics card here, so the tests ask for calm: then a picture is drawn only when something changes.

import type { Page } from '@playwright/test';
import { cellNamed } from '../src/chess2/sea/map.ts';
import { cellUnder, placeOf, type Eye } from '../src/chess2/sea3d/camera.ts';
import { expect } from './test.ts';

export const canvas = (page: Page) => page.locator('.deep-canvas');
export const words = (page: Page) => page.locator('.sea-words');
export const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

/** No motion, and the lot of every new battle is the same: an even number, so the map is not turned over. */
export async function calmly(page: Page): Promise<void> {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => (Math.random = () => 0.5));
}

/** The map has been drawn. */
export const drawn = (page: Page) => expect(canvas(page)).toHaveAttribute('data-state', 'ready', { timeout: 60_000 });

/** Waits until nothing moves, and tells where the eye is. */
export async function rested(page: Page): Promise<Eye> {
  // Asked and read in one step: the next moment something may move again.
  const rest = await page.waitForFunction(() => document.querySelector<HTMLElement>('.deep-canvas')?.dataset.rest, undefined, { timeout: 60_000 });
  return JSON.parse((await rest.jsonValue()) ?? '') as Eye;
}

/** Where all these cells are on the page; those that are not in the picture are left out. */
export async function places(page: Page, cells: readonly number[]): Promise<{ cell: number; x: number; y: number }[]> {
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

export async function tap(page: Page, name: string): Promise<void> {
  const [place] = await places(page, [cellNamed(name)]);
  if (!place) throw new Error(`${name} is not in the picture`);
  await page.touchscreen.tap(place.x, place.y);
}
