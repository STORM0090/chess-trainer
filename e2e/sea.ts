// The sea maps of Chess 2, for the browser tests: where their cells are on the page, and how to touch them.
// It is drawn without a graphics card here, so the tests ask for calm: then a picture is drawn only when something changes.

import type { Page } from '@playwright/test';
import { cellNamed } from '../src/chess2/sea/map.ts';
import type { AnyRecord } from '../src/chess2/sea/record.ts';
import { cameraFor, type Camera, type Eye } from '../src/chess2/sea3d/camera.ts';
import { databaseName } from './helpers.ts';
import { expect } from './test.ts';

export const DATABASE = `${databaseName}#chess2-sea`;
const BIG = cameraFor({ width: 20, height: 25 });

/** Puts a saved battle where the app looks for it: "current" is that on the big map. The page must have been opened before. */
export async function saveBattle(page: Page, record: AnyRecord, key: 'current' | 'campaign' = 'current'): Promise<void> {
  await page.evaluate(
    ([name, value, place]) =>
      new Promise<void>((done, fail) => {
        const opening = indexedDB.open(name as string);
        opening.onerror = () => fail(opening.error);
        opening.onsuccess = () => {
          const db = opening.result;
          const tx = db.transaction('game', 'readwrite');
          tx.objectStore('game').put(value, place as string);
          tx.oncomplete = () => {
            db.close();
            done();
          };
        };
      }),
    [DATABASE, record, key] as const,
  );
}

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
export async function places(page: Page, cells: readonly number[], { placeOf, cellUnder }: Camera = BIG): Promise<{ cell: number; x: number; y: number }[]> {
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

export async function tap(page: Page, name: string, camera: Camera = BIG): Promise<void> {
  const [place] = await places(page, [cellNamed(name)], camera);
  if (!place) throw new Error(`${name} is not in the picture`);
  await page.touchscreen.tap(place.x, place.y);
}
