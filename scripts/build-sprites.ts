// Draws the pictures of the style "Реалистичный" into content/styles/realistic: twelve pieces
// from the 3D models of the app, and squares of maple and walnut.
//
//   npm run build:sprites
//
// Run it again after a change of the 3D pieces, their shaders or scripts/page/bake.ts. The
// drawing itself is in scripts/page/bake.ts and needs a browser: the one of the browser tests
// (`npx playwright install chromium`), with WebGL in software, so the graphics chip does not matter.

import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'content', 'styles', 'realistic');
/** Quality of the pieces and of the wood, 0 to 1. */
const PIECES = 0.8;
const WOOD = 0.7;

const server = await createServer({ root: ROOT, configFile: false, logLevel: 'error', optimizeDeps: { noDiscovery: true }, server: { port: 0, host: '127.0.0.1' } });
await server.listen();
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  const address = server.httpServer?.address();
  if (typeof address !== 'object' || address === null) throw new Error('The server has no port');
  const page = await browser.newPage();
  const empty = `http://127.0.0.1:${address.port}/empty.html`;
  await page.route(empty, (route) => route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Pictures</title>' }));
  await page.goto(empty);
  // A text, not a function: the type checker of the scripts does not know the files of the page.
  const call = (code: string) => page.evaluate(`import('/scripts/page/bake.ts').then((bake) => bake.${code})`);
  const pictures = {
    ...((await call(`bakePieces(${PIECES})`)) as Record<string, string>),
    wood: (await call(`bakeBoard(${WOOD})`)) as string,
  };
  mkdirSync(OUT, { recursive: true });
  let all = 0;
  for (const [name, data] of Object.entries(pictures)) {
    const bytes = Buffer.from(data, 'base64');
    writeFileSync(join(OUT, `${name}.webp`), bytes);
    all += bytes.length;
  }
  console.log(`${Object.keys(pictures).length} pictures, ${(all / 1024).toFixed(1)} KiB, Chromium ${browser.version()}`);
} finally {
  await browser.close();
  await server.close();
}
