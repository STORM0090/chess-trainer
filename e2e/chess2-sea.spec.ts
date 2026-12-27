import type { Page } from '@playwright/test';
import { nameOf } from '../src/chess2/sea/map.ts';
import { playTurn } from '../src/chess2/sea/bot.ts';
import { viewFor } from '../src/chess2/sea/fog.ts';
import { BISHOP, FROST, KNIGHT, MOCKINGBIRD, ROOK, SIREN, THUNDERER } from '../src/chess2/sea/kinds.ts';
import { legalOrders, play, type Order } from '../src/chess2/sea/play.ts';
import { newRecord, startOf, withOrders, type SeaRecord } from '../src/chess2/sea/record.ts';
import type { State } from '../src/chess2/sea/state.ts';
import { seededRandom } from '../shared/bot/policy.ts';
import { expect, test } from './test.ts';
import { databaseName, expectNoSidewaysScroll, testClock, watchForErrors } from './helpers.ts';
import { button, calmly, canvas, DATABASE, drawn, rested, saveBattle, tap, words } from './sea.ts';

// Battles on the big sea map of the hidden mode; the map itself is in chess2-sea3d.spec.ts. Only previews and test builds have it.

const ADDRESS = './#/chess2/sea';

// The map is drawn without a graphics card here, which is slow on a busy machine.
test.describe.configure({ timeout: 120_000 });
// Fewer points to draw; the places on the page are the same.
test.use({ deviceScaleFactor: 1 });

test.beforeEach(async ({ page }, info) => {
  test.skip(!testClock && !info.title.includes('site root'), 'the prototype is not in this build (build with VITE_TEST_CLOCK=1)');
  await calmly(page);
});

const status = (page: Page) => page.locator('.sea-turn');
const journal = (page: Page) => page.locator('.duel-journal li');

/** Two bots play until the player can give such an order at the start of a turn. */
function battleBefore(wanted: (one: Order, state: State) => boolean, beast = false): { record: SeaRecord; state: State; order: Order } {
  for (let seed = 1; seed < 40; seed++) {
    let record = newRecord({ skill: 1, beast, army: [THUNDERER, SIREN, BISHOP, FROST, KNIGHT, ROOK] }, 1_800_000_000_000, seededRandom(seed));
    let state = startOf(record);
    while (!state.end && state.round < 50) {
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
  await expect(page.getByRole('button', { name: 'В бой' }).or(canvas(page))).toBeVisible();
  await saveBattle(page, record);
  await page.reload();
  await expect(status(page)).toHaveText(/Ваш ход|Шах!/);
  await drawn(page);
}

/** The whole map from above, so every cell can be tapped and nobody stands before it. */
async function wholeMap(page: Page): Promise<void> {
  await button(page, 'Вся карта').tap();
  await button(page, 'Вид сверху').tap();
  await expect(button(page, 'Вид сверху')).toHaveAttribute('aria-pressed', 'true');
}

test('a battle on the sea map is played by touch, survives a reload, is given up, and its line can be copied', async ({ page, context }) => {
  const problems = watchForErrors(page);
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  // The way there leads through the duel.
  await page.goto('./#/chess2/duel');
  await page.getByRole('link', { name: 'Большая морская карта' }).tap();
  await expect(page.getByRole('heading', { level: 1, name: 'Большая морская карта' })).toBeVisible();
  await page.getByRole('radio', { name: 'Юнга' }).tap();
  await page.getByRole('button', { name: 'В бой' }).tap();

  await expect(status(page)).toHaveText('Ваш ход');
  await expect(page.getByText('Круг 1 из 60')).toBeVisible();
  await expectNoSidewaysScroll(page);
  await drawn(page);

  // The first look is at the own shore.
  expect((await rested(page)).z).toBeGreaterThan(0);

  // A pawn begins with two cells, like at chess.
  await tap(page, 'j7');
  await expect(words(page)).toContainText('Пешка, цена 1.');
  await tap(page, 'j9');
  await expect(page.getByRole('img', { name: 'Осталось приказов: 2' })).toBeVisible();

  await page.getByRole('button', { name: 'Закончить ход' }).tap();
  await expect(page.getByText('Круг 2 из 60')).toBeVisible({ timeout: 20_000 });
  await expect(status(page)).toHaveText(/Ваш ход|Шах!/);

  await page.reload();
  await expect(page.getByText('Круг 2 из 60')).toBeVisible();
  await drawn(page);
  await tap(page, 'j9');
  await expect(words(page)).toContainText('Пешка, цена 1.');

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
  expect(copied).toMatch(/^Морская карта Chess 2, сборка \S+, битв: 1\n1\. \d\d\.\d\d \d\d:\d\d, бот Юнга: поражение, сдача, круг 2, добыча \d+:\d+, 1 мин\. Мои вариации: нет, классика\. Бот: /);

  await page.reload();
  await expect(status(page)).toHaveText('Победил бот');
  await expect(journal(page)).toHaveCount(1);

  // The databases of the trainer and of the duel are as they were.
  const databases = await page.evaluate(async () => (await indexedDB.databases()).map(({ name, version }) => `${name} ${version}`));
  expect(databases.sort()).toEqual([`${databaseName} 4`, `${databaseName}#chess2 1`, `${DATABASE} 1`]);
  expect(problems, 'errors in the browser console').toEqual([]);
});

test('the last order is kept, even when the page goes away in the same moment', async ({ page }) => {
  await page.goto(ADDRESS);
  // Without the order to the database not to wait, more than one time in three was lost.
  for (let round = 0; round < 4; round++) {
    if (round > 0) await button(page, 'Новая битва').tap();
    await button(page, 'В бой').tap();
    await button(page, 'Сдаться').tap();
    await expect(button(page, 'Да, сдаюсь')).toBeVisible();
    await Promise.all([
      page.waitForEvent('load'),
      page.evaluate((old) => {
        new MutationObserver((_, watcher) => {
          if (document.querySelectorAll('.duel-journal li').length === old) return;
          watcher.disconnect();
          location.reload();
        }).observe(document.body, { childList: true, subtree: true });
        [...document.querySelectorAll('button')].find(({ textContent }) => textContent === 'Да, сдаюсь')?.click();
      }, round),
    ]);
    await expect(status(page)).toHaveText('Победил бот');
    await expect(journal(page)).toHaveCount(round + 1);
  }
});

test('up to three officers are changed for variations, and the army is offered again', async ({ page }) => {
  const problems = watchForErrors(page);
  await page.goto(ADDRESS);
  const count = page.locator('.sea-points');
  const place = (name: string, file: number) => page.getByRole('button', { name: `${name}, место ${file}`, exact: true });
  const option = (name: string) => page.getByRole('radio', { name: new RegExp(`^${name}\\.`) });
  await expect(count).toContainText('Вариаций: 0 из 3');
  // The board of the army: queen and king are no buttons.
  await expect(page.locator('.sea-row button')).toHaveCount(6);
  await place('Ладья', 1).tap();
  await expect(option('Ладья')).toBeChecked();
  await option('Бастион').tap();
  await expect(count).toContainText('Вариаций: 1 из 3');
  await place('Конь', 2).tap();
  await option('Буревестник').tap();
  await place('Слон', 6).tap();
  await option('Стужа').tap();
  await expect(count).toContainText('Вариаций: 3 из 3');
  // The fourth one has to wait until somebody changes back.
  await place('Ладья', 8).tap();
  await expect(option('Громобой')).toBeDisabled();
  await place('Бастион', 1).tap();
  await option('Громобой').tap();
  await expect(count).toContainText('Вариаций: 3 из 3');
  await expectNoSidewaysScroll(page);
  await page.getByRole('button', { name: 'В бой' }).tap();
  await expect(status(page)).toHaveText('Ваш ход');
  await page.getByRole('button', { name: 'Сдаться' }).tap();
  await page.getByRole('button', { name: 'Да, сдаюсь' }).tap();
  await expect(journal(page)).toContainText('Мои вариации: громобой, буревестник, стужа.');
  await page.reload();
  await page.getByRole('button', { name: 'Новая битва' }).tap();
  for (const [name, file] of [['Громобой', 1], ['Буревестник', 2], ['Слон', 3], ['Стужа', 6], ['Конь', 7], ['Ладья', 8]] as const) await expect(place(name, file)).toBeVisible();
  await page.getByRole('button', { name: 'Случайно' }).tap();
  await expect(count).toContainText('Вариаций: 3 из 3');
  await page.getByRole('button', { name: 'Классика' }).tap();
  await expect(count).toContainText('Вариаций: 0 из 3');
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

test('an ability is aimed at a cell, and a pawn that arrives becomes what the player says', async ({ page }) => {
  const problems = watchForErrors(page);
  const kindAt = ({ pieces, board }: State, cell: number) => pieces[board[cell] as number]?.kind;
  const shot = battleBefore((one, state) => one.do === 'use' && one.n === THUNDERER && kindAt(state, one.from) !== MOCKINGBIRD);
  await open(page, shot.record);
  await wholeMap(page);
  await tap(page, nameOf(shot.order.from));
  await expect(words(page)).toContainText('Способность готова.');
  await page.getByRole('button', { name: 'Выстрелить' }).tap();
  await expect(words(page)).toContainText('Куда стрелять?');
  await page.getByRole('button', { name: 'Отмена' }).tap();
  await page.getByRole('button', { name: 'Выстрелить' }).tap();
  await tap(page, nameOf(shot.order.to));
  await expect(page.getByRole('img', { name: `Осталось приказов: ${shot.state.left - 1}` })).toBeVisible();
  await tap(page, nameOf(shot.order.from));
  await expect(words(page)).toContainText('Способность вернётся через ходов: 4.');

  const last = battleBefore((one) => one.do === 'go' && one.n === ROOK);
  await open(page, last.record);
  await wholeMap(page);
  await tap(page, nameOf(last.order.from));
  await tap(page, nameOf(last.order.to));
  await expect(words(page)).toContainText('Кем она станет?');
  for (const name of ['Ферзь', 'Ладья', 'Слон', 'Конь']) await expect(page.locator('.sea-crown', { hasText: name })).toBeEnabled();
  await page.locator('.sea-crown', { hasText: 'Ладья' }).tap();
  await expect(words(page)).toContainText('Пешка дошла. Теперь это ладья.');
  expect(problems, 'errors in the browser console').toEqual([]);
});

test('a long move ends where an enemy comes into sight, and the game says why', async ({ page }) => {
  const problems = watchForErrors(page);
  const { record, state, order } = battleBefore((one, now) => one.do === 'go' && play(now, one).happened.some(({ what }) => what === 'halt'));
  const { happened, left } = play(state, order);
  const stop = happened.find(({ what }) => what === 'halt')?.at as number;
  expect(stop).not.toBe(order.to);
  await open(page, record);
  await wholeMap(page);

  await tap(page, nameOf(order.from));
  await tap(page, nameOf(order.to));
  await expect(words(page)).toContainText(`Ход оборван на ${nameOf(stop)}: показался враг, которого никто из ваших не видел.`);
  await expect(words(page)).toContainText('Замечены: ');
  // The order is spent, and the piece stands where it stopped.
  await expect(page.getByRole('img', { name: `Осталось приказов: ${left}` })).toBeVisible();
  await tap(page, nameOf(stop));
  await expect(words(page)).toContainText('В этом ходу уже действовала.');
  expect(problems, 'errors in the browser console').toEqual([]);
});

test('the kraken shows itself on a big card before it strikes, and a blow on its head sends it away', async ({ page }) => {
  const problems = watchForErrors(page);
  const { record, state, order } = battleBefore(
    ({ do: what, to }, { beast }) => what === 'go' && beast !== undefined && beast.marks.length > 0 && to === beast.at,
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

test('a battle of the older rules is given up without an error', async ({ page }) => {
  await page.goto(ADDRESS);
  await expect(page.getByRole('button', { name: 'В бой' })).toBeVisible();
  await saveBattle(page, { version: 6, id: 'x', startedAt: 1, seed: 1, skill: 1, beast: false, army: [2], orders: 'go:a1-b1', resigned: false, spent: 0 } as unknown as SeaRecord);
  await page.reload();
  await expect(page.getByText('Прошлая битва шла по старым правилам или не читается. Начните новую.')).toBeVisible();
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
