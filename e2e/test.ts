import { test as base, type BrowserContext } from '@playwright/test';

export { expect, type Page } from '@playwright/test';

/**
 * Boards look different in winter, so a test says in which season it plays; not the calendar.
 * `none`: the test sets the clock itself.
 */
export type Season = 'summer' | 'winter' | 'none';

/** The day on which the tests of a season take place; the time of day stays the real one. */
const DAYS = { summer: [5, 10], winter: [11, 20] } as const;

/** Moves the calendar of the pages opened from now on to a day of the season; time goes on as usual. */
async function setSeason(context: BrowserContext, season: keyof typeof DAYS): Promise<void> {
  const now = new Date();
  const [month, day] = DAYS[season];
  const then = new Date(now);
  then.setMonth(month, day);
  await context.addInitScript((shift) => {
    const RealDate = Date;
    globalThis.Date = class extends RealDate {
      constructor(...parts: unknown[]) {
        super(...((parts.length > 0 ? parts : [RealDate.now() + shift]) as [number]));
      }
      static override now = () => RealDate.now() + shift;
    } as DateConstructor;
  }, then.getTime() - now.getTime());
}

/**
 * Every test imports `test` from here. `season` is summer unless a file says otherwise with
 * `test.use`; E2E_SEASON=winter plays all tests in the snow.
 *
 * What the app says about a bad start of the engine (src/engine/trouble.ts) goes into the log of
 * the run, also when the test passes: the case is rare, and the second start hides it.
 */
export const test = base.extend<{ season: Season; calendar: void; engineLog: void }>({
  season: [process.env.E2E_SEASON === 'winter' ? 'winter' : 'summer', { option: true }],
  calendar: [
    async ({ context, season }, use) => {
      if (season !== 'none') await setSeason(context, season);
      await use();
    },
    { auto: true },
  ],
  engineLog: [
    async ({ page }, use, info) => {
      page.on('console', (message) => {
        if (message.text().startsWith('[engine]')) console.log(`      ${message.text()} (${info.title})`);
      });
      await use();
    },
    { auto: true },
  ],
});
