# Third-party notices

Chess Trainer is licensed under GPL-3.0-or-later. It includes or depends on the following
third-party work. Versions are the exact versions pinned in `package.json`.

## Shipped in the application

| Component | Version | License | Source |
| --- | --- | --- | --- |
| chessground (board UI) | 10.5.0 | GPL-3.0-or-later | https://github.com/lichess-org/chessground |
| Stockfish.js (lite, single-threaded WASM) | 19.0.1 | GPL-3.0 | https://github.com/nmrugg/stockfish.js |
| chess.js (rules) | 1.4.0 | BSD-2-Clause | https://github.com/jhlywa/chess.js |
| Preact (UI) | 11.2.0 | MIT | https://github.com/preactjs/preact |
| workbox-window (service worker registration) | 7.4.1 | MIT | https://github.com/GoogleChrome/workbox |
| idb (IndexedDB wrapper) | 8.0.4 | ISC | https://github.com/jakearchibald/idb |
| ts-fsrs (spaced repetition scheduler) | 6.0.0 | MIT | https://github.com/open-spaced-repetition/ts-fsrs |
| @open-spaced-repetition/srs-kit (dependency of ts-fsrs) | 1.0.0 | BSD-3-Clause | https://www.npmjs.com/package/@open-spaced-repetition/srs-kit |

ISC, MIT, BSD-2-Clause and BSD-3-Clause are permissive licenses and are compatible with
GPL-3.0-or-later: such code may be included in a GPL work as long as its copyright notice and
license text are kept. Licenses of idb, ts-fsrs and srs-kit were read from their
`package.json` and `LICENSE` files on 2026-11-14:

- idb: ISC License, Copyright (c) 2016, Jake Archibald
- ts-fsrs: MIT License, Copyright (c) 2026 Open Spaced Repetition
- @open-spaced-repetition/srs-kit: BSD 3-Clause License, Copyright (c) 2026, Open Spaced
  Repetition contributors

The full license texts are in each package's `LICENSE` file (in `node_modules` after
`npm ci`, and in the repositories above). They are not copied into the built site yet; a
generated file with the full texts is part of stage M7, before the first APK release
(`docs/PLAN.md`, "APK signing key").

## Content

| Content | Source | License | Notes |
| --- | --- | --- | --- |
| Puzzles in `content/puzzles/lichess.json` | Lichess puzzle database, https://database.lichess.org/#puzzles | CC0 1.0 | 1,896 puzzles chosen by `scripts/build-puzzles.ts`; the archive and the choice are described in `content/puzzles/README.md`. CC0 asks for no attribution; the source is named here and in the app anyway. |
| Opening book in `content/openings/book.json` | https://github.com/lichess-org/chess-openings at `48a8c0e` | CC0 1.0 | 7,982 positions of 3,865 named lines as 32-bit keys, without the names, made by `scripts/build-openings.ts`. Used for the badge "Книга" of the game review. |

## Artwork

| Asset | Author | License | Notes |
| --- | --- | --- | --- |
| Pieces "cburnett", style "Классика" | Colin M.L. Burnett | GPLv2+ | `content/styles/classic/`: the drawings of lila (`public/piece/cburnett` at `5b44d71`) with fewer digits, written by `scripts/build-pieces.ts`. License as listed in lila's `COPYING.md` (https://github.com/lichess-org/lila/blob/master/COPYING.md), read at that commit on 2026-12-23. GPLv2+ is compatible with this project's GPL-3.0-or-later. |
| Pieces "merida", style "Турнирный" | Armando Hernandez Marroquin | GPLv2+ | `content/styles/tournament/`, from `public/piece/merida` in the same way. |
| Pieces "mpchess", style "Минимализм" | Maxime Chupin | GPLv3+ | `content/styles/minimal/`, from `public/piece/mpchess` in the same way. |
| Pieces of the style "Киберпанк" | Chess Trainer, over the outlines of cburnett by Colin M.L. Burnett | GPLv2+ for the outlines, GPL-3.0-or-later as a whole | `content/styles/cyberpunk/`: the outlines as neon tubes, colours and glow are ours. |
| Pieces of the style "Ретро" | Chess Trainer | GPL-3.0-or-later | `content/styles/retro/`: pixels drawn as text in `scripts/build-pieces.ts`. |
| Boards | Chess Trainer; the colours of "Классика" are the brown theme of chessground | GPL-3.0-or-later | `src/ui/board/boards.css`. |
| Mockups in `docs/mockups/` (not shipped) | cburnett and merida (GPLv2+), mpchess by Maxime Chupin (GPLv3+), knight from Staunton-Pieces, Copyright (c) 2014 clarkerubber (MIT) | GPL-3.0-or-later as a whole | Pictures for the plan only. |
| Head of the 3D knight in `content/models/knight.json` | clarkerubber, https://github.com/clarkerubber/Staunton-Pieces at `cef2c79` | MIT, Copyright (c) 2014 clarkerubber | `Source/Staunton/Knight/Knight.STL`, 62,500 triangles, reduced to 7,200 by `scripts/build-knight.ts`. The text of the license is in `content/models/LICENSE-knight.txt` and on the "Лицензии" screen. Checked 2026-12-23. |
| Ships, walls, towers, palms, rocks, chest and other props of the 3D sea map in `src/chess2/world/chess2-props.json` | Kenney, "Pirate Kit" 2.1, https://opengameart.org/content/pirate-kit (uploaded by Kenney), kenney.nl | CC0 1.0 | 21 of its models, scaled, their colours sorted into materials, packed by `scripts/build-props.ts`. SHA-256 of the archive: `667ed2caf92954ddb98f7b7cede831fe99ab75063c26b25e23d32715bee9c943`. Checked 2026-12-24: the `License.txt` inside says CC0. |
| Trees, bush, stones and flowers of the 3D sea map in the same file | Quaternius, "Ultimate Nature Pack" (June 2019), https://opengameart.org/content/low-poly-nature-pack-1 (uploaded by Quaternius), quaternius.com | CC0 1.0 | 9 of its models, the trees with fewer triangles, packed by the same script. SHA-256 of the archive: `92daf8b532f60ac0fb53371144d0f8e9ec2f82a2fa408effdf1a64cb8fbaee09`. Checked 2026-12-24: the `License.txt` inside says CC0. |
| Land, water, clouds and mountains of the 3D sea map | Chess Trainer | GPL-3.0-or-later | Code: `src/chess2/world/`. |
| Kraken, pirate, shield, shell, ice, rings and coins of the 3D sea map | Chess Trainer | GPL-3.0-or-later | Code: `src/chess2/sea3d/models.ts`. Its bridges, sea rocks, ships and chest are the models of Kenney named above. |
| Shields, mortar, wings, horn, bird and ice of the six variations in 3D | Chess Trainer | GPL-3.0-or-later | Code: `src/chess2/world/variations.ts`, over the 3D pieces named here. |
| The other five 3D pieces and the foot of the knight | Chess Trainer | GPL-3.0-or-later | Shapes in code: `src/ui/piece3d/pieces.ts`. |
| App icons | Chess Trainer | GPL-3.0-or-later | Generated by `scripts/make-icons.mjs`. |

## Build and test tooling (not shipped)

| Component | Version | License |
| --- | --- | --- |
| Vite | 8.3.8 | MIT |
| TypeScript | 7.0.2 | Apache-2.0 |
| vite-plugin-pwa | 2.0.0 | MIT |
| workbox-build | 7.4.1 | MIT |
| Vitest | 5.1.0 | MIT |
| @playwright/test (with `playwright` and `playwright-core`) | 1.65.0 | Apache-2.0 |

Playwright downloads a headless Chromium build to the machine that runs the smoke test
(`npx playwright install --only-shell chromium`). The browser is not stored in this
repository and is not part of the application.

## Source code offer

The complete corresponding source code of this application, including the build scripts,
is available at https://github.com/STORM0090/chess-trainer.
