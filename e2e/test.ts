import { test as base } from '@playwright/test';

export { expect, type Page } from '@playwright/test';

/**
 * Every test imports `test` from here. What the app says about a bad start of the engine
 * (src/engine/trouble.ts) goes into the log of the run, also when the test passes: the case is
 * rare, and the second start hides it.
 */
export const test = base.extend<{ engineLog: void }>({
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
