import type { Page } from '@playwright/test';
import { Chess } from 'chess.js';
import { bestMove, distance, endingState } from '../src/core/endings.ts';
import type { Ending } from '../shared/endings.ts';
import { expectNoSidewaysScroll, playMove, watchForErrors } from './helpers.ts';
import { expect, test } from './test.ts';

test.use({ deviceScaleFactor: 1 });
test.setTimeout(90_000);

const status = (page: Page) => page.locator('.learn-screen .status');
const moves = (page: Page) => page.locator('.movelist-item .move');

/** The position on the screen: the start and the moves that were made. */
async function position(page: Page): Promise<Chess> {
  const chess = new Chess((await page.locator('[data-start]').getAttribute('data-start')) ?? '');
  for (const san of await moves(page).allTextContents()) chess.move(san);
  return chess;
}

/** Opens an ending; always the same start, because chance always says the same. */
async function open(page: Page, title: string, chance: number): Promise<void> {
  await page.addInitScript((value) => {
    Math.random = () => value;
  }, chance);
  await page.goto('./#/puzzles');
  await page.getByRole('link', { name: /Простые окончания/ }).tap();
  await page.getByRole('link', { name: new RegExp(title) }).tap();
  await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible();
  await expect(status(page)).toHaveText('Ваш ход');
}

/** Plays the shortest way to the goal; Black answers by itself. */
async function win(page: Page, ending: Ending): Promise<number> {
  for (let made = 1; ; made++) {
    const chess = await position(page);
    const move = bestMove(chess, ending);
    if (!move) throw new Error(`No way to win in ${chess.fen()}`);
    const ply = chess.history().length;
    await playMove(page, move.from + move.to, 'white');
    if (move.promotion) await page.getByRole('button', { name: 'Ферзь' }).tap();
    chess.move(move);
    if (endingState(chess, ending) === 'won') return made;
    await expect(moves(page)).toHaveCount(ply + 2);
    await expect(status(page)).toHaveText('Ваш ход');
  }
}

for (const [ending, title, done] of [
  ['queen', 'Мат ферзём', 'Мат. Вы выиграли'],
  ['rook', 'Мат ладьёй', 'Мат. Вы выиграли'],
  ['pawn', 'Проведение пешки', 'Пешка прошла. Вы выиграли'],
] as const) {
  test(`${title}: the best play wins in the promised number of moves, then comes another position`, async ({ page }) => {
    const problems = watchForErrors(page);
    await open(page, title, 0.4);
    await expectNoSidewaysScroll(page);
    const best = distance(await position(page)) >> 1;
    await expect(page.getByText(`Самый быстрый путь, ходов: ${best}.`)).toBeVisible();
    const start = await page.locator('[data-start]').getAttribute('data-start');
    expect(await win(page, ending)).toBe(best);
    await expect(status(page)).toHaveText(done);
    await expect(page.getByText(`Получилось! Ходов: ${best}, быстрее нельзя.`)).toBeVisible();

    await page.evaluate(() => (Math.random = () => 0.7));
    await page.getByRole('button', { name: 'Другая позиция' }).tap();
    await expect(status(page)).toHaveText('Ваш ход');
    await expect(moves(page)).toHaveCount(0);
    expect(await page.locator('[data-start]').getAttribute('data-start')).not.toBe(start);
    expect(problems, 'errors in the browser console').toEqual([]);
  });
}

test('a lost queen ends the exercise with a reason; the move goes back, a hint helps', async ({ page }) => {
  await open(page, 'Мат ферзём', 0.4);
  // A start from which the queen can go next to the black king, away from her own.
  let slip: string | undefined;
  for (let step = 0; step < 20 && !slip; step++) {
    const chess = await position(page);
    slip = chess.moves({ verbose: true }).find((move) => {
      chess.move(move);
      const taken = endingState(chess, 'queen') === 'taken';
      chess.undo();
      return taken;
    })?.lan;
    if (!slip) await page.getByRole('button', { name: 'Другая позиция' }).tap();
  }
  if (!slip) throw new Error('No such move');
  await playMove(page, slip, 'white');
  await expect(status(page)).toHaveText('Победа упущена');
  await expect(page.getByText(/Ферзь стоит рядом с чёрным королём без защиты/)).toBeVisible();
  await page.getByRole('button', { name: 'Вернуть ход' }).tap();
  await expect(status(page)).toHaveText('Ваш ход');
  await expect(moves(page)).toHaveCount(0);

  await page.getByRole('button', { name: 'Подсказка' }).tap();
  await expect(page.getByText('Ходит отмеченная фигура.')).toBeVisible();
  await page.getByRole('button', { name: 'Показать ход' }).tap();
  await expect(page.getByText('Ход показан стрелкой. Сделайте его.')).toBeVisible();
  await win(page, 'queen');
  await expect(page.getByText('Подсказок: 1, возвратов хода: 1.')).toBeVisible();
});

