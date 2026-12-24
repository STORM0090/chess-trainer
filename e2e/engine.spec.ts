import { expect, test, type Page } from './test.ts';
import { chesscomFile, chesscomGame } from '../tests/fixtures/chesscom.ts';

// Bad starts of the engine in a real browser: the files are swapped for ones that fail or say nothing.
const WRAPPER = /\/assets\/engine-worker-[^/]+\.js$/;
const WASM = /\/engine\/[^/]+\.wasm$/;
const SCRIPT = /\/engine\/[^/]+\.js$/;

const ready = (page: Page) => page.getByText('Загружаем шахматный движок…');
const retry = (page: Page) => page.getByRole('button', { name: 'Попробовать ещё раз' });

async function openGame(page: Page): Promise<void> {
  await page.goto('./#/play');
  await expect(page.getByText('Уровень 1 из 13')).toBeVisible();
}

async function expectDiagnostics(page: Page, counts: string, ...causes: string[]): Promise<void> {
  await page.goto('./#/diag');
  const report = page.locator('pre.report');
  await expect(report).toContainText(`Осечки движка: ${counts}`);
  for (const cause of causes) await expect(report).toContainText(cause);
}

test('a .wasm file that fails once: the engine starts again at once, and the cause is shown', async ({ page }) => {
  let requests = 0;
  await page.route(WASM, (route) => (++requests === 1 ? route.abort() : route.continue()));
  await openGame(page);
  await expect.poll(() => requests).toBe(2);
  // Far less than the ten seconds of silence.
  await expect(ready(page)).toHaveCount(0, { timeout: 8_000 });
  await expect(retry(page)).toHaveCount(0);
  await expectDiagnostics(page, 'ошибок при запуске 1, молчаний 0, сбоев в работе 0, не запустился 0', 'причина: TypeError: Failed to fetch');
  // The log outlives the app: such a case is rare.
  await page.reload();
  await expectDiagnostics(page, 'ошибок при запуске 1,');
});

test('a .wasm file that never loads: the player is told soon and can try again', async ({ page }) => {
  await page.route(WASM, (route) => route.fulfill({ status: 503, body: '' }));
  await openGame(page);
  await expect(retry(page)).toBeVisible({ timeout: 8_000 });
  await page.unroute(WASM);
  await retry(page).tap();
  await expect(retry(page)).toHaveCount(0);
  await expect(ready(page)).toHaveCount(0, { timeout: 8_000 });
  await expectDiagnostics(page, 'ошибок при запуске 2, молчаний 0, сбоев в работе 0, не запустился 1', 'причина: Error: HTTP 503');
});

test('an engine script that breaks is reported too', async ({ page }) => {
  let requests = 0;
  await page.route(SCRIPT, (route) =>
    ++requests === 1
      ? route.fulfill({ contentType: 'text/javascript', body: 'Promise.reject(new Error("broken on purpose"));' })
      : route.continue(),
  );
  await openGame(page);
  await expect.poll(() => requests).toBe(2);
  await expect(ready(page)).toHaveCount(0, { timeout: 8_000 });
  await expectDiagnostics(page, 'ошибок при запуске 1,', 'причина: Error: broken on purpose');
});

test('a silent worker: a second one takes over after ten seconds', async ({ page }) => {
  let requests = 0;
  await page.route(WRAPPER, (route) =>
    ++requests === 1 ? route.fulfill({ contentType: 'text/javascript', body: '' }) : route.continue(),
  );
  await openGame(page);
  await expect(ready(page)).toBeVisible();
  await expect(ready(page)).toHaveCount(0, { timeout: 20_000 });
  expect(requests).toBe(2);
  await expectDiagnostics(page, 'ошибок при запуске 0, молчаний 1, сбоев в работе 0, не запустился 0', 'движок молчал; обёртка не ответила');
});

for (const screen of ['games', 'play'] as const) {
  test(`nothing moves under the finger when the engine gets ready (${screen})`, async ({ page }) => {
    let release = () => {};
    const held = new Promise<void>((resolve) => (release = resolve));
    await page.route(WASM, async (route) => {
      await held;
      await route.continue();
    });
    await page.goto(`./#/${screen}`);
    if (screen === 'games') {
      await page.getByRole('textbox').fill(
        chesscomFile([
          chesscomGame({ white: 'tester-name', black: 'rival-one', moves: ['e4', 'e5'], day: 2 }),
          chesscomGame({ white: 'tester-name', black: 'rival-two', moves: ['d4', 'd5'], day: 1 }),
        ]),
      );
      await page.getByRole('button', { name: 'Прочитать' }).tap();
    }
    const choices = page.getByRole('radio');
    // The side; in a game with the bot also the clocks.
    await expect(choices).toHaveCount(screen === 'games' ? 3 : 6);
    await expect(ready(page)).toBeVisible();
    const places = () => choices.evaluateAll((buttons) => buttons.map((button) => button.getBoundingClientRect().top));
    const before = await places();
    release();
    await expect(ready(page)).toHaveCount(0, { timeout: 30_000 });
    expect(await places()).toEqual(before);
    // The engine runs already: the next visit has no word about it.
    await page.goto('./#/more');
    await expect(choices).toHaveCount(0);
    await page.goto(`./#/${screen}`);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(screen === 'games' ? 'Мои партии' : 'Игра с ботом');
    await expect(ready(page)).toHaveCount(0);
    await expect(page.getByText('Движок готов.')).toHaveCount(0);
  });
}

test.describe('with the service worker', () => {
  test.use({ serviceWorkers: 'allow' });

  test('the engine works offline, and the wrapper is not in the cache of the engine', async ({ page, context }) => {
    await page.goto('./');
    await expect(page.getByText('Приложение готово к работе без интернета.')).toBeVisible({ timeout: 30_000 });
    await page.reload();
    await openGame(page);
    await expect(ready(page)).toHaveCount(0, { timeout: 30_000 });
    const cached = await page.evaluate(async () => {
      const names = await caches.keys();
      return Promise.all(
        names.map(async (name) => ({ name, files: (await (await caches.open(name)).keys()).map(({ url }) => url) })),
      );
    });
    const files = (part: string) => cached.filter(({ name }) => name.includes(part)).flatMap((cache) => cache.files);
    expect(files('engine-stockfish').map((url) => url.replace(/^.*\//, '')).sort()).toEqual([
      'stockfish-19-lite-single.js',
      'stockfish-19-lite-single.wasm',
    ]);
    expect(files('precache').filter((url) => url.includes('engine-worker-'))).toHaveLength(1);

    await context.setOffline(true);
    await page.reload();
    await openGame(page);
    await expect(ready(page)).toHaveCount(0, { timeout: 30_000 });
    await expect(retry(page)).toHaveCount(0);
    await expectDiagnostics(page, 'не было');
    await page.getByRole('button', { name: 'Запустить тест движка' }).tap();
    await expect(page.getByRole('status').getByText('Движок работает.')).toBeVisible({ timeout: 30_000 });
  });
});
