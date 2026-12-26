import { expect, test, type Page } from './test.ts';
import { expectNoSidewaysScroll, felt, heard, LENGTH, listen, playMove, scriptedBot, watchForErrors, type Side } from './helpers.ts';
import { HOME, LIMITS, project, viewOf, type Camera } from '../src/ui/board3d/camera.ts';
import { spotOf } from '../src/ui/board3d/men.ts';

// The test machines draw without a graphics chip: one point per pixel is nine times less work, and
// it still takes a while.
test.use({ deviceScaleFactor: 1 });
test.describe.configure({ timeout: 90_000 });

/** Pieces jump to their places: half the pictures to draw, for tests that do not look at the way. */
const calm = (page: Page) => page.emulateMedia({ reducedMotion: 'reduce' });

declare global {
  interface Window {
    draws: number;
    /** What has happened to the graphics chip. */
    chip: 'there' | 'lost' | 'back';
  }
}

/** Six kinds of pieces, each drawn at once; the lumps are one more in winter. */
const KINDS = 6 + (process.env.E2E_SEASON === 'winter' ? 1 : 0);
/** The crunch of a step on snow, in seconds: see src/core/winter-sounds.ts. */
const CRUNCH = 0.24;

type Square = Parameters<typeof spotOf>[0];
type Colour = [red: number, green: number, blue: number];

const canvasOf = (page: Page) => page.locator('.board3d canvas[role=img]');
const button = (page: Page) => page.getByRole('button', { name: '3D-доска' });
const homeButton = (page: Page) => page.getByRole('button', { name: 'Вернуть вид' });

/** The camera, as soon as nothing on the 3D board moves any more. */
async function rest(page: Page): Promise<Camera> {
  let camera = '';
  await expect.poll(async () => (camera = (await canvasOf(page).getAttribute('data-rest')) ?? ''), { timeout: 20_000 }).toContain('yaw');
  return JSON.parse(camera) as Camera;
}

/** Where a place over a square is on the page: `right` and `near` go from its middle, in squares. */
async function placeOf(page: Page, square: string, side: Side, { height = 0, right = 0, near = 0 } = {}): Promise<[number, number]> {
  const view = viewOf(await rest(page), 1);
  await canvasOf(page).scrollIntoViewIfNeeded();
  const box = await canvasOf(page).boundingBox();
  if (!box) throw new Error('The 3D board is not on the page');
  const [x, z] = spotOf(square as Square, side === 'black');
  const [across, down] = project(view, [x + right, height, z + near]);
  return [box.x + across * box.width, box.y + down * box.height];
}

async function tap3D(page: Page, square: string, side: Side, height = 0): Promise<void> {
  await page.touchscreen.tap(...(await placeOf(page, square, side, { height })));
}

/** A move with two taps: the piece at the height of its body, then the square. */
async function move3D(page: Page, move: string, side: Side): Promise<void> {
  await tap3D(page, move.slice(0, 2), side, 0.35);
  await tap3D(page, move.slice(2, 4), side);
}

/** The colour that is seen at this place over a square, without the flakes in the air: one may be just there. */
async function colourAt(page: Page, square: string, side: Side, at = {}): Promise<Colour> {
  const [x, y] = await placeOf(page, square, side, at);
  const clip = { x: Math.round(x) - 1, y: Math.round(y) - 1, width: 3, height: 3 };
  const picture = (await page.screenshot({ clip, style: '.snow-air { visibility: hidden }' })).toString('base64');
  return page.evaluate(async (data) => {
    const image = new Image();
    image.src = `data:image/png;base64,${data}`;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1;
    const context = canvas.getContext('2d') as CanvasRenderingContext2D;
    context.drawImage(image, 0, 0, 1, 1);
    return [...context.getImageData(0, 0, 1, 1).data].slice(0, 3) as Colour;
  }, picture);
}

/** What the colours of the 3D board mean, with the colour itself for the message of a failed test. */
const MEANING: Record<string, (colour: Colour) => boolean> = {
  target: ([red, green, blue]) => green > red + 25 && green > blue + 15,
  'last move': ([red, green, blue]) => Math.min(red, green) > blue + 50 && Math.abs(red - green) < 40,
  check: ([red, green, blue]) => red > green + 50 && red > blue + 40,
  'move ahead': ([red, green, blue]) => blue > green + 40 && blue > red + 15,
  wood: ([red, green, blue]) => red > green + 12 && green > blue + 12,
  StormTrack: ([red, green, blue]) => red > green + 40 && green > blue + 60,
  snow: ([red, , blue]) => blue >= red - 4 && red > 120,
  'black piece': ([red, green, blue]) => red + green + blue < 260,
};

/** Starts the practice of Fool's Mate against the bot: the player is Black, 1.f3 is played at once. */
async function startGame(page: Page): Promise<void> {
  await page.addInitScript(() => {
    // The bot takes the first line of the trap.
    Math.random = () => 0;
  });
  await page.goto('./#/play/trap/fools-mate');
  await expect(page.locator('.learn-screen .status')).toHaveText('Ваш ход', { timeout: 30_000 });
}

/** A game with the knight that counts: the player is Black, the bot begins with 1.f3. */
async function startCounted(page: Page, answers: string[] = []): Promise<void> {
  await scriptedBot(page, ['f2f3', ...answers]);
  await page.goto('./#/pieces');
  await page.getByRole('radio', { name: 'Конь g1' }).tap();
  await page.getByRole('button', { name: 'Считать взятия этой фигуры' }).tap();
  await page.goto('./#/play');
  await page.getByRole('radio', { name: 'Чёрные' }).tap();
  await page.getByRole('button', { name: 'Начать партию' }).tap();
  await expect(page.locator('.movelist-item')).toHaveCount(1, { timeout: 30_000 });
}

async function open3D(page: Page): Promise<void> {
  await button(page).tap();
  await expect(page.locator('.board3d:not(.board3d-coming)')).toBeVisible({ timeout: 20_000 });
  await rest(page);
}

/** Fingers on the screen, by their places on the page; none: they are lifted. */
async function touches(page: Page, steps: ['touchStart' | 'touchMove' | 'touchEnd' | 'touchCancel', ...[x: number, y: number][]][]): Promise<void> {
  const cdp = await page.context().newCDPSession(page);
  for (const [type, ...places] of steps) await cdp.send('Input.dispatchTouchEvent', { type, touchPoints: places.map(([x, y], id) => ({ id, x, y })) });
}

/** Moves fingers over the 3D board: each from one place to another, in parts of its picture. */
async function fingers(page: Page, ways: { from: [number, number]; to: [number, number] }[]): Promise<void> {
  const box = await canvasOf(page).boundingBox();
  if (!box) throw new Error('The 3D board is not on the page');
  const at = (share: number) =>
    ways.map(({ from, to }): [number, number] => [
      box.x + (from[0] + (to[0] - from[0]) * share) * box.width,
      box.y + (from[1] + (to[1] - from[1]) * share) * box.height,
    ]);
  await touches(page, [['touchStart', ...at(0)], ...[1, 2, 3, 4, 5, 6, 7, 8].map((i) => ['touchMove', ...at(i / 8)] as ['touchMove', ...[number, number][]]), ['touchEnd']]);
}

/** The names of what a colour can be, and the colour, so that a failed test says what was seen. */
async function expectSeen(page: Page, square: string, side: Side, what: keyof typeof MEANING, at = {}, seen = true): Promise<void> {
  const colour = await colourAt(page, square, side, at);
  const name = `${square}: ${what}, colour ${colour.join(' ')}`;
  expect(name + (MEANING[what]?.(colour) ? ' seen' : ' not seen')).toBe(name + (seen ? ' seen' : ' not seen'));
}

/** How often the graphics chip was asked to draw something. */
async function countDraws(page: Page): Promise<() => Promise<number>> {
  await page.addInitScript(() => {
    const { drawElementsInstanced } = WebGL2RenderingContext.prototype;
    window.draws = 0;
    WebGL2RenderingContext.prototype.drawElementsInstanced = function (...args) {
      window.draws++;
      return drawElementsInstanced.apply(this, args);
    };
  });
  return () => page.evaluate(() => window.draws);
}

for (const season of ['summer', 'winter'] as const) {
  test.describe(`in ${season}`, () => {
    test.use({ season });

    test('a game is played on the 3D board with two taps a move, and everything is marked', async ({ page }) => {
      const problems = watchForErrors(page);
      if (season === 'winter') await calm(page);
      await listen(page);
      await startGame(page);
      await expect(button(page)).toHaveAttribute('aria-pressed', 'false');
      await open3D(page);
      await expect(button(page)).toHaveAttribute('aria-pressed', 'true');
      await expect(page.locator('.board')).toHaveCount(0);
      await expectNoSidewaysScroll(page);
      // The bot has just played 1.f3.
      await expectSeen(page, 'f2', 'black', 'last move');
      await expectSeen(page, 'f3', 'black', 'last move', { right: 0.4, height: 0.05 });
      await expectSeen(page, 'e5', 'black', 'target', {}, false);

      // The king stands in front of the pawn and cannot move: the pawn is meant.
      await tap3D(page, 'e7', 'black', 0.3);
      await expectSeen(page, 'e6', 'black', 'target');
      await expectSeen(page, 'e5', 'black', 'target');
      await expectSeen(page, 'e4', 'black', 'target', {}, false);
      // Another tap lets it go.
      await tap3D(page, 'e7', 'black', 0.55);
      await expectSeen(page, 'e5', 'black', 'target', {}, false);

      await heard(page);
      await felt(page);
      const snow = season === 'winter' ? [CRUNCH] : [];
      await move3D(page, 'e7e5', 'black');
      await expect(page.locator('.movelist-item')).toHaveCount(3);
      await expectSeen(page, 'e5', 'black', 'black piece', { height: 0.3 });
      await expectSeen(page, 'g2', 'black', 'last move');
      expect((await heard(page)).sort(), 'both moves are heard').toEqual([LENGTH.move, LENGTH.move, ...snow, ...snow]);
      expect(await felt(page), 'a tick on taking the piece, then the own move').toEqual(['8', '14']);

      // The queen is taken by her head, which is seen over the squares behind her.
      await tap3D(page, 'd8', 'black', 1.1);
      await tap3D(page, 'h4', 'black');
      await expect(page.locator('.learn-screen .status')).toHaveText('Мат. Вы выиграли');
      await expectSeen(page, 'e1', 'black', 'check', { right: 0.42, height: 0.05 });
      expect((await heard(page)).sort()).toEqual([...snow, LENGTH.mate]);
      // The king himself is red too, beside the queen of the same wood.
      const red = async (square: string) => {
        const [r, g] = await colourAt(page, square, 'black', { height: 0.62 });
        return r - g;
      };
      expect(await red('e1')).toBeGreaterThan((await red('d1')) + 15);

      // The same game on the usual board.
      await button(page).tap();
      await expect(canvasOf(page)).toHaveCount(0);
      await expect(page.locator('.board cg-board piece')).toHaveCount(32);
      await expect(page.locator('.board square.check')).toHaveCount(1);
      expect(problems, 'errors in the browser console').toEqual([]);
    });
  });
}

for (const season of ['summer', 'winter'] as const) {
  test.describe(`in ${season}`, () => {
    test.use({ season });

    test('bullet: a move ahead is played, cancelled or dropped, and a pawn becomes a queen', async ({ page }) => {
      const problems = watchForErrors(page);
      await calm(page);
      // 1.a4 b5 2.axb5 a6 3.bxa6 Bb7 4.axb7 Nc6 5.bxa8=Q
      await scriptedBot(page, ['b7b5', 'a7a6', 'c8b7', 'b8c6', 'd8a8']);
      await page.addInitScript(() => (window.holdBot = true));
      const moves = page.locator('.movelist-item');
      const status = page.locator('.learn-screen .status');
      const answer = async () => {
        await page.waitForFunction(() => window.answer);
        await page.evaluate(() => {
          window.answer?.();
          window.answer = undefined;
        });
      };
      /** A piece may stand on both squares: they are looked at beside its foot. */
      const marked = async (from: string, to: string, seen = true) => {
        await expectSeen(page, from, 'white', 'move ahead', { right: 0.36, near: 0.36 }, seen);
        await expectSeen(page, to, 'white', 'move ahead', { right: 0.36, near: 0.36 }, seen);
      };
      await page.goto('./#/play');
      await page.getByRole('radio', { name: 'Пуля' }).tap();
      await page.getByRole('button', { name: 'Начать партию' }).tap();
      await open3D(page);
      await expectNoSidewaysScroll(page);
      // The clock of the player is right under the board, the buttons under it.
      const tops = await Promise.all(['.game-board', '.clock-row >> nth=1', '.board-tools'].map(async (part) => (await page.locator(part).boundingBox())?.y ?? 0));
      expect(tops).toEqual([...tops].sort((a, b) => a - b));

      // Played as soon as the bot has moved: the pawn could take only then.
      await move3D(page, 'a2a4', 'white');
      await expect(moves).toHaveCount(1);
      await tap3D(page, 'a4', 'white', 0.3);
      await expectSeen(page, 'a5', 'white', 'target');
      await tap3D(page, 'b5', 'white');
      await marked('a4', 'b5');
      await expect(moves).toHaveCount(1);
      await answer();
      await expect(moves).toHaveCount(3);
      await expect(moves.nth(2)).toContainText('axb5');
      await marked('a4', 'b5', false);

      // Cancelled by a tap on the board.
      await move3D(page, 'b5a6', 'white');
      await marked('b5', 'a6');
      await tap3D(page, 'e5', 'white');
      await marked('b5', 'a6', false);
      await answer();
      await expect(moves).toHaveCount(4);
      await expect(status).toHaveText(/Ваш ход/);

      // Dropped: nothing stands on h3 for the pawn to take.
      await move3D(page, 'b5a6', 'white');
      await expect(moves).toHaveCount(5);
      await move3D(page, 'g2h3', 'white');
      await marked('g2', 'h3');
      await answer();
      await expect(moves).toHaveCount(6);
      await expect(status).toHaveText(/Ваш ход/);
      await marked('g2', 'h3', false);

      // On the last rank nobody is asked.
      await move3D(page, 'a6b7', 'white');
      await expect(moves).toHaveCount(7);
      await move3D(page, 'b7a8', 'white');
      await marked('b7', 'a8');
      await answer();
      await expect(moves.nth(8)).toContainText('bxa8=Q');
      await expect(page.getByRole('dialog')).toHaveCount(0);

      // The end of the game takes it back.
      await move3D(page, 'g1f3', 'white');
      await marked('g1', 'f3');
      await page.getByRole('button', { name: 'Сдаться' }).tap();
      await expect(status).toHaveText('Вы сдались');
      await marked('g1', 'f3', false);
      expect(problems, 'errors in the browser console').toEqual([]);
    });
  });
}

test('one finger turns the board, two bring it nearer, a button brings the view back, and it is remembered', async ({ page }) => {
  await startGame(page);
  await open3D(page);
  expect(await rest(page)).toEqual(HOME);
  await expect(homeButton(page)).toBeDisabled();

  await fingers(page, [{ from: [0.3, 0.5], to: [0.6, 0.6] }]);
  const turned = await rest(page);
  expect(Math.abs(turned.yaw), 'to the side').toBeGreaterThan(0.4);
  expect(turned.pitch, 'and higher').toBeGreaterThan(HOME.pitch + 0.05);
  expect(turned.zoom).toBe(1);
  expect(await page.evaluate(() => window.scrollY), 'the page stays').toBe(0);
  await expect(page.locator('.movelist-item'), 'and no piece moves').toHaveCount(1);

  await fingers(page, [
    { from: [0.45, 0.5], to: [0.3, 0.5] },
    { from: [0.55, 0.5], to: [0.7, 0.5] },
  ]);
  const near = await rest(page);
  expect(near.zoom).toBeGreaterThan(2);
  expect(near.zoom).toBeLessThanOrEqual(LIMITS.nearest);

  // A move from here, on squares that are in the picture.
  await move3D(page, 'e7e5', 'black');
  await expect(page.locator('.movelist-item')).toHaveCount(3);
  expect(await rest(page), 'a tap does not turn the board').toEqual(near);

  // The next game is seen from there.
  await page.reload();
  await expect(page.locator('.board3d:not(.board3d-coming)')).toBeVisible({ timeout: 30_000 });
  expect(await rest(page)).toEqual(near);
  await homeButton(page).tap();
  // A tap does not stop the board on its way.
  const box = await canvasOf(page).boundingBox();
  if (box) await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
  await expect(homeButton(page)).toBeDisabled();
  await expect.poll(() => rest(page)).toEqual(HOME);
});

test('the wheel brings the board nearer; a view that was left at once is not remembered', async ({ page }) => {
  const draws = await countDraws(page);
  await calm(page);
  await startGame(page);
  await open3D(page);
  const [x, y] = await placeOf(page, 'd5', 'black');
  await page.mouse.move(x, y);
  await page.mouse.wheel(0, -400);
  await expect(homeButton(page)).toBeEnabled();
  const near = await rest(page);
  expect(near.zoom).toBeGreaterThan(1.5);
  await page.mouse.wheel(0, -200);
  await rest(page);
  const before = await draws();
  await homeButton(page).tap();
  expect(await rest(page)).toEqual(HOME);
  expect((await draws()) - before, 'without motion one picture is enough, and the knight is on its counter').toBe(KINDS);
  await expect(homeButton(page)).toBeDisabled();

  // The way home takes longer than the wheel waits before a view is stored.
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.mouse.wheel(0, -400);
  await expect(homeButton(page)).toBeEnabled();
  await homeButton(page).evaluate((home, [clientX, clientY]) => {
    const canvas = document.querySelector('.board3d canvas[role=img]');
    canvas?.dispatchEvent(new WheelEvent('wheel', { deltaY: -200, clientX, clientY, cancelable: true }));
    (home as HTMLButtonElement).click();
  }, [x, y] as const);
  await page.waitForTimeout(500);
  expect(await rest(page)).toEqual(HOME);
  await expect(homeButton(page)).toBeDisabled();
});

test('a slip of the finger is a tap; two fingers, or one that the phone takes away, are none', async ({ page }) => {
  await calm(page);
  await startGame(page);
  await open3D(page);
  const [x, y] = await placeOf(page, 'd7', 'black', { height: 0.3 });
  const chosen = (yes: boolean) => expectSeen(page, 'd5', 'black', 'target', {}, yes);
  const beside: [number, number] = [x + 60, y - 90];
  for (const both of [[[x, y], beside], [beside, [x, y]]] as [number, number][][]) {
    await touches(page, [['touchStart', ...both.slice(0, 1)], ['touchStart', ...both], ['touchEnd']]);
    await chosen(false);
  }
  await touches(page, [['touchStart', [x, y]], ['touchCancel']]);
  await chosen(false);
  await touches(page, [['touchStart', [x, y]], ['touchMove', [x + 5, y + 4]], ['touchEnd']]);
  await chosen(true);
});

test('a dot behind a tall piece is seen through it, and a tap on it is the move', async ({ page }) => {
  await calm(page);
  await startGame(page);
  await open3D(page);
  await move3D(page, 'e7e5', 'black');
  await expect(page.locator('.movelist-item')).toHaveCount(3);
  await expectSeen(page, 'e7', 'black', 'target', { near: 0.08 }, false);
  await tap3D(page, 'e8', 'black', 0.35);
  // The head of the king is before the lower half of the dot.
  await expectSeen(page, 'e7', 'black', 'target', { near: 0.08 });
  await tap3D(page, 'e7', 'black');
  await expect(page.locator('.movelist-item').nth(3)).toHaveText('Ke7');
});

test.describe('on a dense screen', () => {
  test.use({ deviceScaleFactor: 3 });

  test('no more points are drawn than anybody sees, and another size of the window is followed', async ({ page }) => {
    await calm(page);
    await startGame(page);
    await open3D(page);
    const size = () => canvasOf(page).evaluate((node) => [(node as HTMLCanvasElement).width, node.clientWidth]);
    expect(await size()).toEqual([960, 384]);
    await page.setViewportSize({ width: 824, height: 384 });
    await expect.poll(size).toEqual([360, 144]);
    await tap3D(page, 'd7', 'black', 0.3);
    await expectSeen(page, 'd5', 'black', 'target');
  });
});

test('a pawn waits on the last rank while the player chooses, and goes back when they do not', async ({ page }) => {
  await calm(page);
  // 1.a4 b5 2.axb5 a6 3.bxa6 Bb7 4.axb7 Nc6 5.bxa8
  await scriptedBot(page, ['b7b5', 'a7a6', 'c8b7', 'b8c6', 'd8a8']);
  await page.goto('./#/play');
  await page.getByRole('button', { name: 'Начать партию' }).tap();
  await open3D(page);
  for (const [index, move] of ['a2a4', 'a4b5', 'b5a6', 'a6b7'].entries()) {
    await move3D(page, move, 'white');
    await expect(page.locator('.movelist-item')).toHaveCount(2 * index + 2);
  }
  await expectSeen(page, 'a8', 'white', 'black piece', { height: 0.35 });
  await move3D(page, 'b7a8', 'white');
  const choice = page.getByRole('dialog');
  await expect(choice).toBeVisible();
  // The pawn has taken the rook. How much of the board the dialog covers depends on the font, so it is looked through.
  const seeThrough = (opacity: string) => choice.evaluate((node, value) => void ((node as HTMLElement).style.opacity = value), opacity);
  await seeThrough('0');
  await expectSeen(page, 'a8', 'white', 'black piece', { height: 0.35 }, false);
  await expectSeen(page, 'h8', 'white', 'black piece', { height: 0.35 });
  await seeThrough('1');
  await choice.getByRole('button', { name: 'Отмена' }).tap();
  await expect(choice).toHaveCount(0);
  await expectSeen(page, 'a8', 'white', 'black piece', { height: 0.35 });

  await move3D(page, 'b7a8', 'white');
  await choice.getByRole('button', { name: 'Ферзь' }).tap();
  await expect(page.locator('.movelist-item').nth(8)).toContainText('bxa8=Q');
});

test('nothing is drawn while nothing changes, and a phone in the background rests', async ({ page }) => {
  const draws = await countDraws(page);
  await startGame(page);
  await open3D(page);
  const before = await draws();
  expect(before).toBeGreaterThan(0);
  await page.waitForTimeout(600);
  expect(await draws(), 'a board that nobody touches').toBe(before);
  await tap3D(page, 'd7', 'black', 0.4);
  await rest(page);
  const chosen = await draws();
  expect(chosen).toBeGreaterThan(before);
  // Android may have thrown the picture away: it is drawn once more when the app is seen again.
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await expect.poll(draws).toBe(chosen + KINDS);
});

test('a device without WebGL keeps the usual board', async ({ page }) => {
  await page.addInitScript(() => {
    const { getContext } = HTMLCanvasElement.prototype;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, ...rest: unknown[]) {
      return kind === 'webgl2' ? null : (getContext as (...args: unknown[]) => RenderingContext | null).call(this, kind, ...rest);
    } as typeof getContext;
  });
  await startGame(page);
  await button(page).tap();
  await expect(page.getByText('Это устройство не показывает 3D, поэтому здесь обычная доска.')).toBeVisible();
  await expect(button(page)).toHaveAttribute('aria-pressed', 'false');
  await expect(canvasOf(page)).toHaveCount(0);
  await playMove(page, 'e7e5', 'black');
  await expect(page.locator('.movelist-item')).toHaveCount(3);
  // The next game does not try again by itself.
  await page.reload();
  await expect(page.locator('.learn-screen .status')).toHaveText('Ваш ход', { timeout: 30_000 });
  await expect(page.locator('.board-tools')).toHaveText('3D');
});

test('a 3D board that does not load leaves the usual one, and can be asked for again', async ({ page }) => {
  await calm(page);
  await page.route(/\/knight-[^/]*\.js$/, (route) => route.abort());
  await startGame(page);
  await button(page).tap();
  const message = page.getByText(/^3D-доска не показывается/);
  await expect(message).toBeVisible({ timeout: 20_000 });
  await playMove(page, 'e7e5', 'black');
  await expect(page.locator('.movelist-item')).toHaveCount(3);
  await page.unroute(/\/knight-[^/]*\.js$/);
  await open3D(page);
  await expect(message).toHaveCount(0);
  await expectSeen(page, 'e5', 'black', 'black piece', { height: 0.3 });
});

/** The graphics chip refuses every shader that has this text in it. */
async function refuse(page: Page, text: string): Promise<void> {
  await page.addInitScript((wanted) => {
    const { shaderSource } = WebGL2RenderingContext.prototype;
    WebGL2RenderingContext.prototype.shaderSource = function (shader, source) {
      shaderSource.call(this, shader, source.includes(wanted) ? 'broken' : source);
    };
  }, text);
}

for (const [season, what, text] of [
  ['summer', 'the board', 'uniform sampler2D letters'],
  ['winter', 'the snow', 'uniform sampler2D heights'],
] as const) {
  test.describe(`in ${season}`, () => {
    test.use({ season });

    test(`a graphics chip that refuses ${what}: the usual board stays`, async ({ page }) => {
      await refuse(page, text);
      await startGame(page);
      await button(page).tap();
      await expect(page.getByText(/^3D-доска не показывается/)).toBeVisible({ timeout: 20_000 });
      await expect(canvasOf(page)).toHaveCount(0);
      await playMove(page, 'e7e5', 'black');
      await expect(page.locator('.movelist-item')).toHaveCount(3);
    });
  });
}

test('a graphics chip that refuses the counter of StormTrack: the knight stands without it', async ({ page }) => {
  await calm(page);
  await refuse(page, 'uniform sampler2D digits');
  await startCounted(page, ['a2a3']);
  await open3D(page);
  await expectSeen(page, 'g8', 'black', 'black piece', { height: 0.35 });
  await move3D(page, 'g8f6', 'black');
  await expect(page.locator('.movelist-item')).toHaveCount(3);
  await expectSeen(page, 'f6', 'black', 'black piece', { height: 0.35 });
});

test('a graphics chip that is lost while the 3D board is made: the usual board stays until it is back', async ({ page }) => {
  await calm(page);
  await page.addInitScript(() => {
    const { getContext } = HTMLCanvasElement.prototype;
    window.chip = 'there';
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, ...rest: unknown[]) {
      const context = (getContext as (...args: unknown[]) => RenderingContext | null).call(this, kind, ...rest);
      if (kind !== 'webgl2' || window.chip !== 'there') return context;
      window.chip = 'lost';
      const chip = (context as WebGL2RenderingContext).getExtension('WEBGL_lose_context');
      setTimeout(() => chip?.loseContext(), 50);
      setTimeout(() => {
        window.chip = 'back';
        chip?.restoreContext();
      }, 2000);
      return context;
    } as typeof getContext;
  });
  await startGame(page);
  await button(page).tap();
  const shown = await page.waitForFunction(() => document.querySelector('.board3d:not(.board3d-coming)') && window.chip);
  expect(await shown.jsonValue(), 'the chip is back when the 3D board is shown').toBe('back');
  await expectSeen(page, 'f2', 'black', 'last move');
});

test('a counter that does not come: the 3D board does not wait for it for ever', async ({ page }) => {
  await calm(page);
  await page.route(/\/drums-[^/]*\.js$/, () => undefined);
  await startCounted(page);
  await open3D(page);
  await move3D(page, 'g8f6', 'black');
  await expect(page.locator('.movelist-item')).toHaveCount(3);
});

test('a graphics chip that gives up: the 3D board comes back with it, or the usual board takes its place', async ({ page }) => {
  await calm(page);
  await startGame(page);
  await open3D(page);
  const lose = (back: boolean) =>
    canvasOf(page).evaluate(async (node, returns) => {
      const chip = (node as HTMLCanvasElement).getContext('webgl2')?.getExtension('WEBGL_lose_context');
      delete (node as HTMLCanvasElement).dataset.rest;
      chip?.loseContext();
      if (!returns) return;
      await new Promise((done) => setTimeout(done, 300));
      chip?.restoreContext();
    }, back);
  await lose(true);
  await expectSeen(page, 'f2', 'black', 'last move');
  await move3D(page, 'e7e5', 'black');
  await expect(page.locator('.movelist-item')).toHaveCount(3);

  await lose(false);
  await expect(page.getByText(/^3D-доска не показывается/)).toBeVisible();
  await expect(page.locator('.board cg-board piece')).toHaveCount(32);
  await playMove(page, 'd8h4', 'black');
  await expect(page.locator('.learn-screen .status')).toHaveText('Мат. Вы выиграли');
});

test.describe('winter on the 3D board', () => {
  test.use({ season: 'winter' });

  test('snow lies where the rules say, a piece shakes it off, and flakes fall', async ({ page }) => {
    const draws = await countDraws(page);
    await startGame(page);
    await open3D(page);
    await expectSeen(page, 'e5', 'black', 'snow');
    await expectSeen(page, 'd4', 'black', 'snow');
    await expectSeen(page, 'd7', 'black', 'snow', { height: 0.62 });
    await expect(page.locator('.board3d .snow-air')).toHaveCount(1);
    // The flakes have a canvas of their own: the 3D board rests under them.
    const before = await draws();
    await page.waitForTimeout(500);
    expect(await draws()).toBe(before);

    await move3D(page, 'd7d5', 'black');
    await expect(page.locator('.movelist-item')).toHaveCount(3);
    // The queen covers the near half of the square; beside her crown the wood shines through what is left.
    await expectSeen(page, 'd7', 'black', 'snow', { right: 0.13, near: -0.05 }, false);
    await expectSeen(page, 'd5', 'black', 'black piece', { height: 0.62 });
    await expectSeen(page, 'd5', 'black', 'snow', { right: 0.46, height: 0.05 });

    // The flakes are as fine on a board of another size.
    const flakes = page.locator('.board3d .snow-air');
    const width = () => flakes.evaluate((node) => (node as HTMLCanvasElement).width / node.clientWidth);
    const fine = await width();
    await page.setViewportSize({ width: 320, height: 700 });
    await expect.poll(width).toBeCloseTo(fine, 1);
    expect(await flakes.evaluate((node) => node.clientWidth)).toBe(320);
  });

  test('a piece stands in a print with lumps of snow, and leaves only a trace behind', async ({ page }) => {
    await calm(page);
    await scriptedBot(page, ['e7e5', 'd7d6']);
    await page.goto('./#/play');
    await page.getByRole('button', { name: 'Начать партию' }).tap();
    await open3D(page);
    await move3D(page, 'c2c4', 'white');
    await expect(page.locator('.movelist-item')).toHaveCount(2);
    // To the left of the pawn the wood is bare; to the right of it lies the largest lump, on such wood too.
    const [bare, lump] = [{ right: -0.28, near: 0.23 }, { right: 0.348, near: 0.193, height: 0.05 }];
    await expectSeen(page, 'c4', 'white', 'wood', bare);
    await expectSeen(page, 'c4', 'white', 'snow', lump);
    await expectSeen(page, 'c2', 'white', 'wood', {}, false);

    // The pawn goes on, and what it leaves is thin snow without a lump.
    await move3D(page, 'c4c5', 'white');
    await expect(page.locator('.movelist-item')).toHaveCount(4);
    await expectSeen(page, 'c4', 'white', 'wood', bare, false);
  });

  test('after some moves the snow is the same as on a 3D board that is opened anew', async ({ page }) => {
    await calm(page);
    await scriptedBot(page, ['g8f6', 'b8c6', 'd7d5', 'd5c4', 'a7a6', 'h7h6']);
    await page.goto('./#/play');
    await page.getByRole('button', { name: 'Начать партию' }).tap();
    const moves = page.locator('.movelist-item');
    for (const [i, move] of ['g1f3', 'c2c4', 'a2a3', 'h2h3'].entries()) {
      await playMove(page, move, 'white');
      await expect(moves).toHaveCount(2 * i + 2);
    }
    await open3D(page);
    // The queen leaves a4 with its lumps, and takes the pawn on c4; it begins to snow on g1 and g8.
    for (const [i, move] of ['d1a4', 'a4c4'].entries()) {
      await move3D(page, move, 'white');
      await expect(moves).toHaveCount(2 * i + 10);
    }
    // Her foot is wider than that of the pawn: its largest lump would come out of it here.
    await expectSeen(page, 'c4', 'white', 'wood', { right: 0.35, near: 0.18, height: 0.02 });
    const picture = async () => {
      await rest(page);
      return (await canvasOf(page).screenshot({ style: '.snow-air, .board3d button { visibility: hidden }' })).toString('base64');
    };
    const byMoves = await picture();
    await button(page).tap();
    await expect(canvasOf(page)).toHaveCount(0);
    await open3D(page);
    expect((await picture()) === byMoves, 'the picture is the same').toBe(true);
  });

  test('without motion the snow lies, and nothing falls', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await startGame(page);
    await open3D(page);
    await expectSeen(page, 'e5', 'black', 'snow');
    await expect(page.locator('.snow-air')).toHaveCount(0);

    // Straight from above a white cap would hide which side a piece belongs to: only its foot lies in snow.
    await fingers(page, [{ from: [0.5, 0.1], to: [0.5, 0.95] }]);
    expect((await rest(page)).pitch).toBeCloseTo(LIMITS.highest, 2);
    for (const [square, height] of [['e', 1.2], ['d', 0.9], ['c', 0.8], ['a', 0.7]] as const) {
      const light = async (rank: number) => (await colourAt(page, square + rank, 'black', { height })).reduce((sum, part) => sum + part);
      expect((await light(1)) - (await light(8)), `White is lighter than Black on file ${square}`).toBeGreaterThan(200);
    }
    await expectSeen(page, 'd7', 'black', 'snow', { right: 0.24, height: 0.05 });
    // It reaches the frame: no wood is seen between them.
    await expectSeen(page, 'd8', 'black', 'wood', { right: 0.58, near: 0.455 }, false);
  });
});

test('the piece of StormTrack in 3D: its mark goes with it, "+1" over a capture, and the number at the end', async ({ page }) => {
  await calm(page);
  const problems = watchForErrors(page);
  const draws = await countDraws(page);
  await scriptedBot(page, ['b8c6', 'c6d4', 'a7a6']);
  await page.goto('./#/pieces');
  await page.getByRole('radio', { name: 'Конь g1' }).tap();
  await page.getByRole('button', { name: 'Считать взятия этой фигуры' }).tap();
  await page.goto('./#/play');
  await page.getByRole('button', { name: 'Начать партию' }).tap();
  await open3D(page);
  // On snow the mark lies as high as the snow.
  const corner = { right: 0.365, near: 0.365, height: process.env.E2E_SEASON === 'winter' ? 0.06 : 0 };
  await expectSeen(page, 'g1', 'white', 'StormTrack', corner);
  await expectSeen(page, 'b1', 'white', 'StormTrack', corner, false);
  const status = page.locator('.learn-screen .status');
  const moves = page.locator('.movelist-item');
  for (const [i, move] of ['g1f3', 'e2e4'].entries()) {
    await move3D(page, move, 'white');
    await expect(moves).toHaveCount(2 * i + 2);
    await expect(status).toHaveText('Ваш ход');
  }
  await expectSeen(page, 'f3', 'white', 'StormTrack', corner);
  await expectSeen(page, 'g1', 'white', 'StormTrack', corner, false);
  await move3D(page, 'f3d4', 'white');
  await expect(page.locator('.storm-plus')).toHaveText('+1');
  await expect(moves).toHaveCount(6);
  await expect(status).toHaveText('Ваш ход');
  await rest(page);
  const badge = page.getByRole('img', { name: /^StormTrack/ });
  await expect(badge).toHaveText('0');
  const before = await draws();
  await page.getByRole('button', { name: 'Сдаться' }).tap();
  await expect(badge).toHaveText('1');
  // The drums turn on to the new number.
  await expect.poll(draws).toBeGreaterThan(before);
  await rest(page);
  expect(problems, 'errors in the browser console').toEqual([]);
});
