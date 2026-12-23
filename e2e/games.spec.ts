import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';
import { chesscomFile, chesscomGame, MATED, MISSED_MATE } from '../tests/fixtures/chesscom.ts';
import { databaseName, expectNoSidewaysScroll, playMove, watchForErrors } from './helpers.ts';

// The engine analyses whole games here, and a CI machine is several times slower than a desktop.
test.setTimeout(120_000);

// A made-up game: on move 5 White (the "player") could mate on f7 and played a3 instead.
const PGN = `[Event "Live Chess"]
[Site "Chess.com"]
[White "tester-name"]
[Black "rival-name"]
[Result "*"]

1. e4 {[%clk 0:09:58]} 1... e5 {[%clk 0:09:57]} 2. Qh5 Nc6 3. Bc4 g6 4. Qf3 Nd4 5. a3 *`;

test('own games become exercises, and no name is kept', async ({ page }) => {
  const problems = watchForErrors(page);
  await page.goto('./#/more');
  await page.getByRole('link', { name: /Мои партии/ }).tap();
  await expect(page.getByRole('heading', { level: 1, name: 'Мои партии' })).toBeVisible();
  await expect(page.getByText('Упражнений пока нет.')).toBeVisible();

  await page.getByRole('textbox').fill(PGN);
  await page.getByRole('button', { name: 'Прочитать' }).tap();
  await expect(page.getByText('Партий прочитано: 1.')).toBeVisible();
  await page.getByRole('radio', { name: 'tester-name' }).tap();
  const find = page.getByRole('button', { name: 'Найти ошибки' });
  await expect(find).toBeEnabled({ timeout: 30_000 });
  await find.tap();
  await expect(page.getByText(/Партий просмотрено: 1\. Новых упражнений: 1\./)).toBeVisible({ timeout: 60_000 });
  await expect(page.getByText('Всего: 1 упражнение. Пора повторить: 1.')).toBeVisible();
  // The text with the names is gone from the screen.
  await expect(page.getByRole('textbox')).toHaveValue('');
  await expectNoSidewaysScroll(page);

  // The same game again adds nothing.
  await page.getByRole('textbox').fill(PGN);
  await page.getByRole('button', { name: 'Прочитать' }).tap();
  await page.getByRole('radio', { name: 'tester-name' }).tap();
  await page.getByRole('button', { name: 'Найти ошибки' }).tap();
  await expect(page.getByText(/Новых упражнений: 0\. Уже были в списке: 1\./)).toBeVisible({ timeout: 60_000 });

  // The exercise: Black plays 4...Nd4, White must find 5.Qxf7#.
  await page.getByRole('link', { name: 'Решать' }).tap();
  const status = page.locator('.learn-screen .status');
  await expect(page.locator('.movelist-item')).toHaveCount(1);
  await expect(status).toHaveText('Ваш ход');
  await playMove(page, 'f3f7', 'white');
  await expect(status).toHaveText('Задача завершена');
  await expect(page.getByText('Решено без ошибок и подсказок.')).toBeVisible();
  await expect(page.getByText('В партии вы сыграли a3.')).toBeVisible();
  await page.getByRole('link', { name: 'К моим партиям' }).tap();
  await expect(page.getByText('Всего: 1 упражнение. Пора повторить: 0.')).toBeVisible();

  // The progress file has the position and nothing that names anybody.
  await page.goto('./#/data');
  const downloading = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Сохранить файл' }).tap();
  const text = await readFile(await (await downloading).path(), 'utf8');
  const file = JSON.parse(text);
  expect(file.format).toBe(7);
  const [exercise] = Object.values(file.data.own) as { moves: string; played: string }[];
  expect(exercise).toMatchObject({ moves: 'c6d4 f3f7', played: 'a3' });
  expect(Object.keys(exercise ?? {}).sort()).toEqual(['addedAt', 'fen', 'id', 'loss', 'moves', 'played']);
  expect(text).not.toContain('tester-name');
  expect(text).not.toContain('rival-name');
  expect(text).not.toContain('Chess.com');

  // Nothing with the names in the device's storage either.
  const stored = await page.evaluate(
    (database) =>
      new Promise<string>((resolve, reject) => {
        const open = indexedDB.open(database);
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const db = open.result;
          const names = [...db.objectStoreNames];
          const tx = db.transaction(names);
          const all: unknown[] = [];
          let left = names.length;
          for (const name of names) {
            const request = tx.objectStore(name).getAll();
            request.onsuccess = () => {
              all.push(request.result);
              if (--left === 0) resolve(JSON.stringify(all));
            };
          }
        };
      }),
    databaseName,
  );
  expect(stored).toContain('c6d4 f3f7');
  expect(stored).not.toContain('tester-name');
  expect(JSON.stringify(await page.evaluate(() => ({ ...localStorage })))).not.toContain('tester-name');

  // The exercise can be removed.
  await page.goto('./#/games');
  await page.getByRole('button', { name: 'Удалить все упражнения' }).tap();
  await page.getByRole('button', { name: 'Да, удалить все' }).tap();
  await expect(page.getByText('Упражнений пока нет.')).toBeVisible();
  expect(problems, 'errors in the browser console').toEqual([]);
});

const MISSED_BEFORE_MATE = 'Nf6';
const pgnFile = (text: string) => ({ name: 'games.pgn', mimeType: 'application/x-chess-pgn', buffer: Buffer.from(text) });
/** 23 games of one month, the player once White and once Black, oldest first; one more is broken. */
const month = () => {
  const games = Array.from({ length: 23 }, (_, index) => {
    const day = index + 1;
    const rival = `made-up-rival-${day}`;
    // Games 1 to 3 are the oldest, so they are not in the first twenty. Only they hold a mistake.
    if (day <= 3) {
      return day % 2 === 1
        ? chesscomGame({ white: 'Tester-Name', black: rival, moves: MISSED_MATE, day, result: '*' })
        : chesscomGame({ white: rival, black: 'tester-name', moves: MATED, day });
    }
    return day % 2 === 1
      ? chesscomGame({ white: 'tester-name', black: rival, moves: ['e4', 'e5', 'Nf3'], day })
      : chesscomGame({ white: rival, black: 'tester-name', moves: ['e4', 'e5', 'Nf3', 'Nc6'], day });
  });
  games.splice(5, 0, chesscomGame({ white: 'tester-name', black: 'x', moves: ['e4', 'e5', 'Ke3'], day: 6 }));
  return `\uFEFF${chesscomFile(games)}`.replace(/\n/g, '\r\n');
};

test('a month of games: the newest twenty first, then the rest', async ({ page }) => {
  const problems = watchForErrors(page);
  await page.goto('./#/games');
  await page.getByLabel('Выбрать файл').setInputFiles(pgnFile(month()));
  await expect(page.getByText('Партий прочитано: 23. Пропущено (не прочитались или не обычные шахматы): 1.')).toBeVisible();
  // The player is in every game, in two spellings; nobody has to choose.
  await expect(page.getByRole('radio', { name: 'tester-name (23 из 23)' })).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByText('Ваших партий: 23. За один раз разбираются 20, начиная с самых новых.')).toBeVisible();
  await expectNoSidewaysScroll(page);
  const find = page.getByRole('button', { name: 'Найти ошибки' });
  await expect(find).toBeEnabled({ timeout: 30_000 });
  await find.tap();
  await expect(page.getByText(/Партий просмотрено: 20\. Новых упражнений: 0\./)).toBeVisible({ timeout: 90_000 });
  await expect(page.getByText('Осталось партий: 3.')).toBeVisible();
  await page.getByRole('button', { name: 'Разобрать следующие: 3' }).tap();
  // White missed 5.Qxf7# twice in the same position, Black once let 4.Qxf7# through.
  await expect(page.getByText(/Партий просмотрено: 3\. Новых упражнений: [12]\. Уже были в списке: 1\./)).toBeVisible({ timeout: 90_000 });
  await expect(page.getByText(/Осталось партий/)).toHaveCount(0);
  const stored = await ownExercises(page);
  expect(stored.map((exercise) => exercise.played)).toContain('a3');
  for (const { played } of stored) expect(['a3', MISSED_BEFORE_MATE, 'Nd4', 'Nc6']).toContain(played);
  expect(problems, 'errors in the browser console').toEqual([]);
});

test('the player has to say who they are when the file does not', async ({ page }) => {
  await page.goto('./#/games');
  await page.getByLabel('Выбрать файл').setInputFiles(pgnFile(chesscomGame({ white: 'one', black: 'two', moves: MATED })));
  await expect(page.getByText('Выберите, кем вы играли.')).toBeVisible();
  await expect(page.getByRole('radio', { checked: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Найти ошибки' })).toBeDisabled();
  await page.getByRole('radio', { name: 'two' }).tap();
  await expect(page.getByText('Ваших партий: 1.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Найти ошибки' })).toBeEnabled({ timeout: 30_000 });
});

test('stopping or leaving keeps what was found, and the run can go on', async ({ page }) => {
  // The newest game holds the mistake; the older ones are long enough to be stopped in.
  const long = ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'Ba4', 'Nf6', 'O-O', 'Be7', 'Re1', 'b5', 'Bb3', 'd6', 'c3', 'O-O'];
  const file = chesscomFile([
    ...Array.from({ length: 15 }, (_, index) => index + 1).map((day) => chesscomGame({ white: 'me', black: `rival-${day}`, moves: [...long, ...['h3', 'Nb8', 'd4', 'Nbd7', 'Nbd2', 'Bb7']], day })),
    chesscomGame({ white: 'me', black: 'rival-20', moves: MISSED_MATE, day: 20, result: '*' }),
  ]);
  await page.goto('./#/games');
  await page.getByLabel('Выбрать файл').setInputFiles(pgnFile(file));
  const find = page.getByRole('button', { name: 'Найти ошибки' });
  await expect(find).toBeEnabled({ timeout: 30_000 });
  await find.tap();
  // The first game is saved before the run is over.
  await expect(page.getByText(/Всего: 1 упражнение/)).toBeVisible({ timeout: 60_000 });
  await page.getByRole('button', { name: 'Остановить' }).tap();
  const summary = page.getByText(/Партий просмотрено: \d+\. Новых упражнений: 1\./);
  await expect(summary).toBeVisible();
  const seen = Number(/просмотрено: (\d+)/.exec((await summary.textContent()) ?? '')?.[1]);
  expect(seen).toBeLessThan(16);
  await page.getByRole('button', { name: `Разобрать следующие: ${16 - seen}` }).tap();
  await expect(page.getByText(`Партия 1 из ${16 - seen}.`)).toBeVisible();
  // Leaving the screen loses nothing that was found.
  await page.goto('./#/more');
  await page.reload();
  await page.goto('./#/games');
  await expect(page.getByText(/Всего: 1 упражнение/)).toBeVisible();

  // With one exercise there is no other one to go to, and taking it out is for good.
  await page.getByRole('link', { name: 'Решать' }).tap();
  await expect(page.locator('.learn-screen .status')).toHaveText('Ваш ход');
  await playMove(page, 'f3f7', 'white');
  await page.getByRole('button', { name: 'Следующая задача' }).tap();
  await expect(page.getByText('Других упражнений пока нет.')).toBeVisible();
  await page.goto('./#/games');
  await page.getByRole('link', { name: 'Решать' }).tap();
  await expect(page.locator('.learn-screen .status')).toHaveText('Ваш ход');
  await playMove(page, 'f3f7', 'white');
  await page.getByRole('button', { name: 'Убрать это упражнение' }).tap();
  await expect(page.getByText('Упражнений пока нет.')).toBeVisible();
  // A reload in the same instant would cut the write off.
  await expect.poll(() => ownExercises(page)).toHaveLength(0);
  await page.reload();
  await page.goto('./#/games');
  await page.getByLabel('Выбрать файл').setInputFiles(pgnFile(chesscomGame({ white: 'me', black: 'rival-9', moves: MISSED_MATE, result: '*' })));
  await page.getByRole('radio', { name: 'me' }).tap();
  await expect(find).toBeEnabled({ timeout: 30_000 });
  await find.tap();
  // The text of the whole screen: a failure then says what was there instead.
  await expect(page.locator('main')).toContainText('Партий просмотрено: 1. Новых упражнений: 0. Убраны вами раньше: 1.', { timeout: 60_000 });
});

test('an engine that dies in the middle loses nothing that was found', async ({ page }) => {
  await page.addInitScript(() => {
    const send = Worker.prototype.postMessage;
    Worker.prototype.postMessage = function (this: Worker, ...args: unknown[]) {
      // Dies on the first search after the first exercise is on the screen, and only once.
      const found = /Всего: 1 упражнение/.test(document.body.textContent ?? '');
      if (!sessionStorage.getItem('died') && found && String(args[0]).startsWith('go ')) {
        sessionStorage.setItem('died', '1');
        this.dispatchEvent(new ErrorEvent('error', { message: 'the engine died' }));
        return;
      }
      (send as (...all: unknown[]) => void).apply(this, args);
    } as typeof send;
  });
  await page.goto('./#/games');
  const games = [4, 3, 2, 1].map((day) =>
    chesscomGame({ white: 'me', black: `rival-${day}`, moves: day === 4 ? MISSED_MATE : ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6'], day, result: '*' }),
  );
  await page.getByLabel('Выбрать файл').setInputFiles(pgnFile(chesscomFile(games)));
  const find = page.getByRole('button', { name: 'Найти ошибки' });
  await expect(find).toBeEnabled({ timeout: 30_000 });
  await find.tap();
  await expect(page.getByText('Разбор прервался: движок не ответил. Уже найденное сохранено.')).toBeVisible({ timeout: 60_000 });
  await expect(page.getByText('Партий просмотрено: 1. Новых упражнений: 1.')).toBeVisible();
  expect(await ownExercises(page)).toHaveLength(1);
  // A fresh engine takes over where the first one stopped.
  await page.getByRole('button', { name: 'Разобрать следующие: 3' }).tap();
  await expect(page.getByText('Партий просмотрено: 3. Новых упражнений: 0.')).toBeVisible({ timeout: 60_000 });
});

test('an older progress file leaves the exercises where they are', async ({ page }) => {
  await page.goto('./#/games');
  await page.getByRole('textbox').fill(PGN);
  await page.getByRole('button', { name: 'Прочитать' }).tap();
  await page.getByRole('radio', { name: 'tester-name' }).tap();
  const find = page.getByRole('button', { name: 'Найти ошибки' });
  await expect(find).toBeEnabled({ timeout: 30_000 });
  await find.tap();
  await expect(page.getByText(/Новых упражнений: 1\./)).toBeVisible({ timeout: 60_000 });

  await page.goto('./#/data');
  await expect(page.getByText(/Упражнений из ваших партий: 1\./)).toBeVisible();
  await page.locator('input[type="file"]').setInputFiles('tests/fixtures/backup-format-5.json');
  await expect(page.getByText('Файл сделан без упражнений из ваших партий. Те, что есть на устройстве (1), останутся.')).toBeVisible();
  await page.getByRole('button', { name: 'Заменить данные на устройстве' }).tap();
  await expect(page.getByText('Данные из файла загружены.')).toBeVisible();
  await page.reload();
  expect(await ownExercises(page)).toHaveLength(1);
  await page.goto('./#/games');
  await expect(page.getByText('Всего: 1 упражнение. Пора повторить: 1.')).toBeVisible();
});

async function ownExercises(page: Page): Promise<{ played: string }[]> {
  return page.evaluate(
    (database) =>
      new Promise((resolve, reject) => {
        const open = indexedDB.open(database);
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const request = open.result.transaction('own').objectStore('own').getAll();
          request.onsuccess = () => {
            open.result.close();
            resolve(request.result);
          };
        };
      }),
    databaseName,
  );
}
