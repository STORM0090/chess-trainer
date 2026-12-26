import { expect, test, type Page } from './test.ts';
import { expectNoSidewaysScroll, watchForErrors } from './helpers.ts';

// The test machines draw without a graphics chip: one point per pixel is nine times less work.
test.use({ deviceScaleFactor: 1 });

/** Moves a finger over the canvas, in small steps, and lets it rest before it is lifted. */
async function swipe(page: Page, dx: number, dy: number): Promise<void> {
  const box = await page.locator('canvas').boundingBox();
  if (!box) throw new Error('No canvas on the page');
  const start = { x: box.x + box.width / 2 - dx / 2, y: box.y + box.height / 2 - dy / 2 };
  const cdp = await page.context().newCDPSession(page);
  const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', share: number) =>
    cdp.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: type === 'touchEnd' ? [] : [{ x: start.x + dx * share, y: start.y + dy * share }],
    });
  await touch('touchStart', 0);
  for (let i = 1; i <= 12; i++) await touch('touchMove', i / 12);
  await page.waitForTimeout(150);
  await touch('touchMove', 1);
  await touch('touchEnd', 1);
}

/** The picture when it stands still: two equal ones in a row. */
async function picture(page: Page): Promise<string> {
  let last = '';
  await expect
    .poll(
      async () => {
        const now = (await page.locator('canvas').screenshot()).toString('base64');
        const same = now === last;
        last = now;
        return same;
      },
      { timeout: 20_000 },
    )
    .toBe(true);
  return last;
}

/** How much two pictures differ: 0 is the same, 255 is black against white. */
async function difference(page: Page, one: string, two: string): Promise<number> {
  return page.evaluate(
    async (pictures) => {
      const [a, b] = await Promise.all(
        pictures.map(async (data) => {
          const image = new Image();
          image.src = `data:image/png;base64,${data}`;
          await image.decode();
          const canvas = document.createElement('canvas');
          [canvas.width, canvas.height] = [image.width, image.height];
          const context = canvas.getContext('2d') as CanvasRenderingContext2D;
          context.drawImage(image, 0, 0);
          return context.getImageData(0, 0, image.width, image.height).data;
        }),
      );
      if (!a || !b || a.length !== b.length) return 255;
      let sum = 0;
      for (let i = 0; i < a.length; i++) sum += Math.abs((a[i] ?? 0) - (b[i] ?? 0));
      return sum / a.length;
    },
    [one, two],
  );
}

test('a piece turns under the finger, all the way round', async ({ page }) => {
  // Drawn without a graphics chip in CI.
  test.setTimeout(90_000);
  const problems = watchForErrors(page);
  await page.goto('./#/more');
  await page.getByRole('link', { name: /Фигуры/ }).tap();
  await expect(page.getByRole('heading', { level: 1, name: 'Фигуры' })).toBeVisible();
  const canvas = page.locator('canvas');
  await expect(canvas).toHaveAttribute('data-state', 'ready', { timeout: 20_000 });
  await expect(canvas).toHaveAttribute('aria-label', /Конь, Белые/);
  await expectNoSidewaysScroll(page);

  const width = (await canvas.boundingBox())?.width ?? 0;
  const start = await picture(page);
  await swipe(page, width / 2, 0);
  const behind = await picture(page);
  expect(await difference(page, start, behind), 'half a turn shows the other side').toBeGreaterThan(5);
  await swipe(page, width / 2, 0);
  expect(await difference(page, start, await picture(page)), 'a whole turn ends where it began').toBeLessThan(1);

  // Up and down as well, and the page stays where it is.
  await swipe(page, 0, 160);
  expect(await difference(page, start, await picture(page)), 'seen from above').toBeGreaterThan(5);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);

  expect(problems, 'errors in the browser console').toEqual([]);
});

test('a window that goes to a denser screen gets a finer picture', async ({ browser }) => {
  // Only the first change of a real window is told to the page as it is in life, so this one has no emulated screen.
  const context = await browser.newContext({ viewport: null, deviceScaleFactor: undefined, isMobile: undefined, hasTouch: undefined });
  const page = await context.newPage();
  await page.goto('./#/pieces');
  const canvas = page.locator('canvas');
  await expect(canvas).toHaveAttribute('data-state', 'ready', { timeout: 20_000 });
  const points = () => canvas.evaluate((element) => (element as HTMLCanvasElement).width / element.clientWidth);
  await expect.poll(points).toBeCloseTo(1, 1);
  const cdp = await context.newCDPSession(page);
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 0, height: 0, deviceScaleFactor: 2, mobile: false });
  await expect.poll(points).toBeCloseTo(2, 1);
  await context.close();
});

test('every piece is shown in both colours', async ({ page }) => {
  test.setTimeout(60_000);
  // Without the turn at the start, so the pictures are ready at once.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const problems = watchForErrors(page);
  await page.goto('./#/pieces');
  const canvas = page.locator('canvas');
  await expect(canvas).toHaveAttribute('data-state', 'ready', { timeout: 20_000 });
  const seen = new Set<string>();
  for (const [colour, places] of [['Белые', 'a2 b1 c1 a1 d1 e1'], ['Чёрные', 'a7 b8 c8 a8 d8 e8']] as const) {
    await page.getByRole('radio', { name: colour }).tap();
    for (const [i, piece] of ['Пешка', 'Конь', 'Слон', 'Ладья', 'Ферзь', 'Король'].entries()) {
      await page.getByRole('radio', { name: `${piece} ${places.split(' ')[i]}` }).tap();
      await expect(canvas).toHaveAttribute('aria-label', new RegExp(`${piece}, ${colour}`));
      await page.waitForTimeout(250);
      seen.add(await picture(page));
    }
  }
  expect(seen.size, 'twelve different pictures').toBe(12);
  expect(problems, 'errors in the browser console').toEqual([]);
});

test('a piece in five skins, each of its own kind', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const problems = watchForErrors(page);
  await page.goto('./#/pieces');
  await expect(page.locator('canvas')).toHaveAttribute('data-state', 'ready', { timeout: 20_000 });
  const pictures: string[] = [];
  for (const skin of ['Дерево', 'Мрамор', 'Золото', 'Неон', 'Малахит']) {
    await page.getByRole('radio', { name: skin }).tap();
    await page.waitForTimeout(250);
    const next = await picture(page);
    for (const other of pictures) expect(await difference(page, other, next), skin).toBeGreaterThan(3);
    pictures.push(next);
  }
  // The skin belongs to this piece, and stays.
  await page.getByRole('radio', { name: 'Слон c1' }).tap();
  await expect(page.getByRole('radio', { name: 'Дерево' })).toHaveAttribute('aria-checked', 'true');
  await page.reload();
  await expect(page.getByRole('radio', { name: 'Малахит' })).toHaveAttribute('aria-checked', 'true');
  expect(problems, 'errors in the browser console').toEqual([]);
});

test('the piece that counts stands on its counter, the others do not', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const problems = watchForErrors(page);
  await page.goto('./#/pieces');
  const canvas = page.locator('canvas');
  await expect(canvas).toHaveAttribute('data-state', 'ready', { timeout: 20_000 });
  const plain = await picture(page);
  await page.getByRole('button', { name: 'Считать взятия этой фигуры' }).tap();
  await page.waitForTimeout(400);
  expect(await difference(page, plain, await picture(page))).toBeGreaterThan(5);
  await page.getByRole('radio', { name: /Конь b1/ }).tap();
  await page.waitForTimeout(400);
  expect(await difference(page, plain, await picture(page)), 'the plain piece comes back').toBeLessThan(0.5);
  await expectNoSidewaysScroll(page);
  expect(problems, 'errors in the browser console').toEqual([]);
});

test('a colour chosen while the piece is still loading is not lost', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  let come = () => {};
  const late = new Promise<void>((done) => (come = done));
  await page.route(/\/knight-[^/]*\.js$/, async (route) => {
    await late;
    await route.continue();
  });
  await page.goto('./#/pieces');
  const canvas = page.locator('canvas');
  await expect(canvas).toHaveAttribute('data-state', 'loading');
  await page.getByRole('radio', { name: 'Чёрные' }).tap();
  come();
  await expect(canvas).toHaveAttribute('data-state', 'ready', { timeout: 20_000 });
  const first = await picture(page);
  // Chosen once more, now that the knight is here.
  await page.getByRole('radio', { name: 'Белые' }).tap();
  await page.waitForTimeout(250);
  const white = await picture(page);
  await page.getByRole('radio', { name: 'Чёрные' }).tap();
  await page.waitForTimeout(250);
  expect(await difference(page, white, await picture(page))).toBeGreaterThan(5);
  expect(await difference(page, first, await picture(page)), 'the knight came in black').toBeLessThan(0.5);
});

test('a piece whose file does not come: the message does not blame the phone, the others work', async ({ page }) => {
  await page.route(/\/knight-[^/]*\.js$/, (route) => route.abort());
  await page.goto('./#/pieces');
  await expect(page.getByText(/^Не удалось показать фигуру/)).toBeVisible();
  await page.getByRole('radio', { name: 'Король e1' }).tap();
  await expect(page.locator('canvas')).toHaveAttribute('data-state', 'ready', { timeout: 20_000 });
  await expect(page.getByText(/^Не удалось показать фигуру/)).toHaveCount(0);
});

test('a counter that the graphics chip refuses: a message, and the plain piece goes on turning', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => {
    const { shaderSource } = WebGL2RenderingContext.prototype;
    WebGL2RenderingContext.prototype.shaderSource = function (shader, source) {
      shaderSource.call(this, shader, source.includes('uniform sampler2D digits') ? 'broken' : source);
    };
  });
  await page.goto('./#/pieces');
  const canvas = page.locator('canvas');
  await expect(canvas).toHaveAttribute('data-state', 'ready', { timeout: 20_000 });
  const start = await picture(page);
  await page.getByRole('button', { name: 'Считать взятия этой фигуры' }).tap();
  await expect(page.getByText(/^Не удалось показать фигуру/)).toBeVisible();
  await page.getByRole('button', { name: 'Больше не считать' }).tap();
  await expect(canvas).toHaveAttribute('data-state', 'ready');
  expect(await difference(page, start, await picture(page)), 'the plain piece is back').toBeLessThan(0.5);
  await swipe(page, 150, 0);
  expect(await difference(page, start, await picture(page)), 'and turns').toBeGreaterThan(5);
});

test('a phone without WebGL gets still pictures', async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.goto('./#/pieces');
  await expect(page.getByText(/не показывает объёмные фигуры/)).toBeVisible();
  await expect(page.getByText(/Крутите фигуру/)).toHaveCount(0);
  await expect(page.getByRole('img', { name: 'Конь, Белые' })).toHaveCSS('background-image', /svg/);
  await page.getByRole('radio', { name: 'Король e1' }).tap();
  await page.getByRole('radio', { name: 'Чёрные' }).tap();
  await expect(page.getByRole('img', { name: 'Король, Чёрные' })).toHaveCSS('background-image', /svg/);
  await expectNoSidewaysScroll(page);
});
