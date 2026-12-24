import type { Page } from '@playwright/test';
import { CELLS, HEIGHT, cellNamed, kingCell, nameOf, xOf, yOf } from '../src/chess2/sea/map.ts';
import { READY } from '../src/chess2/sea/army.ts';
import { playTurn } from '../src/chess2/sea/bot.ts';
import { viewFor } from '../src/chess2/sea/fog.ts';
import { ransomOf } from '../src/chess2/sea/pirates.ts';
import { legalOrders, type Order } from '../src/chess2/sea/play.ts';
import { newRecord, startOf, withOrders, type SeaRecord } from '../src/chess2/sea/record.ts';
import type { State } from '../src/chess2/sea/state.ts';
import { seededRandom } from '../shared/bot/policy.ts';
import { expect, test } from './test.ts';
import { databaseName, expectNoSidewaysScroll, testClock, watchForErrors } from './helpers.ts';

// The big sea map of the hidden mode. Only previews and test builds have it.

const ADDRESS = './#/chess2/sea';
const DATABASE = `${databaseName}#chess2-sea`;

// The map is drawn without a graphics card here, which is slow on a busy machine.
test.describe.configure({ timeout: 60_000 });

test.beforeEach(({}, info) => {
  test.skip(!testClock && !info.title.includes('site root'), 'the prototype is not in this build (build with VITE_TEST_CLOCK=1)');
});

/** The lot of every new battle is the same: an even number, so the map is not turned over. */
const sameLot = (page: Page) => page.addInitScript(() => (Math.random = () => 0.5));

const status = (page: Page) => page.locator('.sea-turn');
const words = (page: Page) => page.locator('.sea-words');
const journal = (page: Page) => page.locator('.duel-journal li');

async function camera(page: Page): Promise<{ x: number; y: number; size: number }> {
  const [x, y, size] = ((await page.locator('.sea-board').getAttribute('data-camera')) ?? '').split(' ').map(Number) as [number, number, number];
  return { x, y, size };
}

/** Taps a cell of the map; it must be on the screen. */
async function tap(page: Page, name: string): Promise<void> {
  const { x, y, size } = await camera(page);
  const box = await page.locator('.sea-canvas').boundingBox();
  if (!box) throw new Error('The map is not on the page');
  const cell = cellNamed(name);
  const [left, top] = [(xOf(cell) + 0.5 - x) * size, (yOf(cell) + 0.5 - y) * size];
  if (left < 0 || top < 0 || left > box.width || top > box.height) throw new Error(`${name} is not on the screen`);
  await page.touchscreen.tap(box.x + left, box.y + top);
}

/** Puts a saved battle where the app looks for it. The page must have been opened before. */
async function saveBattle(page: Page, record: SeaRecord): Promise<void> {
  await page.evaluate(
    ([name, value]) =>
      new Promise<void>((done, fail) => {
        const opening = indexedDB.open(name as string);
        opening.onerror = () => fail(opening.error);
        opening.onsuccess = () => {
          const db = opening.result;
          const tx = db.transaction('game', 'readwrite');
          tx.objectStore('game').put(value, 'current');
          tx.oncomplete = () => {
            db.close();
            done();
          };
        };
      }),
    [DATABASE, record] as const,
  );
}

/** Two bots play until the player can give such an order at the start of a turn. */
function battleBefore(wanted: (one: Order, state: State) => boolean, beast = false): { record: SeaRecord; state: State; order: Order } {
  for (let seed = 1; seed < 40; seed++) {
    let record = newRecord({ skill: 1, beast, army: [...READY.sea] }, 1_800_000_000_000, seededRandom(seed));
    let state = startOf(record);
    while (!state.end && state.round < 30) {
      if (state.side === 0) {
        const now = state;
        const order = legalOrders(viewFor(state, 0)).find((one) => wanted(one, now));
        if (order) return { record, state, order };
      }
      const turn = playTurn(state, 3, seededRandom(state.round * 2 + state.side));
      record = withOrders(record, turn.orders);
      state = turn.state;
    }
  }
  throw new Error('No battle comes to this');
}

/** Opens a battle that was saved before. */
async function open(page: Page, record: SeaRecord): Promise<void> {
  await page.goto(ADDRESS);
  // The setup, or the battle that was opened before this one.
  await expect(page.getByRole('button', { name: 'В бой' }).or(page.locator('.sea-board'))).toBeVisible();
  await saveBattle(page, record);
  await page.reload();
  await expect(status(page)).toHaveText(/Ваш ход|Шах!/);
}

/** The whole map on the screen, so every cell can be tapped. */
async function wholeMap(page: Page): Promise<void> {
  for (let n = 0; n < 4; n++) await page.getByRole('button', { name: 'Дальше' }).tap();
}

test('a battle on the sea map is played by touch, survives a reload, is given up, and its line can be copied', async ({ page, context }) => {
  const problems = watchForErrors(page);
  await sameLot(page);
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  // The way there leads through the duel.
  await page.goto('./#/chess2');
  await page.getByRole('link', { name: 'Большая морская карта' }).tap();
  await expect(page.getByRole('heading', { level: 1, name: 'Большая морская карта' })).toBeVisible();
  await page.getByRole('radio', { name: 'Юнга' }).tap();
  await page.getByRole('button', { name: 'В бой' }).tap();

  await expect(status(page)).toHaveText('Ваш ход');
  await expect(page.getByText('Круг 1 из 60')).toBeVisible();
  await expectNoSidewaysScroll(page);
  await expect(page.locator('.sea-canvas')).toBeVisible();

  // The first look is at the own shore.
  const king = (await camera(page)).y + (await page.locator('.sea-canvas').boundingBox())!.height / (await camera(page)).size / 2;
  expect(king).toBeGreaterThan(HEIGHT / 2);

  // A soldier marches up to three cells while nobody is near, as far as the land is known.
  await tap(page, 'j8');
  await expect(words(page)).toContainText('Солдат, цена 1.');
  await tap(page, 'j10');
  await expect(page.getByRole('img', { name: 'Осталось приказов: 2' })).toBeVisible();

  await page.getByRole('button', { name: 'Закончить ход' }).tap();
  await expect(page.getByText('Круг 2 из 60')).toBeVisible({ timeout: 20_000 });
  await expect(status(page)).toHaveText(/Ваш ход|Шах!/);

  await page.reload();
  await expect(page.getByText('Круг 2 из 60')).toBeVisible();
  await tap(page, 'j10');
  await expect(words(page)).toContainText('Солдат, цена 1.');

  await page.getByRole('button', { name: 'Сдаться' }).tap();
  await page.getByRole('button', { name: 'Играть дальше' }).tap();
  await page.getByRole('button', { name: 'Сдаться' }).tap();
  await page.getByRole('button', { name: 'Да, сдаюсь' }).tap();
  await expect(status(page)).toHaveText('Победил бот');
  await expect(page.getByText('Вы сдались на 2 круге.')).toBeVisible();
  await expect(journal(page)).toHaveCount(1);
  await page.getByRole('button', { name: 'Копировать' }).tap();
  await expect(page.getByText('Скопировано. Вставьте в чат.')).toBeVisible();
  const copied = (await page.evaluate(() => navigator.clipboard.readText())).replaceAll('\r\n', '\n');
  expect(copied).toMatch(/^Морская карта Chess 2, сборка \S+, битв: 1\n1\. \d\d\.\d\d \d\d:\d\d, бот Юнга: поражение, сдача, круг 2, добыча \d+:\d+/);

  await page.reload();
  await expect(status(page)).toHaveText('Победил бот');
  await expect(journal(page)).toHaveCount(1);

  // The databases of the trainer and of the duel are as they were.
  const databases = await page.evaluate(async () => (await indexedDB.databases()).map(({ name, version }) => `${name} ${version}`));
  expect(databases.sort()).toEqual([`${databaseName} 4`, `${databaseName}#chess2 1`, `${DATABASE} 1`]);
  expect(problems, 'errors in the browser console').toEqual([]);
});

test('the map is moved with one finger, brought closer with two, and found again', async ({ page }) => {
  const problems = watchForErrors(page);
  await page.goto(ADDRESS);
  await page.getByRole('button', { name: 'В бой' }).tap();
  const box = await page.locator('.sea-canvas').boundingBox();
  if (!box) throw new Error('The map is not on the page');
  const start = await camera(page);
  const fingers = await page.context().newCDPSession(page);
  const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', ...points: [number, number][]) =>
    fingers.send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([x, y], id) => ({ x: box.x + x, y: box.y + y, id })) });

  await touch('touchStart', [150, 150]);
  for (let step = 1; step <= 10; step++) await touch('touchMove', [150, 150 + step * 20]);
  await touch('touchEnd');
  const moved = await camera(page);
  expect(start.y - moved.y).toBeGreaterThan(3);
  expect(moved.size).toBe(start.size);
  // Pushing the map chooses nothing and gives no order.
  await expect(words(page)).toContainText('Коснитесь фигуры');

  await touch('touchStart', [120, 250], [220, 250]);
  for (let step = 1; step <= 10; step++) await touch('touchMove', [120 - step * 5, 250], [220 + step * 5, 250]);
  await touch('touchEnd');
  expect((await camera(page)).size).toBeGreaterThan(moved.size * 1.4);

  // The whole map, then back to the king.
  for (let n = 0; n < 6; n++) await page.getByRole('button', { name: 'Дальше' }).tap();
  const far = await camera(page);
  expect(box.height / far.size).toBeGreaterThanOrEqual(HEIGHT - 0.01);
  for (let n = 0; n < 3; n++) await page.getByRole('button', { name: 'Ближе' }).tap();
  const small = await page.locator('.sea-small').boundingBox();
  if (!small) throw new Error('The small map is not on the page');
  await page.touchscreen.tap(small.x + small.width / 2, small.y + 12);
  const above = await camera(page);
  expect(above.y).toBeLessThan(1);
  await tapGround(page);
  await expect(words(page)).toContainText('Туман. Здесь вы ещё не были.');
  await page.getByRole('button', { name: 'К королю' }).tap();
  expect((await camera(page)).y).toBeGreaterThan(5);
  expect(problems, 'errors in the browser console').toEqual([]);

  async function tapGround(on: Page): Promise<void> {
    await on.touchscreen.tap(box!.x + 100, box!.y + 200);
  }
});

/** How many times "Дальше" is touched: the usual size, one step farther, the whole map. */
for (const steps of [0, 1, 4]) {
  test(`every cell can be pressed on a phone, ${steps} steps farther than usual: the map goes out from under the buttons`, async ({ page }) => {
    // The sea stands still: without a graphics card its waves take most of the time.
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await sameLot(page);
    expect(page.viewportSize()).toEqual({ width: 384, height: 824 });
    await page.goto(ADDRESS);
    await page.getByRole('button', { name: 'В бой' }).tap();
    for (let n = 0; n < steps; n++) await page.getByRole('button', { name: 'Дальше' }).tap();
    const box = await page.locator('.sea-canvas').boundingBox();
    if (!box) throw new Error('The map is not on the page');
    const fingers = await page.context().newCDPSession(page);
    const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', ...points: [number, number][]) =>
      fingers.send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([x, y], id) => ({ x: box.x + x, y: box.y + y, id })) });

    /** Pushes the map with one finger, which starts on the map and not on a button; tells whether the map moved. */
    const push = async (right: number, down: number): Promise<boolean> => {
      const before = await camera(page);
      const [x, y] = [right < 0 ? 270 : 20, down < 0 ? box.height - 30 : 60];
      await touch('touchStart', [x, y]);
      // The first step only tells a push from a touch.
      await touch('touchMove', [x + Math.sign(right) * 12, y + Math.sign(down) * 12]);
      await touch('touchMove', [x + right, y + down]);
      await touch('touchEnd');
      const after = await camera(page);
      return after.x !== before.x || after.y !== before.y;
    };
    /** Notes the cells that answer to a finger now, in the middle and near every corner. */
    const found = new Set<number>();
    const cells = Array.from({ length: CELLS }, (_, cell) => ({ cell, column: xOf(cell), row: yOf(cell) }));
    const note = async () => {
      const free = await page.evaluate(
        ({ x, y, size, cells, left, top }) => {
          const isMap = (column: number, row: number) =>
            document.elementFromPoint(left + (column - x) * size, top + (row - y) * size)?.classList.contains('sea-canvas');
          return cells
            .filter(({ column, row }) => isMap(column + 0.5, row + 0.5) && [0.1, 0.9].every((dx) => [0.1, 0.9].every((dy) => isMap(column + dx, row + dy))))
            .map(({ cell }) => cell);
        },
        { ...(await camera(page)), cells, left: box.x, top: box.y },
      );
      for (const cell of free) found.add(cell);
    };

    // From the upper left corner over the whole map, there and back like a ploughman.
    while (await push(300, 0));
    while (await push(0, 400));
    let right = -240;
    do {
      await note();
      while (await push(right, 0)) await note();
      right = -right;
    } while (await push(0, -400));
    expect(cells.filter(({ cell }) => !found.has(cell)).map(({ cell }) => nameOf(cell))).toEqual([]);

    // Going away from the edge ends with the whole map on the screen.
    while (await push(-240, 0));
    for (let n = 0; n < 4; n++) await page.getByRole('button', { name: 'Дальше' }).tap();
    expect((await camera(page)).x).toBeCloseTo(0, 2);
  });
}

test('a touch on the edge of the small map shows cells that can be pressed there', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await sameLot(page);
  await page.goto(ADDRESS);
  await page.getByRole('button', { name: 'В бой' }).tap();
  const small = await page.locator('.sea-small').boundingBox();
  if (!small) throw new Error('The small map is not on the page');
  const { map } = startOf(newRecord({ skill: 2, beast: false, army: [...READY.even] }, 0, () => 0.5));
  for (const [name, down] of [['t25', 4], ['t1', small.height - 4]] as const) {
    await page.getByRole('button', { name: 'К королю' }).tap();
    await tap(page, nameOf(kingCell(map, 0)));
    await expect(words(page)).toContainText('Король');
    await page.touchscreen.tap(small.x + small.width - 4, small.y + down);
    const there = await camera(page);
    await tap(page, name);
    await expect(words(page)).toContainText('Туман. Здесь вы ещё не были.');
    expect(await camera(page)).toEqual(there);
  }
});

test('an army of one\'s own goes to battle and is offered again', async ({ page }) => {
  const problems = watchForErrors(page);
  await page.goto(ADDRESS);
  const start = page.getByRole('button', { name: 'В бой' });
  const points = page.locator('.sea-points');
  await expect(points).toContainText('Очки: 40 из 40');
  await page.getByRole('radio', { name: 'Морская' }).tap();
  await expect(page.getByRole('radio', { name: 'Морская' })).toBeChecked();
  await page.getByRole('button', { name: 'Убрать всех' }).tap();
  await expect(start).toBeDisabled();
  await page.getByText('Собрать самому').tap();
  const more = (name: string) => page.getByRole('button', { name: `Добавить: ${name}` });
  for (const name of ['Ферзь', 'Мортира', 'Носорог', 'Носорог', 'Фрегат', 'Солдат', 'Солдат']) await more(name).tap();
  await expect(points).toContainText('Очки: 27 из 40');
  // One queen, two rhinos: more of them are not allowed.
  await expect(more('Ферзь')).toBeDisabled();
  await expect(more('Носорог')).toBeDisabled();
  await page.getByRole('button', { name: 'Убрать: Мортира' }).tap();
  await expect(points).toContainText('Очки: 22 из 40');
  await start.tap();
  await expect(status(page)).toHaveText('Ваш ход');
  await page.getByRole('button', { name: 'Сдаться' }).tap();
  await page.getByRole('button', { name: 'Да, сдаюсь' }).tap();
  await page.getByRole('button', { name: 'Новая битва' }).tap();
  await expect(points).toContainText('Очки: 22 из 40');
  await page.reload();
  await page.getByRole('button', { name: 'Новая битва' }).tap();
  await expect(points).toContainText('Очки: 22 из 40');
  expect(problems, 'errors in the browser console').toEqual([]);
});

test('a piece goes on board, and goes ashore from there', async ({ page }) => {
  const problems = watchForErrors(page);
  const { record, state, order } = battleBefore((one, { pieces, board }) => one.do === 'go' && pieces[board[one.to] as number]?.owner === 0);
  await open(page, record);
  await wholeMap(page);
  await tap(page, nameOf(order.from));
  await tap(page, nameOf(order.to));
  await expect(page.getByRole('img', { name: `Осталось приказов: ${state.left - 1}` })).toBeVisible();
  await tap(page, nameOf(order.to));
  await expect(words(page)).toContainText('На борту:');

  const ashore = battleBefore((one, { terrain }) => one.do === 'land' && [3, 4, 8].includes(terrain[one.to] as number));
  await open(page, ashore.record);
  await wholeMap(page);
  await tap(page, nameOf(ashore.order.from));
  await page.getByRole('button', { name: /^Высадить/ }).first().tap();
  await expect(words(page)).toContainText('Куда высадить?');
  await tap(page, nameOf(ashore.order.to));
  await expect(page.getByRole('img', { name: `Осталось приказов: ${ashore.state.left - 1}` })).toBeVisible();
  expect(problems, 'errors in the browser console').toEqual([]);
});

test('coins buy a soldier, and send the pirates away', async ({ page }) => {
  const problems = watchForErrors(page);
  const { record, state } = battleBefore((one) => one.do === 'pay');
  await open(page, record);
  const purse = (n: number) => page.locator('.sea-coins', { hasText: new RegExp(`^\\s*${n}\\s*$`) });
  await expect(purse(state.coins[0])).toBeVisible();
  await expect(words(page)).toContainText(/Барабаны! Пираты придут к вам|Пираты плывут к вам/);
  await page.getByRole('button', { name: /^Откупиться/ }).tap();
  await expect(words(page)).toContainText('Пираты взяли монеты и уплыли.');
  const ransom = ransomOf(state, 0);
  await expect(purse(state.coins[0] - ransom)).toBeVisible();

  const rich = battleBefore((one, { coins }) => one.do === 'hire' && one.n === 2 && coins[0] >= 4);
  await open(page, rich.record);
  await page.getByRole('button', { name: 'Нанять' }).tap();
  await expect(page.getByRole('region', { name: 'Кого нанять?' })).toBeVisible();
  await page.getByRole('button', { name: /^Солдат/ }).tap();
  await expect(words(page)).toContainText('Куда поставить? Выбрано: солдат.');
  await page.locator('.sea-board').scrollIntoViewIfNeeded();
  await tap(page, nameOf(rich.order.to));
  await expect(purse(rich.state.coins[0] - 2)).toBeVisible();
  expect(problems, 'errors in the browser console').toEqual([]);
});

test('the kraken shows itself on a big card before it strikes, and a blow on its head sends it away', async ({ page }) => {
  const problems = watchForErrors(page);
  const { record, state, order } = battleBefore(
    // Not under the buttons, which lie over the right edge of the map.
    ({ do: what, from, to }, { beast }) => what === 'go' && beast !== undefined && beast.marks.length > 0 && to === beast.at && Math.max(xOf(from), xOf(to)) < 14,
    true,
  );
  await open(page, record);
  const card = page.getByRole('alertdialog', { name: 'Кракен всплыл!' });
  await expect(card).toBeVisible();
  await expect(card).toContainText(`Голова на ${nameOf(order.to)}.`);
  await expect(card).toContainText('В конце следующего хода бота');
  await expect(card).toContainText('Слабое место: голова');
  await expect(card).toContainText(`Осталось: ${3 - (state.beast?.hits ?? 0)}.`);
  await card.getByRole('button', { name: 'Понятно' }).tap();
  await expect(card).toBeHidden();
  await expect(words(page)).toContainText(`Кракен на ${nameOf(order.to)} ударит в конце хода бота!`);
  await wholeMap(page);
  await tap(page, nameOf(order.from));
  await tap(page, nameOf(order.to));
  await expect(words(page)).toContainText(/Удар в голову! Кракен нырнул без добычи|Кракен убит!/);
  expect(problems, 'errors in the browser console').toEqual([]);
});

test('a battle that cannot be read is given up without an error', async ({ page }) => {
  await page.goto(ADDRESS);
  await expect(page.getByRole('button', { name: 'В бой' })).toBeVisible();
  await saveBattle(page, { version: 5, id: 'x', startedAt: 1, seed: 1, skill: 1, beast: false, army: [2], orders: 'go:a1-b1', resigned: false, spent: 0 });
  await page.reload();
  await expect(page.getByText('Прошлую битву прочитать не удалось, начните новую.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'В бой' })).toBeVisible();
});

test.describe('without a network', () => {
  test.use({ serviceWorkers: 'allow' });

  test('the sea map is not downloaded in advance, and works offline once it was opened', async ({ page, context }) => {
    const asked: string[] = [];
    context.on('request', (request) => asked.push(request.url()));
    await page.goto('./');
    await expect(page.getByText('Приложение готово к работе без интернета.')).toBeVisible({ timeout: 30_000 });
    expect(asked.filter((url) => /chess2/i.test(url.split('/assets/')[1] ?? ''))).toEqual([]);

    // The service worker looks after the page from the second visit on, and keeps what it then sees.
    await page.reload();
    await page.goto(ADDRESS);
    await page.getByRole('button', { name: 'В бой' }).tap();
    await page.getByRole('button', { name: 'Закончить ход' }).tap();
    await expect(page.getByText('Круг 2 из 60')).toBeVisible({ timeout: 15_000 });

    await context.setOffline(true);
    await page.reload();
    await expect(page.getByText('Круг 2 из 60')).toBeVisible();
    await page.getByRole('button', { name: 'Закончить ход' }).tap();
    await expect(page.getByText('Круг 3 из 60')).toBeVisible({ timeout: 15_000 });
  });
});

test('the site root knows nothing of the sea map', async ({ page }) => {
  test.skip(testClock, 'this build is a preview or a test build');
  await page.goto(ADDRESS);
  await expect(page.getByRole('button', { name: 'В бой' })).toHaveCount(0);
});
