import type { Page } from '@playwright/test';
import { seededRandom } from '../shared/bot/policy.ts';
import { CLASSIC } from '../src/chess2/sea/army.ts';
import { playTurn } from '../src/chess2/sea/bot.ts';
import { viewFor } from '../src/chess2/sea/fog.ts';
import { levelOf, type Level } from '../src/chess2/sea/levels/index.ts';
import { nameOf } from '../src/chess2/sea/map.ts';
import { caughtIn } from '../src/chess2/sea/mood.ts';
import { beginningOf, botOf, newLevelRecord, startOf, withOrders, type LevelRecord } from '../src/chess2/sea/record.ts';
import type { State } from '../src/chess2/sea/state.ts';
import { cameraFor } from '../src/chess2/sea3d/camera.ts';
import { heard, listen, testClock, watchForErrors } from './helpers.ts';
import { button, calmly, drawn, saveBattle, tap } from './sea.ts';
import { expect, test } from './test.ts';

// The music of a battle: it plays from the first touch, has a switch of its own, obeys the general one and the hidden page.

const ADDRESS = './#/chess2/campaign';
const level = levelOf(1) as Level;
const camera = cameraFor(level.maps[0]);
/** The notes of the bass and of the marimba, in seconds: no other sound is as long. */
const [BASS, MARIMBA, TEETH] = [0.97, 0.77, 0.66];
/** On a busy computer the clock of the speaker falls behind, and notes are put on it a second ahead. */
const SLOW = 25_000;

declare global {
  interface Window {
    /** Every context the page has made. */
    speakers: AudioContext[];
    /** Hears what reaches the speaker. */
    ear: AnalyserNode | undefined;
  }
}

test.describe.configure({ timeout: 90_000 });
test.use({ deviceScaleFactor: 1 });

test.beforeEach(async ({ page }) => {
  test.skip(!testClock, 'the prototype is not in this build (build with VITE_TEST_CLOCK=1)');
  await calmly(page);
  await listen(page);
  await page.addInitScript(() => {
    window.speakers = [];
    const Real = window.AudioContext;
    window.AudioContext = class extends Real {
      constructor(options?: AudioContextOptions) {
        super(options);
        window.speakers.push(this);
      }
    };
    const connect = AudioNode.prototype.connect as (this: AudioNode, to: AudioNode) => AudioNode;
    AudioNode.prototype.connect = function (this: AudioNode, to: AudioNode) {
      if (to instanceof AudioDestinationNode) {
        window.ear ??= new AnalyserNode(to.context, { fftSize: 32_768 });
        connect.call(this, window.ear);
      }
      return connect.call(this, to);
    } as typeof AudioNode.prototype.connect;
  });
});

const music = (page: Page) => page.locator('.deep-music');
const speaker = (page: Page) => page.evaluate(() => window.speakers.map(({ state }) => state).join());
/** The whole of the last moments: what was started since the last question. */
const count = async (page: Page, long: number) => (await heard(page)).filter((one) => one === long).length;

/** The loudest sample of the last two thirds of a second that has really reached the speaker. */
const loudness = (page: Page) =>
  page.evaluate(() => {
    const samples = new Float32Array(window.ear?.fftSize ?? 0);
    window.ear?.getFloatTimeDomainData(samples);
    return samples.reduce((most, sample) => Math.max(most, Math.abs(sample)), 0);
  });

/** Hides the page or shows it, as far as the page can know. */
const hide = (page: Page, isHidden: boolean) =>
  page.evaluate((hidden) => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => hidden });
    document.dispatchEvent(new Event('visibilitychange'));
  }, isHidden);

/** A battle on the first level that has come to this, on the turn of the player. */
function battleWith(is: (state: State) => boolean): { record: LevelRecord; state: State } {
  for (let seed = 1; seed < 80; seed++) {
    let record = newLevelRecord(level, CLASSIC, false, 1_800_000_000_000, seededRandom(seed));
    let state = startOf(beginningOf(record));
    const random = seededRandom(seed);
    while (!state.end) {
      if (state.side === 0 && is(viewFor(state, 0))) return { record, state };
      const { orders, state: next } = playTurn(state, state.side === 0 ? 3 : botOf(record), random);
      record = withOrders(record, orders);
      state = next;
    }
  }
  throw new Error('No battle comes to this');
}

test('it begins with the battle, sleeps with the page, and its switch is remembered', async ({ page }) => {
  const problems = watchForErrors(page);
  await page.goto(ADDRESS);
  await button(page, 'В бой').tap();
  await drawn(page);
  await expect(music(page)).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(() => count(page, BASS), { message: 'the bass walks', timeout: SLOW }).toBeGreaterThan(0);
  expect(await speaker(page), 'one speaker for sounds and music').toBe('running');
  await expect.poll(() => loudness(page), { message: 'it reaches the speaker', timeout: SLOW }).toBeGreaterThan(0.01);
  expect(await loudness(page), 'and is quiet').toBeLessThan(0.12);

  await hide(page, true);
  await expect.poll(() => speaker(page)).toBe('suspended');
  await heard(page);
  await page.waitForTimeout(1500);
  expect(await heard(page), 'silent in the background').toEqual([]);
  await hide(page, false);
  await expect.poll(async () => (await heard(page)).length, { message: 'and on again without a touch', timeout: SLOW }).toBeGreaterThan(0);

  await music(page).tap();
  await expect(music(page)).toHaveAttribute('aria-pressed', 'false');
  await heard(page);
  await page.waitForTimeout(1500);
  expect(await heard(page), 'switched off').toEqual([]);
  expect(await loudness(page)).toBeLessThan(0.001);
  await page.reload();
  await expect(music(page)).toHaveAttribute('aria-pressed', 'false');
  await music(page).tap();
  await expect.poll(async () => (await heard(page)).length, { message: 'switched on again', timeout: SLOW }).toBeGreaterThan(0);

  await button(page, 'Сдаться').tap();
  await button(page, 'Да, сдаюсь').tap();
  await expect(page.locator('.sea-turn')).toHaveText('Победил бот');
  await page.waitForTimeout(300);
  await heard(page);
  await page.waitForTimeout(1500);
  expect(await heard(page), 'the battle is over, and so is the music').toEqual([]);
  expect(problems, 'errors in the browser console').toEqual([]);
});

test('the general switch of the sounds silences it too', async ({ page }) => {
  await page.goto('./#/settings');
  await page.getByRole('checkbox', { name: 'Звуки ходов' }).uncheck();
  await page.goto(ADDRESS);
  await button(page, 'В бой').tap();
  await drawn(page);
  await expect(music(page)).toBeDisabled();
  await expect(music(page)).toHaveAccessibleName('Музыка молчит: звук выключен в настройках');
  await page.waitForTimeout(1200);
  expect(await heard(page)).toEqual([]);
});

test('a marimba when an enemy is in sight, near silence and chattering teeth in the arms of the kraken', async ({ page }) => {
  const problems = watchForErrors(page);
  const seen = battleWith((view) => !view.beast?.marks.length && view.pieces.some((piece) => piece?.owner === 1));
  const caught = battleWith((view) => caughtIn(view).length > 0);
  await page.goto(ADDRESS);
  await expect(button(page, 'В бой')).toBeVisible();
  await saveBattle(page, seen.record, 'campaign');
  await page.reload();
  await drawn(page);
  await button(page, 'К королю').tap();
  await expect.poll(() => count(page, MARIMBA), { timeout: SLOW }).toBeGreaterThan(0);

  await saveBattle(page, caught.record, 'campaign');
  await page.reload();
  await drawn(page);
  await button(page, 'Понятно').tap();
  await expect.poll(async () => (await heard(page)).length, { message: 'the reed and the heart', timeout: SLOW }).toBeGreaterThan(0);
  await page.waitForTimeout(1500);
  const quiet = await heard(page);
  expect(quiet.filter((one) => one === BASS || one === MARIMBA)).toEqual([]);
  await tap(page, nameOf(caughtIn(viewFor(caught.state, 0))[0]?.at as number), camera);
  await expect.poll(() => count(page, TEETH)).toBe(1);
  expect(problems, 'errors in the browser console').toEqual([]);
});
