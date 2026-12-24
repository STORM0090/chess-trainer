import type { Page } from '@playwright/test';
import { chooseOrder, type Level } from '../src/chess2/bot.ts';
import { newDuel, play, type Duel } from '../src/chess2/game.ts';
import { newRecord, type GameRecord } from '../src/chess2/record.ts';
import { legalOrders, nameOf, orderFrom, orderPromotion, orderText, orderTo, type End, type Order, type Side } from '../src/chess2/rules.ts';
import { seededRandom } from '../shared/bot/policy.ts';
import { expect, test } from './test.ts';
import { databaseName, expectNoSidewaysScroll, testClock, watchForErrors } from './helpers.ts';

// The hidden mode: the prototype of the duel. Only previews and test builds have it.

const ADDRESS = './#/chess2';
const DATABASE = `${databaseName}#chess2`;

test.beforeEach(({}, info) => {
  test.skip(!testClock && !info.title.includes('site root'), 'the prototype is not in this build (build with VITE_TEST_CLOCK=1)');
});

async function tap(page: Page, square: string, side: Side): Promise<void> {
  const box = await page.locator('.duel-board cg-board').boundingBox();
  if (!box) throw new Error('The board is not on the page');
  const file = square.charCodeAt(0) - 97;
  const rank = Number(square[1]) - 1;
  const [column, row] = side === 0 ? [file, 7 - rank] : [7 - file, rank];
  await page.touchscreen.tap(box.x + ((column + 0.5) * box.width) / 8, box.y + ((row + 0.5) * box.height) / 8);
}

const status = (page: Page) => page.locator('.duel-turn');
const journal = (page: Page) => page.locator('.duel-journal li');

/** Puts a saved game where the app looks for it. The page must have been opened before. */
async function saveGame(page: Page, record: GameRecord): Promise<void> {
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

interface Finish {
  record: GameRecord;
  before: Duel;
  order: Order;
  end: End;
}

/** Plays bots against each other until the player can end a game this way with one order. */
function gameBefore(player: Side, kind: End['kind'], levels: [Level, Level]): Finish {
  for (let seed = 1; seed < 400; seed++) {
    const random = seededRandom(seed);
    let duel = newDuel(20);
    while (!duel.end) {
      if (duel.position.side === player) {
        for (const order of legalOrders(duel.position)) {
          const { end } = play(duel, order);
          if (end?.kind !== kind || end.winner !== player || orderPromotion(order)) continue;
          const record = newRecord({ level: 1, choice: player === 0 ? 'white' : 'black', banners: 20 }, 1_800_000_000_000 + seed, random);
          return { record: { ...record, orders: duel.orders.map(orderText).join(' ') }, before: duel, order, end };
        }
      }
      duel = play(duel, chooseOrder(duel, levels[duel.position.side], random).order);
    }
  }
  throw new Error(`No game ends like this: ${kind}`);
}

test('a duel is played, survives a reload, is given up, and its line can be copied', async ({ page, context }) => {
  const problems = watchForErrors(page);
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto(ADDRESS);
  await expect(page.getByRole('heading', { level: 1, name: 'Прототип дуэли' })).toBeVisible();
  await expect(page.getByText('Здесь появятся сыгранные партии.')).toBeVisible();
  await page.getByRole('radio', { name: 'Соня' }).tap();
  await page.getByRole('radio', { name: 'Белые' }).tap();
  await page.getByRole('radio', { name: 'С 20 круга' }).tap();
  await page.getByRole('button', { name: 'Начать партию' }).tap();

  await expect(status(page)).toHaveText('Ваш ход');
  await expect(page.getByText('Круг 1 из 60')).toBeVisible();
  await expect(page.getByText('Знамёна поднимутся на 20 круге: ваше на e5, бота на d4.')).toBeVisible();
  await expect(page.locator('.duel-board cg-board piece')).toHaveCount(32);
  await expect(page.locator('.duel-board square.bush')).toHaveCount(6);
  await expectNoSidewaysScroll(page);

  // The card of an own piece and of a piece of the bot, whose reach is shown.
  await tap(page, 'g1', 0);
  await expect(page.locator('.duel-info')).toContainText('Орёл, цена 3.');
  await expect(page.locator('.duel-board square.move-dest')).toHaveCount(2);
  await tap(page, 'b8', 0);
  await expect(page.locator('.duel-info')).toContainText('Орёл, цена 3.');
  await expect(page.locator('.duel-board square.reach')).toHaveCount(2);

  await tap(page, 'g1', 0);
  await tap(page, 'g4', 0);
  await expect(page.getByText('Круг 2 из 60')).toBeVisible();
  await expect(status(page)).toHaveText(/Ваш ход|Шах!/);
  await expect(page.locator('.duel-board cg-board piece.fading')).toHaveCount(0);
  const pieces = await page.locator('.duel-board cg-board piece').count();

  await page.reload();
  await expect(page.getByText('Круг 2 из 60')).toBeVisible();
  await expect(page.locator('.duel-board cg-board piece')).toHaveCount(pieces);
  await expect(page.locator('.duel-board cg-board piece.eagle.white')).toHaveCount(2);

  // A game that was left is asked about before it is given up.
  await page.getByRole('button', { name: 'Сдаться' }).tap();
  await page.getByRole('button', { name: 'Играть дальше' }).tap();
  await expect(status(page)).toHaveText(/Ваш ход|Шах!/);
  await page.getByRole('button', { name: 'Сдаться' }).tap();
  await page.getByRole('button', { name: 'Да, сдаюсь' }).tap();
  await expect(status(page)).toHaveText('Победил бот');
  await expect(page.getByText('Вы сдались на 2 круге.')).toBeVisible();
  await expect(journal(page)).toHaveCount(1);

  await page.getByRole('button', { name: 'Копировать' }).tap();
  await expect(page.getByText('Скопировано. Вставьте в чат.')).toBeVisible();
  // Windows gives the lines back with its own ends.
  const copied = (await page.evaluate(() => navigator.clipboard.readText())).replaceAll('\r\n', '\n');
  expect(copied).toMatch(/^Дуэль Chess 2, сборка \S+, партий: 1\n/);
  expect(copied).toMatch(/1\. \d\d\.\d\d \d\d:\d\d, бот Соня, знамёна с 20, я играл за белых: поражение, сдача, круг 2, добыча \d+:\d+/);
  expect(copied).toContain('Побед: 0 из 1. Концы: сдача 1.');

  // The end and the journal are still there after a reload, and nothing is written twice.
  await page.reload();
  await expect(status(page)).toHaveText('Победил бот');
  await expect(journal(page)).toHaveCount(1);
  await page.getByRole('button', { name: 'Новая партия' }).tap();
  await expect(page.getByRole('radio', { name: 'С 20 круга' })).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByRole('radio', { name: 'Соня' })).toHaveAttribute('aria-checked', 'true');

  // The database of the trainer is as it was: the duel has one of its own.
  const databases = await page.evaluate(async () => (await indexedDB.databases()).map(({ name, version }) => `${name} ${version}`));
  expect(databases.sort()).toEqual([`${databaseName} 4`, `${DATABASE} 1`]);
  expect(problems, 'errors in the browser console').toEqual([]);
});

for (const [player, kind, levels, words] of [
  [0, 'mate', [2, 1], /^Мат на \d+ круге\.$/],
  [1, 'banner', [2, 2], /^Знамя d4 удержано 5 ходов подряд, круг \d+\.$/],
  [0, 'bare', [2, 1], /^Голый король на \d+ круге/],
] as const) {
  test(`a saved duel goes on and is won: ${kind}`, async ({ page }) => {
    const problems = watchForErrors(page);
    await page.goto(ADDRESS);
    await expect(page.getByRole('button', { name: 'Начать партию' })).toBeVisible();
    const { record, before, order, end } = gameBefore(player, kind, [...levels]);
    await saveGame(page, record);
    await page.reload();
    await expect(page.getByText(`Круг ${end.round} из 60`)).toBeVisible();
    await expect(page.locator('.duel-row[data-row=you]')).toContainText(`Добыча ${before.position.spoils[player]}`);
    if (kind === 'banner') await expect(page.locator('.duel-board square.banner-own.held-4')).toHaveCount(1);
    await tap(page, nameOf(orderFrom(order)), player);
    await tap(page, nameOf(orderTo(order)), player);
    await expect(status(page)).toHaveText('Вы победили');
    await expect(page.locator('.duel-result p')).toHaveText(words);
    await expect(journal(page)).toHaveCount(1);
    await expect(journal(page).first()).toContainText(`победа, ${{ mate: 'мат', banner: 'знамя', bare: 'голый король' }[kind]}, круг ${end.round}`);
    expect(problems, 'errors in the browser console').toEqual([]);
  });
}

test('a pawn on the last rank asks what it becomes, and the choice can be called off', async ({ page }) => {
  await page.goto(ADDRESS);
  await expect(page.getByRole('button', { name: 'Начать партию' })).toBeVisible();
  // Two bots play until White may promote.
  const random = seededRandom(5);
  let found: { duel: Duel; order: Order } | undefined;
  for (let seed = 1; seed < 100 && !found; seed++) {
    let duel = newDuel(30);
    while (!duel.end && !found) {
      const order = duel.position.side === 0 ? legalOrders(duel.position).find(orderPromotion) : undefined;
      if (order !== undefined) found = { duel, order };
      else duel = play(duel, chooseOrder(duel, 2, random).order);
    }
  }
  if (!found) throw new Error('Nobody promoted');
  const record = newRecord({ level: 1, choice: 'white', banners: 30 }, 1_800_000_000_000, random);
  await saveGame(page, { ...record, orders: found.duel.orders.map(orderText).join(' ') });
  await page.reload();
  const [from, to] = [nameOf(orderFrom(found.order)), nameOf(orderTo(found.order))];
  await expect(status(page)).toHaveText(/Ваш ход|Шах!/);
  const eagles = await page.locator('.duel-board cg-board piece.eagle.white').count();
  await tap(page, from, 0);
  await tap(page, to, 0);
  const dialog = page.getByRole('dialog', { name: 'Кем станет пешка?' });
  await expect(dialog.getByRole('button')).toHaveText(['Ферзь', 'Ладья', 'Джокер', 'Орёл', 'Ёж', 'Отмена']);
  await dialog.getByRole('button', { name: 'Отмена' }).tap();
  await expect(dialog).toHaveCount(0);
  await expect(status(page)).toHaveText(/Ваш ход|Шах!/);
  await tap(page, from, 0);
  await tap(page, to, 0);
  await dialog.getByRole('button', { name: 'Орёл' }).tap();
  await expect(page.locator('.duel-board cg-board piece.eagle.white')).toHaveCount(eagles + 1);
});

test('on a phone held sideways the board is still big enough for a finger', async ({ page }) => {
  await page.setViewportSize({ width: 824, height: 384 });
  await page.goto(ADDRESS);
  await page.getByRole('radio', { name: 'Белые' }).tap();
  await page.getByRole('button', { name: 'Начать партию' }).tap();
  const board = page.locator('.duel-board cg-board');
  await board.scrollIntoViewIfNeeded();
  const box = await board.boundingBox();
  expect(box?.width).toBeGreaterThan(8 * 36);
  expect(box?.height).toBeLessThan(384 - 50);
  await expectNoSidewaysScroll(page);
});

test('a record that cannot be read does not stop the screen', async ({ page }) => {
  await page.goto(ADDRESS);
  await expect(page.getByRole('button', { name: 'Начать партию' })).toBeVisible();
  await saveGame(page, { ...newRecord({ level: 1, choice: 'white', banners: 30 }, 1, () => 0.5), orders: 'e2e5' });
  await page.reload();
  await expect(page.getByText('Прошлую партию прочитать не удалось, начните новую.')).toBeVisible();
  await page.getByRole('button', { name: 'Начать партию' }).tap();
  await expect(page.locator('.duel-board cg-board piece')).toHaveCount(32);
});

test.describe('without a network', () => {
  test.use({ serviceWorkers: 'allow' });

  test('the duel is not downloaded in advance, and works offline once it was opened', async ({ page, context }) => {
    test.setTimeout(60_000);
    const asked: string[] = [];
    context.on('request', (request) => asked.push(request.url()));
    await page.goto('./');
    await expect(page.getByText('Приложение готово к работе без интернета.')).toBeVisible({ timeout: 30_000 });
    expect(asked.filter((url) => /chess2/i.test(url.split('/assets/')[1] ?? ''))).toEqual([]);

    // The service worker looks after the page from the second visit on, and keeps what it then sees.
    await page.reload();
    await page.goto(ADDRESS);
    await page.getByRole('radio', { name: 'Белые' }).tap();
    await page.getByRole('button', { name: 'Начать партию' }).tap();
    await tap(page, 'c1', 0);
    await tap(page, 'c4', 0);
    await expect(page.getByText('Круг 2 из 60')).toBeVisible();

    await context.setOffline(true);
    await page.reload();
    await expect(page.getByText('Круг 2 из 60')).toBeVisible();
    await tap(page, 'h2', 0);
    await tap(page, 'h3', 0);
    await expect(page.getByText('Круг 3 из 60')).toBeVisible();
  });
});

test('the site root does not know the address', async ({ page }) => {
  test.skip(testClock, 'this build has the prototype');
  await page.goto(ADDRESS);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Страница не найдена');
});
