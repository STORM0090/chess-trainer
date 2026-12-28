import { expect, test, type Page } from './test.ts';
import { expectNoSidewaysScroll, heard, listen, testClock, watchForErrors } from './helpers.ts';

// The launch intro on its trial page. It is drawn without a graphics card here, a few pictures in a second:
// whether it is smooth and beautiful is looked at on a real screen.

test.use({ deviceScaleFactor: 1 });
test.describe.configure({ timeout: 120_000 });
test.beforeEach(({}, info) => {
  test.skip(!testClock && !info.title.includes('site root'), 'The intro is not in this build (build with VITE_TEST_CLOCK=1)');
});

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const stage = (page: Page, phase: string) => page.locator(`.intro[data-phase=${phase}]`);

/** The files of the intro that the page has asked for since now. */
function filesAsked(page: Page): string[] {
  const asked: string[] = [];
  page.on('request', (request) => {
    const file = request.url().split('/assets/')[1] ?? '';
    if (/intro/i.test(file)) asked.push(file);
  });
  return asked;
}

test('the intro waits for a touch, plays with its sound and can be skipped', async ({ page }) => {
  const problems = watchForErrors(page);
  await listen(page);
  await page.goto('./#/intro');
  await expect(button(page, 'Пропустить')).toBeVisible();
  await expect(stage(page, 'ready')).toBeVisible({ timeout: 60_000 });
  await expectNoSidewaysScroll(page);
  expect(await heard(page)).toEqual([]);

  await button(page, 'Начать').tap();
  await expect(stage(page, 'playing')).toBeVisible();
  // One recording: 13.3 seconds and the last ring of the chord.
  expect(await heard(page)).toEqual([14.2]);
  // The panel is gone and there is a picture: a black one is only a few kilobytes.
  await expect(button(page, 'Ещё раз')).toBeHidden();
  await expect.poll(async () => (await page.screenshot()).length, { timeout: 30_000 }).toBeGreaterThan(40_000);

  await button(page, 'Пропустить').tap();
  await expect(page).toHaveURL(/#\/$/);
  await expect(page.locator('.intro')).toHaveCount(0);
  expect(problems).toEqual([]);
});

test('without movement there is only the name, and it ends by itself', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await listen(page);
  await page.goto('./#/intro');
  await expect(stage(page, 'ready')).toBeVisible({ timeout: 60_000 });
  await button(page, 'Короткая').tap();
  await expect(button(page, 'Короткая')).toHaveAttribute('aria-pressed', 'true');
  await expect(stage(page, 'ready')).toBeVisible({ timeout: 60_000 });
  const began = Date.now();
  await button(page, 'Начать').tap();
  await expect(stage(page, 'over')).toBeVisible({ timeout: 30_000 });
  // From the end of the lightning on: two seconds of twelve.
  expect(Date.now() - began).toBeLessThan(9_000);
  expect(await heard(page)).toEqual([12.9]);
  await expect(button(page, 'Ещё раз')).toBeEnabled();
  await button(page, 'В приложение').tap();
  await expect(page).toHaveURL(/#\/$/);
});

test('a locked phone silences the intro at once, and it begins anew only when asked', async ({ page }) => {
  await listen(page);
  await page.addInitScript(() => {
    const speakers: AudioContext[] = [];
    window.AudioContext = class extends AudioContext {
      constructor(options?: AudioContextOptions) {
        super(options);
        speakers.push(this);
      }
    };
    Object.assign(window, { speakers });
  });
  const speakers = () => page.evaluate(() => (window as unknown as { speakers: AudioContext[] }).speakers.map(({ state }) => state));
  const lock = (value: boolean) =>
    page.evaluate((hidden) => {
      Object.defineProperty(document, 'hidden', { value: hidden, configurable: true });
      document.dispatchEvent(new Event('visibilitychange'));
    }, value);
  await page.goto('./#/intro');
  await expect(stage(page, 'ready')).toBeVisible({ timeout: 60_000 });
  await button(page, 'Начать').tap();
  await expect(stage(page, 'playing')).toBeVisible();
  // Only its own: the app would compute the sounds of the moves beside the first pictures.
  await expect.poll(speakers).toEqual(['running']);
  expect(await heard(page)).toEqual([14.2]);

  await lock(true);
  await expect(stage(page, 'over')).toBeVisible();
  await expect.poll(speakers).toEqual(['closed']);
  await lock(false);
  await expect(button(page, 'Ещё раз')).toBeEnabled();
  // Numbers are only for an intro that was seen to its end.
  await expect(page.getByTestId('intro-pace')).toHaveCount(0);
  expect(await heard(page)).toEqual([]);

  await button(page, 'Ещё раз').tap();
  await expect(stage(page, 'playing')).toBeVisible();
  expect(await heard(page)).toEqual([14.2]);

  // Behind the intro the app has its sounds again, from the next touch on.
  await button(page, 'Пропустить').tap();
  await expect.poll(speakers).toEqual(['closed', 'closed']);
  await page.getByRole('navigation').getByRole('link').last().tap();
  await expect.poll(speakers).toEqual(['closed', 'closed', 'running']);
});

test('the picture keeps its shape when the phone is turned before the start', async ({ page }) => {
  const shape = () => page.locator('.intro-canvas').evaluate((canvas: HTMLCanvasElement) => canvas.width / canvas.height);
  await page.goto('./#/intro');
  await expect(stage(page, 'ready')).toBeVisible({ timeout: 60_000 });
  expect(await shape()).toBeCloseTo(384 / 824, 2);
  await page.setViewportSize({ width: 824, height: 384 });
  await expect.poll(shape).toBeCloseTo(824 / 384, 2);
  // Every button is still in reach.
  for (const name of ['Начать', 'Пропустить', 'Короткая', 'Тёмный']) await expect(button(page, name)).toBeInViewport({ ratio: 1 });
  await button(page, 'Начать').tap();
  await expect(stage(page, 'playing')).toBeVisible();
  await expect(button(page, 'Пропустить')).toBeInViewport({ ratio: 1 });
});

test('nothing of the intro is loaded with the app', async ({ page }) => {
  const asked = filesAsked(page);
  await page.goto('./#/');
  await expect(page.getByRole('navigation')).toBeVisible();
  await page.goto('./#/more');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.waitForLoadState('networkidle');
  expect(asked).toEqual([]);
});

test('the site root does not know the address of the intro', async ({ page }) => {
  test.skip(testClock, 'Only in a build without the test clock');
  const asked = filesAsked(page);
  await page.goto('./#/intro');
  await expect(page.locator('main')).toBeVisible();
  await expect(page.locator('.intro')).toHaveCount(0);
  expect(asked).toEqual([]);
});
