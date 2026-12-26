import { expect, test, type Page } from './test.ts';
import { expectNoSidewaysScroll, playMove, scriptedBot, watchForErrors, type Side } from './helpers.ts';

test.use({ season: 'winter' });

declare global {
  interface Window {
    /** Lengths in seconds of the sounds that were started. */
    sounds: number[];
    /** How often the app asked for the speaker. */
    wakes: number;
    /** The most snow in the air over a square that was watched, and since then. */
    air: number;
    /** What happened to the snow on the pieces: the square, and whether there was snow after it. */
    dressed: [square: string, snowy: boolean][];
    /** Pictures in the memory of the page. */
    pictures: number;
  }
}

/** Lengths of the sounds: every sound has its own. */
const LENGTH = { move: 0.2, crunch: 0.24, bells: 2.9 };

async function listen(page: Page): Promise<void> {
  await page.addInitScript(() => {
    window.sounds = [];
    window.wakes = 0;
    const { resume } = AudioContext.prototype;
    AudioContext.prototype.resume = function () {
      window.wakes++;
      return resume.call(this);
    };
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      window.sounds.push(Math.round((this.buffer?.duration ?? 0) * 100) / 100);
      return start.apply(this, args);
    };
  });
}
const sounds = (page: Page) => page.evaluate(() => window.sounds.splice(0));

/** Starts the practice of Fool's Mate against the bot: the player is Black, 1.f3 is played at once. */
async function startGame(page: Page): Promise<void> {
  await page.addInitScript(() => {
    // The bot takes the first line of the trap.
    Math.random = () => 0;
  });
  await page.goto('./#/play/trap/fools-mate');
  await myMove(page);
}
const myMove = (page: Page) => expect(page.locator('.learn-screen .status')).toHaveText('Ваш ход', { timeout: 30_000 });

/** Plays White's moves against a bot that answers with Black's. */
async function playWhite(page: Page, moves: string[]): Promise<void> {
  for (const move of moves) {
    const before = await page.locator('.movelist-item').count();
    await playMove(page, move, 'white');
    await expect(page.locator('.movelist-item')).toHaveCount(before + 2);
  }
}

/** The left upper corner of a square, in parts of the board as this side sees it. */
function cornerOf(square: string, side: Side): [number, number] {
  const [column, row] = [square.charCodeAt(0) - 97, 8 - Number(square[1])];
  return side === 'white' ? [column / 8, row / 8] : [(7 - column) / 8, (7 - row) / 8];
}

/** Red, green, blue and how solid it is: the snow on the ground at a place of a square, from 0 to 1. */
const snowAt = (page: Page, square: string, side: Side, x: number, y: number) =>
  page.locator('.snow-ground').evaluate(
    (node, [left, top]) => {
      const canvas = node as HTMLCanvasElement;
      const pixel = canvas.getContext('2d')?.getImageData(Math.round(left * canvas.width), Math.round(top * canvas.width), 1, 1).data;
      return [...(pixel ?? [])] as [red: number, green: number, blue: number, solid: number];
    },
    cornerOf(square, side).map((corner, i) => corner + (i === 0 ? x : y) / 8) as [number, number],
  );

/**
 * What lies on a square. `trodden`: a piece has cleared the middle, bare wood is there. `trace`: the
 * wood only shines through thin snow. `white`: all of the snow. The edges are white in any case.
 */
const groundAt = (page: Page, square: string, side: Side = 'black') =>
  page.locator('.snow-ground').evaluate((node, [left, top]) => {
    const canvas = node as HTMLCanvasElement;
    const size = canvas.width / 8;
    const data = canvas.getContext('2d')?.getImageData(left * canvas.width, top * canvas.width, size, size).data ?? [];
    const edges: number[] = [];
    const middle: number[] = [];
    for (let i = 0; i < size * size; i++) {
      const [x, y] = [i % size, Math.floor(i / size)].map((at) => Math.abs((at + 0.5) / size - 0.5)) as [number, number];
      if (Math.max(x, y) > 0.47) edges.push(data[4 * i + 3] ?? 0);
      if (Math.max(x, y) < 0.25) middle.push(data[4 * i + 3] ?? 0);
    }
    const bare = middle.filter((solid) => solid < 128).length / middle.length;
    return {
      middle: bare > 0.5 ? 'trodden' : Math.min(...middle) < 230 ? 'trace' : 'white',
      edges: Math.min(...edges) === 255 ? 'white' : 'bare',
    };
  }, cornerOf(square, side));
const SNOW = {
  trodden: { middle: 'trodden', edges: 'white' },
  trace: { middle: 'trace', edges: 'white' },
  white: { middle: 'white', edges: 'white' },
};

/** Watches the air over a square from now on: `window.air` is the most snow that was seen there. */
const watchAir = (page: Page, square: string, side: Side) =>
  page.locator('.snow-air').evaluate((node, [left, top]) => {
    const canvas = node as HTMLCanvasElement;
    window.air = 0;
    const look = () => {
      const size = canvas.width;
      const data = canvas.getContext('2d')?.getImageData(left * size, top * size, size / 8, size / 8).data ?? [];
      let sum = 0;
      for (let i = 3; i < data.length; i += 4) sum += data[i] ?? 0;
      window.air = Math.max(window.air, sum);
      requestAnimationFrame(look);
    };
    look();
  }, cornerOf(square, side));

/** The squares on which a piece has snow. */
const snowyPieces = (page: Page) =>
  page.locator('.board cg-board piece').evaluateAll((list) =>
    list
      .filter((piece) => (piece as HTMLElement).style.getPropertyValue('--snow') !== '')
      .map((piece) => (piece as HTMLElement & { cgKey: string }).cgKey)
      .sort(),
  );

/** What the canvas with the falling snow shows, as one number. */
const flakes = (page: Page) =>
  page.locator('.snow-air').evaluate((node) => {
    const canvas = node as HTMLCanvasElement;
    const data = canvas.getContext('2d')?.getImageData(0, 0, canvas.width, canvas.height).data ?? new Uint8ClampedArray();
    return data.reduce((sum, value, index) => (sum * 31 + value * (index % 977)) % 1_000_003, 7);
  });

/** Waits until the flakes move: the app has seen that the board is in sight, and the time until the bells counts. */
async function inSight(page: Page): Promise<void> {
  await expect(page.locator('.snow-air')).toBeVisible();
  const before = await flakes(page);
  await expect.poll(() => flakes(page)).not.toBe(before);
}

const hide = (page: Page, hidden: boolean) =>
  page.evaluate((value) => {
    Object.defineProperty(document, 'hidden', { value, configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
  }, hidden);

const RANKS = (ranks: string) => [...'abcdefgh'].flatMap((file) => [...ranks].map((rank) => file + rank));

test('a game against the bot begins under snow; a piece shakes it off and treads it down', async ({ page }) => {
  const problems = watchForErrors(page);
  await listen(page);
  await startGame(page);
  // White has played f3. Everything else is covered.
  await expect.poll(() => snowyPieces(page)).toEqual(RANKS('1278').filter((square) => square !== 'f2').sort());
  await expect.poll(() => groundAt(page, 'f3')).toEqual(SNOW.trodden);
  await expect.poll(() => groundAt(page, 'f2')).toEqual(SNOW.trace);
  expect(await groundAt(page, 'e5')).toEqual(SNOW.white);
  await sounds(page);

  // The flakes of this test are all in one corner: what is over e7 fell off the pawn.
  await watchAir(page, 'e7', 'black');
  await page.waitForTimeout(100);
  expect(await page.evaluate(() => window.air)).toBe(0);
  await playMove(page, 'e7e5', 'black');
  await expect.poll(() => page.evaluate(() => window.air), 'crumbs of snow').toBeGreaterThan(0);
  await expect(page.locator('.movelist-item')).toHaveCount(3);
  // e5, and g4 as the bot's answer: each with a knock and a crunch.
  await expect.poll(async () => (await snowyPieces(page)).length).toBe(29);
  expect(await snowyPieces(page)).not.toContain('e5');
  for (const square of ['e5', 'g4']) expect(await groundAt(page, square), square).toEqual(SNOW.trodden);
  for (const square of ['e7', 'g2']) await expect.poll(() => groundAt(page, square), square).toEqual(SNOW.trace);
  expect(await sounds(page)).toEqual([LENGTH.move, LENGTH.crunch, LENGTH.move, LENGTH.crunch]);
  await expectNoSidewaysScroll(page);
  expect(problems, 'errors in the browser console').toEqual([]);
});

test('snow comes back to a square and a piece without a blink, also when the graphics chip lost its memory', async ({ page }) => {
  // A game of fifteen moves: some 12 seconds, more on a busy machine.
  test.setTimeout(60_000);
  await scriptedBot(page, ['e7e5', 'g8f6', 'b8c6', 'f8c5', 'd7d6', 'c8e6', 'd8d7', 'e8g8', 'a7a6', 'h7h6', 'a8b8']);
  await page.goto('./#/play');
  await page.getByRole('button', { name: 'Начать партию' }).tap();
  await myMove(page);
  await playWhite(page, ['e2e4']);
  await expect.poll(async () => (await snowyPieces(page)).length).toBe(30);
  await page.locator('.board').evaluate((board) => {
    window.dressed = [];
    new MutationObserver((changes) => {
      for (const { target } of changes) {
        const piece = target as HTMLElement & { cgKey: string };
        window.dressed.push([piece.cgKey, piece.style.getPropertyValue('--snow') !== '']);
      }
    }).observe(board, { subtree: true, attributeFilter: ['style'] });
  });
  await playWhite(page, ['g1f3', 'b1c3', 'f1c4', 'd2d3']);
  expect(await groundAt(page, 'e2', 'white'), 'five moves after the pawn left').toEqual(SNOW.trace);
  await playWhite(page, ['c1e3', 'd1d2', 'e1g1']);
  expect(await groundAt(page, 'e2', 'white'), 'eight moves after it').toEqual(SNOW.white);
  expect(await snowyPieces(page)).not.toContain('e4');
  await playWhite(page, ['h2h3', 'a2a3', 'a1b1']);
  await expect.poll(() => snowyPieces(page)).toEqual(expect.arrayContaining(['e4', 'e5']));
  // Five steps of snow, and once there is some, it does not go away in between.
  const pawn = (await page.evaluate(() => window.dressed)).filter(([square]) => square === 'e4').map(([, snowy]) => snowy);
  const first = pawn.indexOf(true);
  expect(pawn.slice(first).length, 'steps of the snow on e4').toBeGreaterThanOrEqual(3);
  expect(pawn.slice(first)).not.toContain(false);

  // What a graphics chip does that lost its memory: the picture is empty, then this event comes.
  const look = async () => Promise.all(['e2', 'a1', 'd5', 'c4'].map((square) => groundAt(page, square, 'white')));
  const before = [SNOW.white, SNOW.trace, SNOW.white, SNOW.trodden];
  await expect.poll(look).toEqual(before);
  const picture = () => page.locator('.snow-ground').evaluate((node) => (node as HTMLCanvasElement).toDataURL());
  let byMoves = '';
  await expect.poll(async () => byMoves === (byMoves = await picture()), 'the last square is drawn').toBe(true);
  await page.locator('.snow-ground').evaluate((node) => {
    const canvas = node as HTMLCanvasElement;
    canvas.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height);
    canvas.dispatchEvent(new Event('contextrestored'));
  });
  await expect.poll(look).toEqual(before);
  await expect.poll(async () => (await picture()) === byMoves, 'drawn at once it is the picture that the moves have made').toBe(true);
});

test('no flake falls over the choice of a promotion', async ({ page }) => {
  await page.goto('./#/board');
  await inSight(page);
  for (const move of ['a2a4', 'b7b5', 'a4b5', 'a7a6', 'b5a6', 'c8b7', 'a6b7', 'b8c6', 'b7a8']) await playMove(page, move, 'white');
  // It covers most of the board: with flakes over it, no two pictures would be the same. Its round
  // corners are left out, the board is seen there.
  const { x = 0, y = 0, width = 0, height = 0 } = (await page.locator('.dialog').boundingBox()) ?? {};
  const look = () => page.screenshot({ clip: { x: x + 20, y: y + 20, width: width - 40, height: height - 40 } });
  const before = await look();
  const flying = await flakes(page);
  await page.waitForTimeout(500);
  expect(await flakes(page), 'the flakes under it fall on').not.toBe(flying);
  expect((await look()).equals(before), 'nothing moves over it').toBe(true);
});

test('a piece that a promotion would take keeps its snow until it is taken', async ({ page }) => {
  await scriptedBot(page, ['b7b5', 'a7a6', 'c8b7', 'b8c6']);
  await page.goto('./#/play');
  await page.getByRole('button', { name: 'Начать партию' }).tap();
  await myMove(page);
  await playWhite(page, ['a2a4', 'a4b5', 'b5a6', 'a6b7']);
  await expect.poll(() => snowyPieces(page)).toContain('a8');
  await playMove(page, 'b7a8', 'white');
  await page.getByRole('button', { name: 'Отмена' }).tap();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect.poll(() => snowyPieces(page)).toContain('a8');
  await playMove(page, 'b7a8', 'white');
  await page.getByRole('button', { name: 'Ферзь' }).tap();
  await expect.poll(() => snowyPieces(page)).not.toContain('a8');
});

test('a style that comes late brings its own snow', async ({ page }) => {
  await startGame(page);
  const [red, , blue] = await snowAt(page, 'e5', 'black', 0.5, 0.5);
  expect(blue, 'the snow of the classic board is a little blue').toBeGreaterThan(red);
  await page.goto('./#/more');
  await page.getByRole('link', { name: /Оформление/ }).tap();
  await page.getByRole('radiogroup', { name: 'Готовый стиль', exact: true }).getByRole('radio', { name: 'Ретро', exact: true }).tap();
  let send = () => {};
  const asked = new Promise<void>((done) => (send = done));
  await page.route(/\/retro-[^/]*\.css$/, async (route) => {
    await asked;
    await route.continue();
  });
  await page.goto('./#/play/trap/fools-mate');
  await page.reload();
  await myMove(page);
  await expect.poll(async () => (await snowyPieces(page)).length).toBe(31);
  const pictures = () => page.locator('.board cg-board piece').evaluateAll((list) => list.map((piece) => (piece as HTMLElement).style.getPropertyValue('--snow')).filter(Boolean));
  const classic = new Set(await pictures());
  send();
  // The snow of the retro board is a little green.
  await expect.poll(async () => { const [r, , b] = await snowAt(page, 'e5', 'black', 0.5, 0.5); return b < r; }).toBe(true);
  await expect.poll(async () => (await pictures()).filter((one) => !classic.has(one)).length, 'pieces with snow of their new outline').toBe(31);
});

test('a window that gets another size keeps its snow and lets the old pictures go', async ({ page }) => {
  await page.addInitScript(() => {
    const { createObjectURL, revokeObjectURL } = URL;
    window.pictures = 0;
    URL.createObjectURL = (blob: Blob) => (window.pictures++, createObjectURL.call(URL, blob));
    URL.revokeObjectURL = (address) => (window.pictures--, revokeObjectURL.call(URL, address));
  });
  await startGame(page);
  await expect.poll(async () => (await snowyPieces(page)).length).toBe(31);
  const first = await page.evaluate(() => window.pictures);
  /** How many pieces have snow that was drawn for this width of a square. */
  const drawnFor = (width: number) =>
    page.locator('.board cg-board piece').evaluateAll(
      async (list, wanted) => {
        const widths = list.map(async (piece) => {
          const picture = new Image();
          picture.src = /url\("(.*)"\)/.exec((piece as HTMLElement).style.getPropertyValue('--snow'))?.[1] ?? '';
          await picture.decode().catch(() => undefined);
          return picture.naturalWidth === wanted;
        });
        return (await Promise.all(widths)).filter(Boolean).length;
      },
      width,
    );
  for (const width of [376, 352, 336, 320]) {
    await page.setViewportSize({ width, height: 824 });
    await expect.poll(() => drawnFor((width / 8) * 3)).toBe(31);
    expect(await groundAt(page, 'e5')).toEqual(SNOW.white);
  }
  expect(await page.evaluate(() => window.pictures), 'pictures of two sizes at most').toBeLessThanOrEqual(2 * first);
});

test('on the other boards snow only falls, and stops with the page', async ({ page }) => {
  await listen(page);
  await page.goto('./#/board');
  await expect(page.locator('.snow-air')).toBeVisible();
  const before = await flakes(page);
  await expect.poll(() => flakes(page)).not.toBe(before);
  await playMove(page, 'e2e4', 'white');
  await expect.poll(() => sounds(page), { message: 'no crunch without snow on the squares' }).toEqual([LENGTH.move]);
  await expect(page.locator('.snow-ground')).toHaveCount(0);
  expect(await snowyPieces(page)).toEqual([]);

  await hide(page, true);
  await page.waitForTimeout(100);
  const still = await flakes(page);
  await page.waitForTimeout(400);
  expect(await flakes(page), 'nothing is drawn in the background').toBe(still);
  await hide(page, false);
  await expect.poll(() => flakes(page)).not.toBe(still);
});

test('nothing moves for whoever asked the device for less motion, and the snow still lies', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await startGame(page);
  await expect.poll(async () => (await snowyPieces(page)).length).toBe(31);
  expect(await groundAt(page, 'e5')).toEqual(SNOW.white);
  await expect(page.locator('.snow-air')).toHaveCount(0);
});

test('the switches: no snow for this winter, no bells, and both are kept', async ({ page }) => {
  await listen(page);
  await page.goto('./#/settings');
  await expect(page.getByRole('heading', { name: 'Зимний режим' })).toBeVisible();
  await expect(page.getByLabel('Снег на досках')).toBeChecked();
  await expect(page.getByLabel('Бубенцы', { exact: true })).toBeChecked();
  await expectNoSidewaysScroll(page);
  await page.getByRole('button', { name: 'Бубенцы' }).tap();
  await expect.poll(() => sounds(page)).toEqual([LENGTH.bells]);
  await page.getByRole('button', { name: 'Хруст снега' }).tap();
  await expect.poll(() => sounds(page)).toEqual([LENGTH.crunch]);

  await page.getByText('Снег на досках').tap();
  await expect(page.getByLabel('Бубенцы', { exact: true })).toBeDisabled();
  await page.goto('./#/board');
  await page.reload();
  await expect(page.locator('.board cg-board piece')).toHaveCount(32);
  await page.waitForTimeout(400);
  await expect(page.locator('.snow-air')).toHaveCount(0);
  await page.goto('./#/settings');
  await expect(page.getByLabel('Снег на досках')).not.toBeChecked();
  await page.getByText('Снег на досках').tap();
  await page.goto('./#/board');
  await expect(page.locator('.snow-air')).toBeVisible();
});

test('bells ring once in one to three minutes of time with a board, unless they are switched off', async ({ page }) => {
  await listen(page);
  await page.clock.install();
  await page.goto('./#/board');
  await expect(page.locator('.snow-air')).toBeVisible();
  await playMove(page, 'e2e4', 'white');
  await expect.poll(() => sounds(page)).toEqual([LENGTH.move]);
  await page.clock.fastForward(55_000);
  expect(await sounds(page), 'not in the first minute').toEqual([]);
  await page.clock.fastForward(126_000);
  await expect.poll(() => sounds(page)).toEqual([LENGTH.bells]);

  // The time of a screen without a board does not count.
  await page.goto('./#/settings');
  await expect(page.getByLabel('Бубенцы', { exact: true })).toBeVisible();
  await page.clock.fastForward(300_000);
  expect(await sounds(page)).toEqual([]);
  await page.getByText('Бубенцы').first().tap();
  await page.goto('./#/board');
  await inSight(page);
  await page.clock.fastForward(181_000);
  await page.clock.fastForward(181_000);
  expect(await sounds(page), 'switched off').toEqual([]);
});

test('the time until the bells goes on with the next board, and stands still without one', async ({ page }) => {
  // Half way between one and three minutes.
  await page.addInitScript(() => (Math.random = () => 0.5));
  await listen(page);
  await page.clock.install();
  await page.goto('./#/board');
  await expect(page.locator('.snow-air')).toBeVisible();
  await playMove(page, 'e2e4', 'white');
  await expect.poll(() => sounds(page)).toEqual([LENGTH.move]);
  await page.clock.fastForward(60_000);
  await page.goto('./#/settings');
  await expect(page.getByLabel('Бубенцы', { exact: true })).toBeVisible();
  await page.clock.fastForward(300_000);
  await page.goto('./#/board');
  await inSight(page);
  await page.clock.fastForward(35_000);
  expect(await sounds(page), 'a minute and a half with a board').toEqual([]);
  await page.clock.fastForward(30_000);
  await expect.poll(() => sounds(page), 'two minutes').toEqual([LENGTH.bells]);
});

test('with the sounds switched off the winter is silent too', async ({ page }) => {
  await listen(page);
  await page.clock.install();
  await startGame(page);
  await page.goto('./#/settings');
  await page.getByText('Звуки ходов', { exact: true }).tap();
  await expect(page.getByLabel('Звуки ходов', { exact: true })).not.toBeChecked();
  await expect(page.getByLabel('Бубенцы', { exact: true })).toBeChecked();
  await sounds(page);
  await page.evaluate(() => (window.wakes = 0));
  await page.goto('./#/play/trap/fools-mate');
  await myMove(page);
  await playMove(page, 'e7e5', 'black');
  await expect.poll(async () => (await snowyPieces(page)).length).toBe(29);
  await page.clock.fastForward(181_000);
  await page.clock.fastForward(181_000);
  expect(await sounds(page), 'no crunch and no bells').toEqual([]);
  expect(await page.evaluate(() => window.wakes), 'nobody asked for the speaker').toBe(0);
});

test.describe('out of season', () => {
  test.use({ season: 'summer' });
  test('there is no snow and nothing to switch', async ({ page }) => {
    await startGame(page);
    await page.waitForTimeout(400);
    await expect(page.locator('.snow-air, .snow-ground')).toHaveCount(0);
    await page.goto('./#/settings');
    await expect(page.getByRole('heading', { name: 'Звуки и вибрация' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Зимний режим' })).toHaveCount(0);
  });
});
