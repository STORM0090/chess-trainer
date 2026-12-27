import type { Page } from '@playwright/test';
import { seededRandom } from '../shared/bot/policy.ts';
import { CLASSIC } from '../src/chess2/sea/army.ts';
import { playTurn } from '../src/chess2/sea/bot.ts';
import { levelOf, type Level } from '../src/chess2/sea/levels/index.ts';
import { beginningOf, botOf, newLevelRecord, startOf, withOrders, type LevelRecord } from '../src/chess2/sea/record.ts';
import { cameraFor } from '../src/chess2/sea3d/camera.ts';
import { expectNoSidewaysScroll, testClock, watchForErrors } from './helpers.ts';
import { button, calmly, canvas, drawn, rested, saveBattle, tap, words } from './sea.ts';
import { expect, test } from './test.ts';

// The campaign of the hidden mode: its list, a level from the card to the result, and what a victory opens.

const ADDRESS = './#/chess2/campaign';
const level = levelOf(1) as Level;
const camera = cameraFor(level.maps[0]);

test.describe.configure({ timeout: 120_000 });
test.use({ deviceScaleFactor: 1 });

test.beforeEach(async ({ page }) => {
  test.skip(!testClock, 'the prototype is not in this build (build with VITE_TEST_CLOCK=1)');
  await calmly(page);
});

const status = (page: Page) => page.locator('.sea-turn');
const head = (page: Page, name: string) => page.getByRole('button', { name: new RegExp(name) });
const journal = (page: Page) => page.locator('.duel-journal li');

async function giveUp(page: Page): Promise<void> {
  await button(page, 'Сдаться').tap();
  await button(page, 'Да, сдаюсь').tap();
  await expect(status(page)).toHaveText('Победил бот');
}

/** A battle in which the player has beaten the kraken and has only to end the turn to win. */
function nearlyWon(): LevelRecord {
  for (let seed = 1; seed < 60; seed++) {
    let record = newLevelRecord(level, CLASSIC, false, 1_800_000_000_000, seededRandom(seed));
    let state = startOf(beginningOf(record));
    const random = seededRandom(seed);
    while (!state.end) {
      const { orders, state: next } = playTurn(state, state.side === 0 ? 3 : botOf(record), random);
      const isLast = next.end?.winner === 0 && next.end.kind === 'castle' && state.side === 0 && orders.at(-1)?.do === 'end' && !next.beast;
      if (isLast) return withOrders(record, orders.slice(0, -1));
      record = withOrders(record, orders);
      state = next;
    }
  }
  throw new Error('No battle comes to this');
}

test('the first level is played by touch and goes on after a reload; the big battle knows nothing of it', async ({ page }) => {
  const problems = watchForErrors(page);
  await page.goto('./#/chess2');
  await page.getByRole('link', { name: /^Поход Семь уровней/ }).tap();
  await expect(page.getByRole('heading', { level: 1, name: 'Поход' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Поход', exact: true })).toHaveAttribute('aria-current', 'page');
  // Seven levels, and only the first one can be opened: it is open already.
  await expect(page.locator('.level')).toHaveCount(7);
  await expect(head(page, 'Тихая бухта')).toHaveAttribute('aria-expanded', 'true');
  await expect(head(page, 'Каменный перевал')).toBeDisabled();
  await expect(page.getByText('Прогнать кракена ударом по голове.')).toBeVisible();
  await expect(button(page, 'Полегче')).toHaveCount(0);
  await expectNoSidewaysScroll(page);

  await button(page, 'В бой').tap();
  await expect(status(page)).toHaveText('Ваш ход');
  await expect(page.getByText('Круг 1 из 40')).toBeVisible();
  await expectNoSidewaysScroll(page);
  await drawn(page);
  // The ship is in the first picture, and the army as well.
  await tap(page, 'k2', camera);
  await expect(words(page)).toContainText('Фрегат, цена 3.');
  await tap(page, 'c5', camera);
  await expect(words(page)).toContainText('Пешка, цена 1.');
  await tap(page, 'e5', camera);
  await tap(page, 'e7', camera);
  await expect(page.getByRole('img', { name: 'Осталось приказов: 2' })).toBeVisible();
  await button(page, 'Закончить ход').tap();
  await expect(page.getByText('Круг 2 из 40')).toBeVisible({ timeout: 20_000 });

  // The small map has the shape of this map: a touch in its corner goes there.
  await button(page, 'Вся карта').tap();
  const whole = await rested(page);
  const small = await page.getByRole('img', { name: /Маленькая карта/ }).boundingBox();
  if (!small) throw new Error('No small map');
  expect(small.width / small.height).toBeCloseTo(12 / 15, 1);
  expect(Math.abs(whole.x)).toBeLessThan(1);

  await page.reload();
  await expect(page.getByText('Круг 2 из 40')).toBeVisible();
  await drawn(page);
  await page.goto('./#/chess2/sea');
  await expect(page.getByRole('heading', { level: 1, name: 'Большая морская карта' })).toBeVisible();
  await expect(canvas(page)).toHaveCount(0);
  await expect(journal(page)).toHaveCount(0);
  expect(problems, 'errors in the browser console').toEqual([]);
});

test('a victory brings a medal, a variation and the next level', async ({ page }) => {
  const problems = watchForErrors(page);
  await page.goto(ADDRESS);
  await expect(button(page, 'В бой')).toBeVisible();
  await saveBattle(page, nearlyWon(), 'campaign');
  await page.reload();
  await expect(status(page)).toHaveText('Ваш ход');
  await button(page, 'Закончить ход').tap();

  await expect(status(page)).toHaveText('Победа!');
  await expect(page.getByText('Медаль ваша: прогнать кракена ударом по голове.')).toBeVisible();
  await expect(page.getByText('Открыта вариация «Буревестник».')).toBeVisible();
  await expect(page.getByText('Уровень 2, «Каменный перевал», ещё строится.')).toBeVisible();
  await expect(journal(page)).toHaveCount(1);
  await expect(journal(page)).toContainText(/уровень 1: победа, захват замка.*медаль/);

  await button(page, 'К уровням').tap();
  await expect(head(page, 'Тихая бухта')).toContainText('Пройден, медаль');
  await expect(head(page, 'Каменный перевал')).toBeDisabled();

  // The same level again, now with the bird: only the knights can be changed, and only one of them.
  await page.reload();
  await head(page, 'Тихая бухта').tap();
  await expect(page.locator('.sea-row button')).toHaveCount(2);
  const place = (name: string, file: number) => button(page, `${name}, место ${file}`);
  const option = (name: string) => page.getByRole('radio', { name: new RegExp(`^${name}\\.`) });
  await place('Конь', 2).tap();
  await option('Буревестник').tap();
  await place('Конь', 7).tap();
  await expect(option('Буревестник')).toBeDisabled();
  await expectNoSidewaysScroll(page);
  await button(page, 'В бой').tap();
  await drawn(page);
  await tap(page, 'd4', camera);
  await expect(words(page)).toContainText('Буревестник, цена 3.');
  expect(problems, 'errors in the browser console').toEqual([]);
});

test('after two defeats in a row the bot may be asked to err more', async ({ page }) => {
  const problems = watchForErrors(page);
  await page.goto(ADDRESS);
  await button(page, 'В бой').tap();
  await giveUp(page);
  await expect(button(page, 'Полегче')).toHaveCount(0);
  // A level that was lost begins anew at once.
  await button(page, 'Начать заново').tap();
  await expect(status(page)).toHaveText('Ваш ход');
  await giveUp(page);
  await expect(page.getByText(/^Два поражения подряд\./)).toBeVisible();
  await button(page, 'Полегче').tap();
  await expect(page.getByText('Круг 1 из 40')).toBeVisible();
  await giveUp(page);
  await expect(journal(page)).toHaveCount(3);
  await expect(journal(page).first()).toContainText('уровень 1 полегче: поражение, сдача');
  // It is still there on the card of the level.
  await page.reload();
  await expect(button(page, 'Полегче')).toBeVisible();
  await expect(head(page, 'Каменный перевал')).toBeDisabled();
  expect(problems, 'errors in the browser console').toEqual([]);
});
