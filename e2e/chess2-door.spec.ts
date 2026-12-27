import { project, viewOf, type Camera } from '../src/ui/board3d/camera.ts';
import { spotOf } from '../src/ui/board3d/men.ts';
import { dayOf, expect, test, type Page } from './test.ts';
import { expectNoSidewaysScroll, heard, listen, playMove, scriptedBot, settled, testClock, watchForErrors, type Side } from './helpers.ts';

// The way to the hidden mode: screws come out of the board after a game that was lost to the bot, and
// whoever has turned the board over once has a card in «Ещё». It is drawn without a graphics card here,
// so most tests ask for calm; the flight itself is looked at on a real screen.

// One point per pixel is much less work for a machine without a graphics chip.
test.use({ deviceScaleFactor: 1 });
test.describe.configure({ timeout: 150_000 });
test.beforeEach(({}, info) => {
  test.skip(!testClock && !info.title.includes('site root'), 'Chess 2 is not in this build (build with VITE_TEST_CLOCK=1)');
});

type Place = readonly [x: number, y: number];

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const secret = (page: Page) => page.locator('.flip-layer');
const screw = (page: Page, n: number) => button(page, `Винт ${n}`);
const card = (page: Page) => page.locator('.flip-card');
const canvas = (page: Page) => page.locator('.board3d canvas[role=img]');
const calm = (page: Page) => page.emulateMedia({ reducedMotion: 'reduce' });

/** The files of Chess 2 that the page has asked for since now. */
function filesAsked(page: Page): string[] {
  const asked: string[] = [];
  page.on('request', (request) => {
    const file = request.url().split('/assets/')[1] ?? '';
    if (/chess2/i.test(file)) asked.push(file);
  });
  return asked;
}

async function newGame(page: Page, side: Side = 'white', control?: string): Promise<void> {
  // Away from the end of the last game.
  await page.goto('./#/board');
  await page.goto('./#/play');
  if (control) await page.getByRole('radio', { name: control }).tap();
  await page.getByRole('radio', { name: side === 'white' ? 'Белые' : 'Чёрные' }).tap({ timeout: 10_000 });
  await button(page, 'Начать партию').tap({ timeout: 30_000 });
  await expect(button(page, 'Сдаться')).toBeVisible();
}

/** The quickest way to lose. */
async function resign(page: Page): Promise<void> {
  await button(page, 'Сдаться').tap();
  await expect(page.getByText('Партия проиграна.')).toBeVisible();
}

const screwsCome = async (page: Page): Promise<void> => {
  await expect(secret(page)).toHaveClass(/flip-seen/, { timeout: 60_000 });
  await expect(secret(page)).toHaveAttribute('data-flip', 'screws');
};

/** Long enough for the files and the silence after the mate. */
async function nothingComes(page: Page): Promise<void> {
  await page.waitForTimeout(2500);
  await expect(secret(page)).toHaveCount(0);
}

/** Everything until the sea lies there, with the keyboard. */
async function turnOver(page: Page): Promise<void> {
  for (const n of [1, 2, 3, 4]) {
    await screw(page, n).focus();
    // The last one takes all of them away when it is out.
    for (let turn = 0; turn < 6 && (await screw(page, n).isEnabled({ timeout: 1000 }).catch(() => false)); turn++) await page.keyboard.press('Enter');
    if (n < 4) await expect(screw(page, n)).toBeDisabled({ timeout: 60_000 });
  }
  // The king has the focus as soon as the last screw is out. On a slow machine the last press of the loop comes only then, and
  // has pulled him already.
  await expect(secret(page)).toHaveAttribute('data-flip', /^(king|sea)$/, { timeout: 60_000 });
  await button(page, 'Король: вытащить вверх').press('Enter', { timeout: 5000 }).catch(() => undefined);
  await expect(secret(page)).toHaveAttribute('data-flip', 'sea', { timeout: 90_000 });
}

async function atHome(page: Page): Promise<void> {
  await expect(page.getByRole('heading', { name: 'Chess 2', level: 1 })).toBeVisible({ timeout: 20_000 });
  expect(new URL(page.url()).hash).toBe('#/chess2');
  await expect(page).toHaveTitle('Chess 2');
}

/** A finger at the middle of an element touches this element and nothing above it. */
async function expectInReach(page: Page, name: string, role: 'button' | 'link' = 'button'): Promise<void> {
  const element = page.getByRole(role, { name, exact: true });
  await element.scrollIntoViewIfNeeded();
  const isOwn = await element.evaluate((own) => {
    const box = own.getBoundingClientRect();
    // Its edges too, as far as the round corners: half a button is not enough.
    const [across, down] = [[12, box.width / 2, box.width - 12], [4, box.height / 2, box.height - 4]];
    return across.every((x) => down.every((y) => own.contains(document.elementFromPoint(box.left + x, box.top + y))));
  });
  expect(isOwn, `«${name}» can be tapped`).toBe(true);
}

/** One finger, as the browser itself gets it from the screen. */
async function finger(page: Page) {
  const session = await page.context().newCDPSession(page);
  const send = (type: 'touchStart' | 'touchMove' | 'touchEnd', at?: Place) => session.send('Input.dispatchTouchEvent', { type, touchPoints: at ? [{ x: at[0], y: at[1], id: 0 }] : [] });
  return {
    down: (at: Place) => send('touchStart', at),
    up: () => send('touchEnd'),
    async along(from: Place, to: Place, steps = 10) {
      for (let i = 1; i <= steps; i++) await send('touchMove', [from[0] + ((to[0] - from[0]) * i) / steps, from[1] + ((to[1] - from[1]) * i) / steps]);
    },
  };
}

test('during a game there is nothing of it, not even its files, and no move is disturbed', async ({ page }) => {
  await calm(page);
  const problems = watchForErrors(page);
  const asked = filesAsked(page);
  await scriptedBot(page, ['e7e5', 'b8c6', 'g8f6', 'f8c5']);
  await newGame(page);
  for (const [i, move] of ['e2e4', 'g1f3', 'f1c4'].entries()) {
    await playMove(page, move, 'white');
    await expect(page.locator('.movelist-item')).toHaveCount(2 * i + 2);
  }
  // The king is held for long and dragged two squares: he castles.
  const box = await page.locator('.board cg-board').boundingBox();
  if (!box) throw new Error('No board');
  const king: Place = [box.x + (4.5 * box.width) / 8, box.y + (7.5 * box.height) / 8];
  const one = await finger(page);
  await one.down(king);
  await page.waitForTimeout(1300);
  await one.along(king, [king[0] + box.width / 4, king[1]]);
  await one.up();
  await expect(page.locator('.movelist-item').nth(6)).toHaveText(/O-O/);
  await expect(page.locator('.movelist-item')).toHaveCount(8);
  await expect(secret(page)).toHaveCount(0);
  await expect(page.locator('.game-board canvas')).toHaveCount(0);
  expect(asked).toEqual([]);
  await resign(page);
  await screwsCome(page);
  expect(asked.length).toBeGreaterThan(0);
  expect(problems).toEqual([]);
});

for (const [width, height] of [
  [384, 824],
  [360, 640],
  [824, 384],
  [820, 1180],
] as const) {
  test(`the screws lie on the board only, and the result and the review stay in reach at ${width} by ${height}`, async ({ page }) => {
    await calm(page);
    const problems = watchForErrors(page);
    await page.setViewportSize({ width, height });
    await newGame(page, 'white', '10 минут');
    await playMove(page, 'e2e4', 'white');
    // There is a review of two moves and more.
    await expect(page.locator('.movelist-item')).toHaveCount(2, { timeout: 15_000 });
    await resign(page);
    await screwsCome(page);
    // The layer has the place of the board and cuts everything else off.
    const [layer, board] = [await secret(page).boundingBox(), await page.locator('.board').boundingBox()];
    for (const side of ['x', 'y', 'width', 'height'] as const) expect(layer?.[side] ?? 0).toBeCloseTo(board?.[side] ?? -1, 0);
    await expect(secret(page)).toHaveCSS('overflow', 'hidden');
    await expectNoSidewaysScroll(page);
    for (const name of ['Ещё партия', '3D-доска']) await expectInReach(page, name);
    for (const name of ['На главную', 'Разобрать']) await expectInReach(page, name, 'link');
    // Every screw can be touched too.
    for (const n of [1, 2, 3, 4]) {
      await screw(page, n).scrollIntoViewIfNeeded();
      const spot = await screw(page, n).evaluate((own) => {
        const box = own.getBoundingClientRect();
        return document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2) === own;
      });
      expect(spot, `screw ${n}`).toBe(true);
    }
    await page.getByRole('link', { name: 'Разобрать', exact: true }).tap();
    await expect(page.getByRole('heading', { name: 'Отчёт о партии' })).toBeVisible();
    await expect(secret(page)).toHaveCount(0);
    expect(problems).toEqual([]);
  });
}

test('another game begins although the screws are there, and it is an ordinary one', async ({ page }) => {
  await calm(page);
  await newGame(page);
  await resign(page);
  await screwsCome(page);
  await button(page, 'Ещё партия').tap();
  await expect(secret(page)).toHaveCount(0);
  await expect(page.locator('.board')).toBeVisible();
  await playMove(page, 'e2e4', 'white');
  await expect(page.locator('.movelist-item').first()).toHaveText(/e4/);
});

test('Black is mated: the same screws, the letters of Black, and the way to the sea and back to the game', async ({ page }) => {
  await calm(page);
  const problems = watchForErrors(page);
  await listen(page);
  await scriptedBot(page, ['e2e4', 'd1h5', 'f1c4', 'h5f7', 'e2e4']);
  await newGame(page, 'black');
  for (const [i, move] of ['e7e5', 'b8c6', 'g8f6'].entries()) {
    await expect(page.locator('.movelist-item')).toHaveCount(2 * i + 1);
    await playMove(page, move, 'black');
  }
  await expect(page.getByText('Мат. Бот выиграл')).toBeVisible();
  await screwsCome(page);
  await screw(page, 1).focus();
  await page.keyboard.press('Enter');
  // From the first touch on it has the page for itself, and everything behind it is out of reach.
  await expect(secret(page)).toHaveClass(/flip-awake/);
  await expect(page.locator('.header')).toHaveAttribute('inert');
  expect((await secret(page).boundingBox())?.height).toBe(824);
  await heard(page);
  await turnOver(page);
  expect(await heard(page), 'the board comes down').toContain(1.3);
  await expect(page.getByText('Теперь вход всегда в разделе «Ещё».')).toBeVisible();
  await expect(page.getByRole('link', { name: 'В Chess 2' })).toBeVisible();

  // Back to the result, and to the review from there.
  await button(page, 'К партии').tap();
  await expect(secret(page)).toHaveCount(0);
  await expect(page.locator('.header')).not.toHaveAttribute('inert');
  await expect(page.getByText('Партия проиграна.')).toBeVisible();
  await expectInReach(page, 'Ещё партия');
  await expectInReach(page, 'Разобрать', 'link');

  // It was found: from now on a lost game is only a lost game.
  const asked = filesAsked(page);
  await button(page, 'Ещё партия').tap();
  await expect(page.locator('.movelist-item')).toHaveCount(1);
  await resign(page);
  await nothingComes(page);
  expect(asked).toEqual([]);

  // The card stands above everything else in «Ещё», with the picture of what was seen.
  await page.goto('./#/more');
  await expect(card(page)).toBeInViewport();
  await expect(card(page).locator('img')).toHaveAttribute('src', /^data:image\/jpeg/);
  const [first, second] = [await card(page).boundingBox(), await page.getByRole('link', { name: /Игра с ботом/ }).boundingBox()];
  expect((first?.y ?? 0) + (first?.height ?? 0)).toBeLessThanOrEqual(second?.y ?? 0);
  await card(page).tap();
  await atHome(page);
  await expectNoSidewaysScroll(page);

  // For trying it out it can be forgotten; then the next lost game has screws again.
  await button(page, 'Для проверки: забыть вход').tap();
  await expect(page.getByText(/Вход забыт/)).toBeVisible();
  await page.goto('./#/more');
  await expect(page.getByRole('link', { name: /Лицензии/ })).toBeVisible();
  await expect(card(page)).toHaveCount(0);
  await newGame(page);
  await resign(page);
  await screwsCome(page);
  expect(problems).toEqual([]);
});

test('a finger turns a screw out; the cross gives the game back, and the screws come again', async ({ page }) => {
  await calm(page);
  const problems = watchForErrors(page);
  await newGame(page);
  await resign(page);
  await screwsCome(page);
  await screw(page, 2).scrollIntoViewIfNeeded();
  const box = await screw(page, 2).boundingBox();
  if (!box) throw new Error('No screw');
  const at = (angle: number): Place => [box.x + box.width / 2 + 20 * Math.cos(angle), box.y + box.height / 2 - 20 * Math.sin(angle)];
  const one = await finger(page);
  await one.down(at(0));
  for (let i = 1; i <= 22; i++) await one.along(at((i - 1) / 2.5), at(i / 2.5), 1);
  // A finger that leaves in full swing makes the browser swallow a tap of no length that comes after it.
  await page.waitForTimeout(300);
  await one.up();
  await expect(screw(page, 2)).toBeDisabled({ timeout: 60_000 });
  await button(page, 'Закрыть').tap();
  await expect(secret(page)).not.toHaveClass(/flip-awake/);
  await expect(page.locator('.header')).not.toHaveAttribute('inert');
  await expectInReach(page, 'Ещё партия');
  await screwsCome(page);
  await expect(screw(page, 2)).toBeEnabled();
  // Nothing was found yet.
  await page.goto('./#/more');
  await expect(page.getByRole('link', { name: /Лицензии/ })).toBeVisible();
  await expect(card(page)).toHaveCount(0);
  expect(problems).toEqual([]);
});

test('on the 3D board: the board below is turned as before, the screws go with it, and the flat one comes back', async ({ page }) => {
  await calm(page);
  const problems = watchForErrors(page);
  await newGame(page);
  await button(page, '3D-доска').tap();
  await settled(() => canvas(page).getAttribute('data-rest')).toContain('yaw');
  await resign(page);
  await screwsCome(page);
  await page.waitForTimeout(1500);
  const before = await screw(page, 1).boundingBox();
  const box = await canvas(page).boundingBox();
  if (!before || !box) throw new Error('No board');
  const middle: Place = [box.x + box.width / 2, box.y + box.height / 2];
  const one = await finger(page);
  await one.down(middle);
  await one.along(middle, [middle[0] + 90, middle[1]]);
  await one.up();
  await expect(button(page, 'Вернуть вид')).toBeEnabled({ timeout: 30_000 });
  // The screw stands where the corner of the board of the game is now.
  await settled(async () => {
    const camera = JSON.parse((await canvas(page).getAttribute('data-rest')) || 'null') as Camera | null;
    const now = await screw(page, 1).boundingBox();
    if (!camera || !now) return 999;
    const [x, z] = spotOf('a1', false);
    const [across, down] = project(viewOf(camera, box.width / box.height), [x - 0.7, 0, z + 0.7]);
    // It has stepped back a little: everything is nearer to the middle.
    const seen = [0.5 + (across - 0.5) * 0.86, 0.5 + (down - 0.5) * 0.86] as const;
    return Math.hypot(now.x + now.width / 2 - box.x - seen[0] * box.width, now.y + now.height / 2 - box.y - seen[1] * box.height);
  }).toBeLessThan(14);
  await expect(secret(page)).not.toHaveClass(/flip-awake/);
  await button(page, '3D-доска').tap();
  await expect(page.locator('.board cg-board')).toBeAttached();
  await expectInReach(page, 'Ещё партия');
  expect(problems).toEqual([]);
});

test.describe('on time', () => {
  test.use({ season: 'none' });

  test('a bullet game that is lost on time has screws too', async ({ page }) => {
    await calm(page);
    await page.clock.install({ time: dayOf() });
    await newGame(page, 'white', 'Пуля');
    await playMove(page, 'e2e4', 'white');
    await expect(page.locator('.movelist-item')).toHaveCount(2, { timeout: 15_000 });
    await page.clock.fastForward(61_000);
    await expect(page.getByText('Ваше время вышло. Бот выиграл')).toBeVisible();
    await screwsCome(page);
    await expectInReach(page, 'Ещё партия');
  });
});

test('nothing comes after a game that was won, nor in the practice of a trap', async ({ page }) => {
  await calm(page);
  const asked = filesAsked(page);
  await scriptedBot(page, ['f2f3', 'g2g4']);
  await newGame(page, 'black');
  await expect(page.locator('.movelist-item')).toHaveCount(1);
  await playMove(page, 'e7e5', 'black');
  await expect(page.locator('.movelist-item')).toHaveCount(3);
  await playMove(page, 'd8h4', 'black');
  await expect(page.getByText('Мат. Вы выиграли')).toBeVisible();
  await nothingComes(page);
  await page.goto('./#/play/trap/fools-mate');
  await expect(page.locator('.movelist-item')).toHaveCount(1, { timeout: 30_000 });
  await resign(page);
  await nothingComes(page);
  expect(asked).toEqual([]);
});

test.describe('whoever has found it', () => {
  test.beforeEach(async ({ page }) => {
    // As src/storage/door.ts writes it down.
    await page.addInitScript(() => {
      const found = async () => {
        for (const { name } of await indexedDB.databases()) if (name) localStorage.setItem(`${name}#door`, '1');
      };
      void found();
    });
    await page.goto('./#/board');
    await expect(page.locator('.board')).toBeVisible();
    await page.reload();
    await expect.poll(() => page.evaluate(() => Object.keys(localStorage).some((key) => key.endsWith('#door')))).toBe(true);
  });

  test('the board on the card turns over, and Chess 2 is there', async ({ page }) => {
    const problems = watchForErrors(page);
    await page.goto('./#/more');
    await expect(card(page)).toBeVisible();
    await expect(button(page, 'Перевернуть доску')).toHaveCount(0);
    await card(page).tap();
    // Without a graphics card the picture may be too late; then the page changes without it.
    await atHome(page);
    await expect(secret(page)).toHaveCount(0);
    // And back again.
    await page.getByRole('link', { name: 'Назад в тренер' }).tap();
    await expect(page.getByRole('heading', { name: 'Сегодня', exact: true })).toBeVisible();
    expect(problems).toEqual([]);
  });

  test('Chess 2 has its own header, and every page of it is one tap away', async ({ page }) => {
    await calm(page);
    await page.goto('./#/more');
    await card(page).press('Enter');
    await atHome(page);
    await page.getByRole('link', { name: /Морская карта/ }).tap();
    await expect(page.getByRole('heading', { name: 'Большая морская карта' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Море', exact: true })).toHaveAttribute('aria-current', 'page');
    await page.getByRole('link', { name: 'Дуэль', exact: true }).tap();
    await expect(page.getByRole('heading', { name: 'Дуэль', exact: true })).toBeVisible();
    await expectNoSidewaysScroll(page);
    await page.getByRole('link', { name: 'Chess 2', exact: true }).tap();
    await atHome(page);
  });
});

test('the app always starts in the trainer', async ({ page }) => {
  await page.goto('./#/chess2');
  await atHome(page);
  const start = await page.evaluate(async () => {
    const link = document.querySelector<HTMLLinkElement>('link[rel=manifest]');
    if (!link) throw new Error('No manifest');
    const { start_url } = (await (await fetch(link.href)).json()) as { start_url: string };
    return new URL(start_url, link.href).href;
  });
  expect(new URL(start).hash).toBe('');
  await page.goto('about:blank');
  await page.goto(start);
  await expect(page.getByRole('heading', { name: 'Сегодня', exact: true })).toBeVisible();
});

test.describe('without a network', () => {
  test.use({ serviceWorkers: 'allow' });

  test('without its files a lost game is only a lost game, and what was seen once stays', async ({ page, context }) => {
    await calm(page);
    await page.goto('./');
    await expect(page.getByText('Приложение готово к работе без интернета.')).toBeVisible({ timeout: 30_000 });
    await page.reload();
    // The engine is kept after its first game; a game that goes on asks for nothing of the secret.
    await newGame(page);
    await playMove(page, 'e2e4', 'white');
    await expect(page.locator('.movelist-item')).toHaveCount(2, { timeout: 20_000 });
    await context.setOffline(true);
    await resign(page);
    await nothingComes(page);
    await expect(page.getByRole('alert')).toHaveCount(0);
    await expectInReach(page, 'Ещё партия');

    await context.setOffline(false);
    await page.reload();
    await newGame(page);
    await resign(page);
    await screwsCome(page);
    await context.setOffline(true);
    await page.reload();
    await newGame(page);
    await resign(page);
    await screwsCome(page);
  });
});

test('the site root has no door', async ({ page }) => {
  test.skip(testClock, 'this build is a preview or a test build');
  const asked = filesAsked(page);
  await newGame(page);
  await resign(page);
  await nothingComes(page);
  await page.goto('./#/more');
  await expect(page.getByRole('link', { name: /Лицензии/ })).toBeVisible();
  await expect(card(page)).toHaveCount(0);
  expect(asked).toEqual([]);
});
