import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { defineConfig } from 'vitest/config';
import { VitePWA } from 'vite-plugin-pwa';
import pkg from './package.json' with { type: 'json' };
import { appTrap, indexOfTraps } from './shared/trap-index.ts';

const TRAPS = join(import.meta.dirname, 'content', 'traps');
const TRAP_INDEX = 'virtual:trap-index';

/** The start of the app gets this index instead of all trap files: see shared/trap-index.ts. */
const trapContent = {
  name: 'trap-content',
  // Before Vite turns the JSON file into a module.
  enforce: 'pre' as const,
  transform: (code: string, id: string) =>
    /\/content\/traps\/[^/]+\.json$/.test(id) ? { code: JSON.stringify(appTrap(JSON.parse(code))), map: null } : undefined,
  resolveId: (id: string) => (id === TRAP_INDEX ? `\0${id}` : undefined),
  load(this: { addWatchFile(file: string): void }, id: string) {
    if (id !== `\0${TRAP_INDEX}`) return undefined;
    const files = readdirSync(TRAPS)
      .filter((name) => name.endsWith('.json'))
      .map((name) => join(TRAPS, name));
    for (const file of files) this.addWatchFile(file);
    return `export default ${JSON.stringify(indexOfTraps(files.map((file) => JSON.parse(readFileSync(file, 'utf8')))))}`;
  },
};

// The base path is passed on the command line by CI:
//   main branch  -> --base=/chess-trainer/
//   stage branch -> --base=/chess-trainer/preview/<branch>/
// Locally it stays "/".
export default defineConfig({
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
  },
  plugins: [
    trapContent,
    VitePWA({
      // "prompt": never reload the page behind the user's back in the middle of an exercise.
      registerType: 'prompt',
      manifest: {
        name: 'Chess Trainer',
        short_name: 'Chess Trainer',
        description: 'Шахматные ловушки и тактика: 5 минут в день',
        lang: 'ru',
        display: 'standalone',
        theme_color: '#1f2937',
        background_color: '#111827',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,webmanifest,txt}'],
        // The engine (1.9 MB) and the hidden mode are cached on first use instead of on install,
        // the launch intro not at all.
        globIgnores: ['engine/**', 'assets/[Cc]hess2*', 'assets/[Ii]ntro*'],
        // The root app's scope also covers /preview/<branch>/. Without this, the first visit
        // to a preview would be answered with the root app's cached index.html.
        navigateFallbackDenylist: [/\/preview\//],
        cleanupOutdatedCaches: true,
        runtimeCaching: [
          {
            urlPattern: /\/engine\/[^/]+\.(?:js|wasm)$/,
            handler: 'CacheFirst',
            options: { cacheName: 'engine-stockfish-19.0.1' },
          },
          {
            urlPattern: /\/assets\/[Cc]hess2[^/]*\.(?:js|css)$/,
            handler: 'CacheFirst',
            // The names change with every version: about thirty files make one, and those of the last two are kept.
            options: { cacheName: 'chess2', expiration: { maxEntries: 70 } },
          },
        ],
      },
    }),
  ],
  build: {
    rolldownOptions: {
      output: {
        // Whatever the parts of the hidden mode or of the launch intro share gets a name of theirs too, so
        // it stays out of the files that are installed for offline use.
        chunkFileNames: ({ name, moduleIds }) => {
          const owner = ['intro', 'chess2'].find((part) => moduleIds.some((id) => new RegExp(`/src/(i18n/)?${part}`).test(id.replaceAll('\\', '/'))));
          return owner && !name.toLowerCase().startsWith(owner) ? `assets/${owner}-[name]-[hash].js` : 'assets/[name]-[hash].js';
        },
      },
    },
  },
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
    // Style sheets are empty for the tests otherwise; tests/styles.test.ts reads them.
    css: true,
  },
});
