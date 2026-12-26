import { HOME, project, viewOf, type Camera } from '../src/ui/board3d/camera.ts';
import { spotOf } from '../src/ui/board3d/men.ts';
import { expect, test, type Page } from './test.ts';
import { expectNoSidewaysScroll, felt, heard, listen, playMove, scriptedBot, testClock, watchForErrors, type Side } from './helpers.ts';

// The two doors to the hidden mode: the lever under the own king, and the cover on the screen «Ещё».

test.use({ deviceScaleFactor: 1 });
test.describe.configure({ timeout: 90_000 });
test.beforeEach(({}, info) => {
  test.skip(!testClock && !info.title.includes('site root'), 'Chess 2 is not in this build (build with VITE_TEST_CLOCK=1)');
});

type Place = readonly [x: number, y: number];

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const state = (page: Page) => page.locator('.game-board').getAttribute('data-lever');
const world = (page: Page) => page.evaluate(() => document.documentElement.dataset.world);

/** One finger, as the browser itself gets it from the screen. */
async function finger(page: Page) {
  const session = await page.context().newCDPSession(page);
  const send = (type: 'touchStart' | 'touchMove' | 'touchEnd', at?: Place) =>
    session.send('Input.dispatchTouchEvent', { type, touchPoints: at ? [{ x: at[0], y: at[1], id: 0 }] : [] });
  return {
    down: (at: Place) => send('touchStart', at),
    up: () => send('touchEnd'),
    async along(from: Place, to: Place, steps = 10) {
      for (let i = 1; i <= steps; i++) await send('touchMove', [from[0] + ((to[0] - from[0]) * i) / steps, from[1] + ((to[1] - from[1]) * i) / steps]);
    },
  };
}

async function newGame(page: Page, side: Side = 'white'): Promise<void> {
  // Away from the end of the last game.
  await page.goto('./#/board');
  await page.goto('./#/play');
  await page.getByRole('radio', { name: side === 'white' ? 'Белые' : 'Чёрные' }).tap({ timeout: 10_000 });
  await button(page, 'Начать партию').tap();
  await expect(page.locator('.game-board cg-board piece.king').first()).toBeVisible();
}

/** One game is over: from now on the doors are there. */
async function finishGame(page: Page): Promise<void> {
  await newGame(page);
  await button(page, 'Сдаться').tap();
  // Now it is written down.
  await expect(page.getByText('Партия проиграна.')).toBeVisible();
}

/** The middle of the square on which the own king stands at the start, and the width of a square. */
async function kingAt(page: Page, side: Side = 'white'): Promise<{ king: Place; size: number }> {
  const board = page.locator('.board cg-board');
  await board.scrollIntoViewIfNeeded();
  const box = await board.boundingBox();
  if (!box) throw new Error('The board is not on the page');
  const size = box.width / 8;
  return { king: [box.x + (side === 'white' ? 4.5 : 3.5) * size, box.y + 7.5 * size], size };
}

/** Holds the king until he sways, then swipes: to the right with `way` 1. */
async function topple(page: Page, king: Place, size: number, way = 1): Promise<void> {
  const one = await finger(page);
  await one.down(king);
  await page.waitForTimeout(1200);
  await one.along(king, [king[0] + way * size, king[1]]);
  // A slow computer draws late: he falls while the finger is still there.
  await expect.poll(() => state(page), { timeout: 20_000 }).not.toBeNull();
  await one.up();
}

/** The game stands where White may castle: 1.e4 e5 2.Nf3 Nc6 3.Bc4 Nf6. */
async function castlingGame(page: Page): Promise<void> {
  await scriptedBot(page, ['e7e5', 'b8c6', 'g8f6']);
  await finishGame(page);
  await newGame(page);
  for (const [i, move] of ['e2e4', 'g1f3', 'f1c4'].entries()) {
    await playMove(page, move, 'white');
    await expect(page.locator('.movelist-item')).toHaveCount(2 * i + 2);
  }
}

/** White has castled, and no lever was in the way. */
async function castled(page: Page): Promise<void> {
  await expect(page.locator('.movelist-item').nth(6)).toHaveText(/O-O/);
  expect(await state(page)).toBeNull();
  await expect(page.locator('.lever-stage')).toHaveCount(0);
}

const isOpen = (page: Page) => expect.poll(() => state(page), { timeout: 30_000 }).toBe('open');

async function atHome(page: Page): Promise<void> {
  await expect(page.getByRole('heading', { name: 'Chess 2', level: 1 })).toBeVisible({ timeout: 20_000 });
  expect(new URL(page.url()).hash).toBe('#/chess2');
  expect(await world(page)).toBe('chess2');
  await expect(page).toHaveTitle('Chess 2');
}

test('a king who is held and then swiped falls, and the lever under him leads to Chess 2', async ({ page }) => {
  const problems = watchForErrors(page);
  await listen(page);
  await finishGame(page);
  await newGame(page);
  const { king, size } = await kingAt(page);
  await expect(page.locator('.lever-stage')).toHaveCount(0);
  await heard(page);
  await felt(page);
  await topple(page, king, size);
  await isOpen(page);
  // He lies on the next square.
  const lies = await page.locator('.board piece.king.white:not(.ghost)').boundingBox();
  expect((lies?.x ?? 0) + (lies?.width ?? 0) / 2).toBeGreaterThan(king[0] + 0.6 * size);
  expect((await felt(page)).length).toBeGreaterThan(1);
  expect(await heard(page)).toContain(0.86);

  // Halfway it resists, and goes back when it is let go.
  const one = await finger(page);
  const knob: Place = [king[0], king[1] - 1.35 * size];
  await one.down(knob);
  await one.along(knob, [knob[0], knob[1] + 0.7 * size]);
  await one.up();
  await page.waitForTimeout(400);
  expect(await state(page)).toBe('open');
  expect(await world(page)).toBeUndefined();

  await one.down(knob);
  await one.along(knob, [knob[0], knob[1] + 1.9 * size]);
  await one.up();
  await atHome(page);
  await expectNoSidewaysScroll(page);

  // The game was left, as when somebody goes to another screen: it is neither won nor lost.
  await page.goto('./');
  await expect(page.getByText('Сегодня сделано упражнений: 1.')).toBeVisible();
  expect(await world(page)).toBeUndefined();
  // From now on the lever stands above everything else in «Ещё».
  await page.goto('./#/more');
  await expect(page.getByRole('region', { name: 'Chess 2' }).getByRole('button', { name: 'Рычаг: потянуть вниз' })).toBeInViewport();
  const [card, first] = [await page.locator('.shield').boundingBox(), await page.getByRole('link', { name: /Игра с ботом/ }).boundingBox()];
  expect(card?.y ?? 0).toBeLessThan(first?.y ?? 0);
  expect(problems).toEqual([]);
});

test('Black: he falls to the left too, and stands up again when somebody taps elsewhere', async ({ page }) => {
  await scriptedBot(page, ['e2e4', 'g1f3']);
  await finishGame(page);
  await newGame(page, 'black');
  await expect(page.locator('.movelist-item')).toHaveCount(1);
  const { king, size } = await kingAt(page, 'black');
  await topple(page, king, size, -1);
  await isOpen(page);
  const lies = await page.locator('.board piece.king.black:not(.ghost)').boundingBox();
  expect((lies?.x ?? 0) + (lies?.width ?? 0) / 2).toBeLessThan(king[0] - 0.6 * size);
  await page.touchscreen.tap(king[0] + 2 * size, king[1] - 3 * size);
  await expect.poll(() => state(page), { timeout: 15_000 }).toBeNull();
  await expect(page.locator('.lever-stage')).toHaveCount(0);
  // Everybody stands where he stood, and the game goes on.
  const stands = await page.locator('.board piece.king.black:not(.ghost)').boundingBox();
  expect(Math.abs((stands?.x ?? 0) + (stands?.width ?? 0) / 2 - king[0])).toBeLessThan(1);
  await playMove(page, 'e7e5', 'black');
  await expect(page.locator('.movelist-item')).toHaveCount(3);
});

test('nobody touches the lever for ten seconds: the hatch closes and the game goes on', async ({ page }) => {
  await scriptedBot(page, ['e7e5']);
  await finishGame(page);
  await newGame(page);
  const { king, size } = await kingAt(page);
  await topple(page, king, size);
  await isOpen(page);
  const start = Date.now();
  await page.waitForTimeout(7000);
  expect(await state(page)).toBe('open');
  await expect.poll(() => state(page), { timeout: 15_000 }).toBeNull();
  expect(Date.now() - start).toBeGreaterThan(9_500);
  await expect(button(page, 'Сдаться')).toBeVisible();
  await playMove(page, 'e2e4', 'white');
  await expect(page.locator('.movelist-item')).toHaveCount(2);
});

test('a game before the first finished one holds no secret, nor does a quick swipe', async ({ page }) => {
  const asked: string[] = [];
  page.on('request', (request) => asked.push(request.url()));
  const holdAndSwipe = async (hold: number) => {
    const { king, size } = await kingAt(page);
    const one = await finger(page);
    await one.down(king);
    await page.waitForTimeout(hold);
    await one.along(king, [king[0] + size, king[1]]);
    await one.up();
    await page.waitForTimeout(300);
  };
  await newGame(page);
  await holdAndSwipe(1200);
  expect(await state(page)).toBeNull();
  await page.goto('./#/more');
  await expect(page.getByRole('link', { name: /Лицензии/ })).toBeVisible();
  await expect(page.locator('.shield')).toHaveCount(0);
  expect(asked.filter((url) => /assets\/chess2/i.test(url))).toEqual([]);

  await finishGame(page);
  await newGame(page);
  await expect.poll(() => asked.filter((url) => /assets\/chess2.*king/i.test(url)).length).toBeGreaterThan(0);
  await holdAndSwipe(50);
  expect(await state(page)).toBeNull();
  // The king is held, and somebody thinks: he is put back as if nothing had been.
  const { king } = await kingAt(page);
  const one = await finger(page);
  await one.down(king);
  await page.waitForTimeout(1300);
  await one.up();
  expect(await state(page)).toBeNull();
  await expect(page.locator('.board piece.king.white:not(.ghost)')).toHaveAttribute('style', /^(?!.*rotate)/);
});

test('a king who can move is held for long and dragged two squares: he castles', async ({ page }) => {
  await castlingGame(page);
  const { king, size } = await kingAt(page);
  const one = await finger(page);
  await one.down(king);
  await page.waitForTimeout(1300);
  await one.along(king, [king[0] + 2 * size, king[1]]);
  await page.waitForTimeout(300);
  expect(await state(page)).toBeNull();
  await one.up();
  await castled(page);
});

test('a king who can move is held for long and let go: he stays chosen, and a tap castles', async ({ page }) => {
  await castlingGame(page);
  const { king, size } = await kingAt(page);
  const one = await finger(page);
  await one.down(king);
  await page.waitForTimeout(1300);
  // He does not even tremble.
  await expect(page.locator('.board piece.king.white:not(.ghost)')).toHaveAttribute('style', /^(?!.*rotate)/);
  await one.up();
  await expect(page.locator('.board square.selected')).toBeVisible();
  await page.touchscreen.tap(king[0] + 2 * size, king[1]);
  await castled(page);
});

test('bullet: a king who is held for long makes his move ahead', async ({ page }) => {
  await scriptedBot(page, ['e7e5']);
  await finishGame(page);
  await page.evaluate(() => (window.holdBot = true));
  await page.goto('./#/board');
  await page.goto('./#/play');
  await page.getByRole('radio', { name: 'Пуля' }).tap();
  await page.getByRole('radio', { name: 'Белые' }).tap();
  await button(page, 'Начать партию').tap();
  await playMove(page, 'g1f3', 'white');
  // He has no legal move, but he may take back whatever the bot takes on d1.
  const { king, size } = await kingAt(page);
  const one = await finger(page);
  await one.down(king);
  await page.waitForTimeout(1300);
  await one.along(king, [king[0] - size, king[1]]);
  await page.waitForTimeout(300);
  await one.up();
  expect(await state(page)).toBeNull();
  await expect(page.locator('.board square.current-premove').filter({ visible: true })).toHaveCount(2);
});

test.describe('on the 3D board', () => {
  const canvas = (page: Page) => page.locator('.board3d canvas[role=img]');

  /** Where a place over a square is on the page; the board stands as at first. */
  async function over(page: Page, square: 'e1' | 'g1', height: number, near = 0): Promise<Place> {
    const box = await canvas(page).boundingBox();
    if (!box) throw new Error('The 3D board is not on the page');
    const [x, z] = spotOf(square, false);
    const [across, down] = project(viewOf(HOME as Camera, 1), [x, height, z + near]);
    return [box.x + across * box.width, box.y + down * box.height];
  }

  async function open3D(page: Page): Promise<void> {
    await button(page, '3D-доска').tap();
    await expect.poll(() => canvas(page).getAttribute('data-rest'), { timeout: 60_000 }).toContain('yaw');
    await canvas(page).scrollIntoViewIfNeeded();
  }

  test('the same lever comes out of the same square', async ({ page }) => {
    test.setTimeout(150_000);
    const problems = watchForErrors(page);
    await finishGame(page);
    await newGame(page);
    await open3D(page);
    await topple(page, await over(page, 'e1', 0.5), 45);
    await isOpen(page);
    // The ball stands behind the joint and a little under one square high.
    const knob = await over(page, 'e1', 0.89, -0.63);
    const one = await finger(page);
    await one.down(knob);
    await one.along(knob, [knob[0], knob[1] + 110]);
    await one.up();
    await atHome(page);
    expect(problems).toEqual([]);
  });

  test('a king who can move is held for long and swiped: the board turns, as from any other place', async ({ page }) => {
    test.setTimeout(150_000);
    await castlingGame(page);
    await open3D(page);
    const [king, to] = [await over(page, 'e1', 0.5), await over(page, 'g1', 0.5)];
    const one = await finger(page);
    await one.down(king);
    await page.waitForTimeout(1300);
    await one.along(king, to);
    // Long enough for a slow picture.
    await page.waitForTimeout(2500);
    expect(await state(page)).toBeNull();
    await one.up();
    await expect(button(page, 'Вернуть вид')).toBeEnabled();
    expect(await state(page)).toBeNull();
    await expect(page.locator('.movelist-item')).toHaveCount(6);
  });

  test('a king who can move is held for long and let go: he stays chosen, and a tap castles', async ({ page }) => {
    test.setTimeout(150_000);
    await castlingGame(page);
    await open3D(page);
    const one = await finger(page);
    await one.down(await over(page, 'e1', 0.5));
    await page.waitForTimeout(1300);
    await one.up();
    await page.touchscreen.tap(...(await over(page, 'g1', 0)));
    await castled(page);
  });
});

/** Turns a screw with a finger until it falls out. Returns the number of turns. */
async function unscrew(page: Page, n: number): Promise<number> {
  const box = await page.locator(`.screw-${n}`).boundingBox();
  if (!box) throw new Error(`No screw ${n}`);
  const at = (angle: number): Place => [box.x + box.width / 2 + 17 * Math.cos(angle), box.y + box.height / 2 + 17 * Math.sin(angle)];
  const one = await finger(page);
  await one.down(at(0));
  let angle = 0;
  while (angle > -4 * Math.PI && (await page.locator(`.screw-${n}.screw-gone`).count()) === 0) {
    angle -= 0.4;
    await one.along(at(angle), at(angle), 1);
  }
  await one.up();
  return -angle / (2 * Math.PI);
}

test('the spare door: four screws, a cover, a lever; and the same lever leads back', async ({ page }) => {
  const problems = watchForErrors(page);
  await finishGame(page);
  await page.goto('./#/more');
  const shield = page.locator('.shield');
  await expect(shield).toBeVisible();
  await shield.scrollIntoViewIfNeeded();
  // It is the last thing there, and says nothing about what is behind it.
  const [card, last] = [await shield.boundingBox(), await page.getByRole('link', { name: /Лицензии/ }).boundingBox()];
  expect(card?.y ?? 0).toBeGreaterThan(last?.y ?? 0);
  await expect(page.getByText('Chess 2')).toHaveCount(0);

  const loose = await unscrew(page, 3);
  const others = [await unscrew(page, 1), await unscrew(page, 2)];
  expect(loose).toBeLessThan(Math.min(...others) / 2);
  await expect(page.locator('.shield-cover')).toBeVisible();
  await unscrew(page, 4);
  await expect(page.locator('.shield-cover')).toHaveCount(0);

  const lever = page.locator('.lever');
  await expect(lever).toBeInViewport({ ratio: 0.99 });
  await page.waitForTimeout(500);
  const pull = async (from: number, to: number) => {
    const box = await lever.boundingBox();
    if (!box) throw new Error('No lever');
    const place = (share: number): Place => [box.x + box.width / 2, box.y + share * box.height];
    const one = await finger(page);
    await one.down(place(from));
    await one.along(place(from), place(to));
    await one.up();
  };
  await pull(0.2, 0.95);
  await atHome(page);

  await page.waitForTimeout(700);
  await lever.scrollIntoViewIfNeeded();
  await pull(0.85, 0.1);
  await expect(page.getByRole('heading', { name: 'Сегодня', exact: true })).toBeVisible({ timeout: 20_000 });
  expect(await world(page)).toBeUndefined();
  await expect(page).toHaveTitle('Chess Trainer');
  expect(problems).toEqual([]);
});

/** Turns all the screws out with the key. */
async function unscrewByKey(page: Page): Promise<void> {
  for (const n of [1, 2, 3, 4]) {
    const screw = button(page, `Винт ${n}`);
    await screw.focus();
    for (let i = 0; i < 6 && (await screw.isEnabled()); i++) await page.keyboard.press('Enter');
  }
}

test('the lever can be moved from the moment it is there', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await finishGame(page);
  await page.goto('./#/more');
  await expect(page.locator('.shield')).toBeVisible();
  // What Enter does, before the browser has drawn the lever once.
  await page.evaluate(() => {
    new MutationObserver((_, watcher) => {
      const lever = document.querySelector<HTMLElement>('.lever');
      if (!lever) return;
      watcher.disconnect();
      lever.click();
    }).observe(document.body, { childList: true, subtree: true });
  });
  await unscrewByKey(page);
  await atHome(page);
});

test('the lever works without a finger, and Chess 2 has its own header', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await finishGame(page);
  await page.goto('./#/more');
  await unscrewByKey(page);
  await button(page, 'Рычаг: потянуть вниз').press('Enter');
  await atHome(page);
  await page.getByRole('link', { name: /Морская карта/ }).tap();
  await expect(page.getByRole('heading', { name: 'Большая морская карта' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Море', exact: true })).toHaveAttribute('aria-current', 'page');
  await page.getByRole('link', { name: 'Дуэль', exact: true }).tap();
  await expect(page.getByRole('heading', { name: 'Дуэль', exact: true })).toBeVisible();
  await expectNoSidewaysScroll(page);
  await page.getByRole('link', { name: 'Chess 2', exact: true }).tap();
  await atHome(page);
  await button(page, 'Рычаг: поднять вверх').press('Enter');
  await expect(page.getByRole('heading', { name: 'Сегодня', exact: true })).toBeVisible();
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
  expect(await world(page)).toBeUndefined();
});

test.describe('without a network', () => {
  test.use({ serviceWorkers: 'allow' });

  test('without the files of the lever nothing is missed, and what was used once stays', async ({ page, context }) => {
    await page.goto('./');
    await expect(page.getByText('Приложение готово к работе без интернета.')).toBeVisible({ timeout: 30_000 });
    await page.reload();
    // The engine is kept after its first game; the lever was not asked for yet.
    await finishGame(page);
    await context.setOffline(true);
    await newGame(page);
    await page.goto('./#/more');
    await expect(page.getByRole('link', { name: /Лицензии/ })).toBeVisible();
    await page.waitForTimeout(500);
    await expect(page.locator('.shield')).toHaveCount(0);
    await expect(page.getByRole('alert')).toHaveCount(0);

    await context.setOffline(false);
    await page.reload();
    await expect(page.locator('.shield')).toBeVisible();
    await page.goto('./#/chess2');
    await atHome(page);
    await context.setOffline(true);
    await page.reload();
    await atHome(page);
    await page.goto('./#/more');
    await expect(page.locator('.shield')).toBeVisible();
  });
});

test('the site root has no door', async ({ page }) => {
  test.skip(testClock, 'this build is a preview or a test build');
  const asked: string[] = [];
  page.on('request', (request) => asked.push(request.url()));
  await finishGame(page);
  await newGame(page);
  await page.goto('./#/more');
  await expect(page.getByRole('link', { name: /Лицензии/ })).toBeVisible();
  await page.waitForTimeout(500);
  await expect(page.locator('.shield')).toHaveCount(0);
  expect(asked.filter((url) => /chess2/i.test(url.split('/assets/')[1] ?? ''))).toEqual([]);
});
