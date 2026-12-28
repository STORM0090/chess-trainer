# Decisions

A running log of decisions and their reasons, so work can continue in a new session.
Newest entries at the bottom of each section. Dates are YYYY-MM-DD.

Do not read this file whole: find the section below and read it, or grep. Decisions of M1b to
M3 (content and verify, learning modes, progression, privacy check) are in
`docs/archive/DECISIONS-M1-M3.md`.

| Section | What it holds |
| --- | --- |
| Product | Target user, session length, what the app is not |
| Milestones | The original milestone order and how it changed |
| Stack | Versions and why each package |
| PWA and deploy | Previews, service worker, update flow, storage of previews |
| Board | chessground setup, touch and drag |
| Local development notes | Windows quirks |
| Quality | CI checks, verify reproducibility, tests |
| Puzzles and the entry test (M4) | Lichess source, themes, levels, the test, hints |
| Daily session, streak, settings (M5) | Day log, streak and freezes, session plan, FSRS for puzzles, `.ics`, format 3 |
| Independent review of M4 and M5 | Findings and fixes |
| The bot (M6) | Policy, calibration, 13 levels, trap practice, ШВУ checklist, format 4 |
| Independent review of M6 | Findings and fixes |
| The Android app (M7) | Capacitor, APK workflows, notifications, share sheet, format 5 |
| Independent review of M7 | Findings and fixes |
| Exercises from the owner's games (M8a) | PGN, mining rules, storage 4, format 6 |
| Reminders after the owner's pass (M7) | Step 13 failed: facts, diagnostics, offer after a met norm |
| Sounds, vibration, drag (M10) | Synthesised sounds, when they play, drag, lazy screens, size check, format 7 |
| Game review (M9) | Rules in code, search, report and walk, sounds, what is kept in memory |
| Start of the engine | The wrapper worker, second start, the log of bad starts |
| New traps, T1 | How a delivery is put into the ladder, titles, what the plan did not say |
| Basic endings (M8c, short) | Solved tables instead of the engine, what is not stored, starts, advice texts |
| New traps, T2 | Lines on demand, what of a trap file goes into the app, places and lines of the eight traps |
| Clocks, take-back, hints, a move ahead (M11) | How time is counted, the bot's time, what moves the level, format 8 |
| Styles and pieces in 3D (M12, visual part of M13) | Sets and boards, scripts that build them, format 9, renderer, counter of StormTrack, what was taken out, what to do at the merge |
| Winter mode (M14) | Season, rules of the snow, how it is drawn, sounds, what it costs, format 10, season of the browser tests |
| The 3D board (M15) | Where it is, what a tap means, the camera, how it is drawn, what it costs, format 11, the merge with M11 |
| StormTrack counts (M13) | What counts and when it is written, the mark, the badge, skins, format 12 |
| Chess 2, the prototype of the duel (stage 1) | Where the code is, how it stays apart from the trainer, what the document left open, what the measurements say |
| Chess 2, the big sea map (stage 2) | What was decided about the map, the fog, the ends, the armies and the kraken; how it stays apart |
| Chess 2, the showcase in 3D | Where the models come from, how the picture is made, what was decided without the owner |
| Chess 2, the sea map with a chess army | Pawns, variations, what a chest and the pirates do without coins, what the matches changed |
| Chess 2, sight and long moves | Sight 3, why a long move is cut short, what the player is told, the king, the land behind the haze, what the bot had to learn |
| Chess 2, the whole sea map in 3D | How 500 cells stay within reach of a finger, how the phone rests, what the bot matches say after the change of the fog, how the haze keeps its secrets |
| Chess 2, the lever and the look (stage 3) | The merge of M13 and T2, the haze that opens in a round front, no flat map, how the king falls, the two doors, what stays out of the trainer |
| Chess 2, the turned board (prototype) | Why nothing of it exists before the mate, how two boards become one, how the pieces fall, what is computed when |
| Chess 2, the campaign and level 1 | How one sheet holds maps of any size, what a level is, how a battle of it is saved, the medal, "Полегче", why the numbers differ from the model |
| Chess 2, music and the look of White | How the pieces are told apart from above, how the music is made and when it plays, what it may know |
| The launch intro, stage 1 | Flashes, times that moved, the letter A, how fine the picture is, what is loaded when |
| The launch intro, the second direction | Why the first was turned down, the way that was chosen, how the pictures are drawn, what the code can do and what not |
| Known open points | Lichess API, `npm audit`, unchecked device behaviour |

## Product

- **Name.** The app is "Chess Trainer"; the GitHub repository is `chess-trainer`.
  The local folder is `Chess Trainer` (the rename was not possible from inside the session
  and the owner chose to keep it). (2026-11-11)
- **Audience.** One user to start with: ~400 rapid on chess.com, wants 5 minutes a day.
  Long combinations that start with a sacrifice or a quiet move are the hardest for them,
  so the ladder orders content by number of player moves, forcing first move, and prerequisites.
- **Repertoire.** White: 1.e4 (Légal). Black: 1...e5 (Blackburne Shilling). Against 1.d4 the
  first trap is the Englund Gambit: it starts with 1...e5 like the rest of the Black repertoire
  and is reachable after any White second move, while the Budapest needs 2.c4, which is rare at
  this level. Condition from the owner: every trap has an honest "not fallen for" branch with an
  engine evaluation, and the UI shows a reliability label. (2026-11-11)
- **New traps stretch over several days.** Day 1 is the story view plus the last one or two
  backward-chain steps. A whole trap does not fit in a 5-minute session.

## Milestones

- M1 is split. **M1a:** scaffold, CI, deploy, PWA shell with offline, board (tap and drag),
  diagnostics; goal is a working link on the phone as early as possible. **M1b:** move-tree
  format, verify, 4 traps, View and Learn modes, one Playwright smoke test.
- M2 also adds the rest of the seed traps (10 in total) so ladder steps 0 and 1 exist.
- The trap list and ladder are proposed in `content/ROADMAP.md` and approved by the owner
  before M1b.
- **Stage order revised (2026-11-13).** M1b delivered content only (32 verified traps), so the
  learning modes moved to M2. The owner approved the new order M2 to M8 together with the
  engagement, reminder, data and APK-key plans; all of it is in `docs/PLAN.md`.

## Stack (versions checked against the npm registry on 2026-11-11)

- **Node 24 LTS**, not 26. chessground and ts-fsrs require Node >= 24 and the plan was agreed on
  24. winget's `OpenJS.NodeJS.LTS` package already points to 26, so 24.22.1 was installed with
  an explicit `--version`. A plain `winget upgrade` may move it to 26.
- **Preact 11** for the UI: many screens and shared state; vanilla would become a home-made
  framework.
- **No `@preact/preset-vite`.** It needs `@babel/core` as a peer. JSX is compiled by Vite's
  built-in transformer using `jsx: react-jsx` + `jsxImportSource: preact` from `tsconfig.json`.
  Cost: no Preact fast-refresh in dev (full reload instead).
- **`@lichess-org/chessground`**, not `chessground`: the unscoped package is deprecated.
- **Stockfish 19.0.1, lite single-threaded build.** It needs neither cross-origin isolation nor
  `SharedArrayBuffer`, which Android WebView and GitHub Pages do not provide. The npm package is
  205 MB, so `scripts/copy-engine.mjs` copies only the two lite-single files into
  `public/engine/` (git-ignored) before `dev` and `build`.
- **The engine is not needed at runtime until M4** (bot). Traps and puzzles follow a prepared
  move tree. M1a ships only a diagnostics page that runs the engine, to test devices early.
- **Hash routing** (`#/diag`): GitHub Pages has no SPA fallback.
- **Node version is pinned.** `.nvmrc` is `24.22.1`, `engines.node` is `24.x`, CI uses
  `node-version-file: .nvmrc`. Node is not upgraded through `winget upgrade`. (2026-11-11)
- **Build scripts are plain `.mjs` in M1a.** From M1b scripts are TypeScript: the owner approved
  `@types/node` as a dev dependency for the verify script (2026-11-11). `tsx` is not needed:
  Node 24 runs `.ts` files directly (type stripping, checked locally with 24.22.1).
- **No linter or formatter yet.** ESLint and Prettier were offered and not requested.
- **Exact versions, lockfile committed, `npm ci` in CI.** `.npmrc` sets `save-exact=true`.

## PWA and deploy

- **Branch previews.** GitHub Pages serves one site and has no branch previews, but stages must
  be checked on the phone before merging. CI publishes to the `gh-pages` branch with plain git:
  `main` goes to the site root, any stage branch goes to `/preview/<branch>/`. A root deploy
  keeps the `preview/` directory.
- **Each preview is a separate PWA** with its own scope and service worker. **Storage
  (corrected on 2026-11-17):** this said "and storage", which was wrong. IndexedDB belongs to
  the origin, not to the path, so until then the root and every preview shared the database
  `chess-trainer`, and a newer preview upgraded it so that older builds (the root among them)
  opened with empty progress. Since then the database name comes from the base path
  (`src/build-info.ts`): the root and the APK keep `chess-trainer`, a preview uses
  `chess-trainer@preview/<branch>`. A unit test checks that the root and the previews never
  share a name.
- **A database newer than the build** (a newer build upgraded it, or a merge was reverted):
  the build opens it at its own version without upgrading, shows the progress read-only with a
  notice and the way to the progress file, and writes nothing, so the newer build finds it as
  it left it. The diagnostics page shows the database name and both versions. An e2e test
  makes a version-99 database and checks the notice, the export and that nothing was written.
- **The test clock ("На день вперёд") exists only in previews**, on the dev server and in
  builds made with `VITE_TEST_CLOCK=1`. The root and the APK have no button and ignore a saved
  shift. The e2e test that needs the clock is skipped in the root build; the stage branch ran
  it on the same tree before the merge. Locally: `VITE_TEST_CLOCK=1 npm run build`, then
  `VITE_TEST_CLOCK=1 npm run test:e2e`.
- **`navigateFallbackDenylist: [/\/preview\//]`.** The root service worker's scope also covers
  `/preview/...`. Without the deny-list, the first visit to a preview would be answered with the
  root app's cached `index.html`.
- **Update flow is "prompt", not auto-update.** A silent reload in the middle of an exercise
  would lose the user's place. The app shows an "update available" banner instead.
- **Engine files are cached at runtime (CacheFirst), not precached.** 1.9 MB that most sessions
  do not need before M4. Consequence: the engine works offline only after it has been loaded
  once online.
- **No third-party deploy action.** The publish step is a few git commands in the workflow.

## Board

- **chessground only draws; chess.js owns the rules.** After every move the board is reset from
  the chess.js FEN, which also takes care of en passant, castling and promotion.
- **The board refreshes its cached screen position before every touch.** chessground caches the
  board rectangle and refreshes it only on scroll and resize. When the update banner appeared
  above the board, taps landed one row off. Found in the M1a browser check; fixed with a
  capture-phase listener in `src/ui/board/Board.tsx`.
- **Promotion uses our own dialog** with four large buttons. While it is open the board shows
  the position before the move and is read-only; "cancel" leaves the pawn where it was.
- **Coordinates are drawn inside the squares.** chessground's default places them in a margin
  around the board, and a full-width phone board has no margin.
- **Board edge is rounded down to a multiple of 8 px** (CSS `round()`), so squares are whole
  pixels and there are no hairline gaps.

## Local development notes

- In Git Bash on Windows, `npm run build -- --base=/chess-trainer/` is rewritten by MSYS path
  conversion into a `C:/Program Files/Git/...` path. Prefix the command with
  `MSYS_NO_PATHCONV=1` or use PowerShell. CI runs on Linux and is not affected.

## Quality

- verify uses a fixed node count (`go nodes N`), one thread, fixed hash, hash cleared between
  positions, pinned engine version, so results are reproducible. The script writes a
  `verification` block (engine version, node count, evaluation per leaf) into the trap file and
  is the only thing that sets `verified`. No date in the block, so re-runs produce no diff.
  CI runs it in check mode and fails on any difference.
- One Playwright smoke test on a mobile viewport (open a trap, complete it). Planned for M1b,
  written in M2 once the Learn screen existed (see "Learning modes" in `docs/archive/DECISIONS-M1-M3.md`).
- Piece set license is checked and recorded in `THIRD_PARTY_NOTICES.md` before shipping.

## Puzzles and the entry test (M4, 2026-11-14)

- **Source.** The Lichess puzzle database, CC0: `lichess_db_puzzle.csv.zst`, 309,751,173
  bytes, 6,193,530 puzzles, HTTP `Last-Modified` of 1 November 2026, downloaded on
  2026-11-14 with the owner's "ok" into the git-ignored `.cache/lichess/`. Its SHA-256 is
  written into `content/puzzles/lichess.json` and `content/puzzles/README.md`.
- **Selection** (`npm run build:puzzles`, `scripts/build-puzzles.ts`). For every theme and
  every 100-point rating bucket from 400 to 1400: the 30 most played puzzles with popularity
  of 80 or more, 200 plays or more, a rating deviation of 90 or less and at most three moves
  of the player. A theme starts at the lower rating of the level that introduces it. The same
  archive always gives the same file. Every kept puzzle is replayed with chess.js (0 were
  rejected); a unit test replays the committed file again. Result: 1,896 puzzles, 290 KB.
  The table "kept / available" per theme and bucket is in `content/puzzles/README.md`: the
  count the roadmap was waiting for. Below 600 the database has almost nothing but mates and
  hanging pieces, which matches the level table.
- **Node unpacks the archive itself** (`zlib.createZstdDecompress`), so no dependency was
  added.
- **The generated file is committed** (proposed by the developer, confirmed by the owner on
  2026-11-14: it stays in the public repository): CI cannot
  download 295 MB on every build, the data is CC0, and only the id, the position, the moves,
  the rating and the themes are kept. The links to the source games are dropped, so no player
  name is reachable from the file. `THIRD_PARTY_NOTICES.md` names the source.
- **How it ships.** The file is a separate chunk (262 KB, 85 KB gzipped) loaded when the
  puzzle screen opens. The service worker caches it on install with the rest of the app, so
  puzzles work offline. The precache grew from 313 KiB to 587 KiB.
- **One move-tree format.** A puzzle compiles into the same `CompiledLine` as a trap line
  (`src/core/puzzle-model.ts`). The line got a `startFen`, a step got a `moveNumber` for
  display, and the drill and the judge take an `Exercise` (side and lines) instead of a
  trap. So the hint ladder, the promotion window, the pause before the opponent's move and
  "another mate is also accepted" are the same code for traps and puzzles.
- **Levels** are the table of `content/ROADMAP.md`, section 4, as data in
  `shared/puzzle-types.ts`: T0 400-700, T1 600-900, T2 800-1100, T3 1000-1250, T4
  1150-1400, shown to the player as levels 1 to 5. The new themes of T3 and T4 are not
  approved yet, so these two levels serve the nine approved themes at a higher rating.
- **Entry test.** Ten puzzles, two per level, easiest first. A test puzzle comes from the
  middle half of its band (the bands overlap at the edges), the two puzzles of a level have
  different themes, and levels 1 to 3 test the themes they introduce. The puzzles are picked
  at random each time. The level is the first one with a missed puzzle; nothing missed gives
  level 5.
- **A puzzle counts only when it is clean** (no wrong move, no hint), the same bar as a chain
  step. Hints stay available in the test: a beginner always reaches the solution, and a used
  hint simply means "not counted". Developer's decision; the checklist asks the owner.
- **The test sets the puzzle level only.** It does not open or move traps: the trap ladder
  stays with the unlock rule the owner approved. "Stages are reviewed after the entry test"
  is a review by the owner, with the result in hand.
- **Without a test** the player is on level 1. The test can be taken again at any time; the
  new result replaces the level.
- **Level up:** when the last 30 puzzles from the band of the level are solved cleanly at 70%
  or better (the roadmap rule). Only puzzles whose rating is inside the band count. There is
  no level down; taking the test again is the way down.
- **Which puzzle comes next in a theme:** a puzzle failed on an earlier day, then a new one
  from the band, then a new one with the nearest rating, then the one solved longest ago.
  A failed puzzle never comes back on the same day.
- **Themes above the level are open.** They serve puzzles from the band of the level that
  introduces them and carry the mark "сложнее вашего уровня".
- **Storage.** IndexedDB version 2 adds the store `puzzles`; the level lives in `settings`
  under its own key. The progress file is format 2; files of format 1 are still read.
- **Third hint and promotion.** The arrow cannot show the piece a pawn becomes, so the text
  names it. This also applies to traps.
- **Not checked:** the Russian theme names and one-line tasks are the developer's wording.
  They were not compared with the Russian translation on Lichess.
- **Not done in M4:** FSRS for puzzles (a failed puzzle returns by the simple rule above),
  puzzles on the first screen and in a daily session (M5), a link from a puzzle to Lichess.
- **Explanations, batch 1.** Approved by the owner on 2026-11-14 with edits (texts 1, 6, 8,
  14, 21); the list is at the end of `docs/explanations/batch-1.md`.
- **Where the texts live.** The batch file is the reviewed text. `npm run explain:apply`
  copies it into the trap files as a field of the line, `explanation: { ru, sources }`, and
  a unit test fails when the two differ. A batch whose commit is reverted leaves the test
  green: the app then shows the general sentence for the kind of line, as before.
- **Where the app shows them:** under the line in View, and after a run in Learn, in the
  chain and in a review, in place of the general sentence, followed by a quiet source mark
  ("Проверено по доске.", "По оценке движка." or both).
- **Evaluation words** (owner's rule of 2026-11-14): from +2.0 the app says "большой
  перевес", not "выиграно"; from -2.0 "у соперника большой перевес". "Выиграно" is left for
  mate and won material, which the app words separately ("Итог: мат.").
- **Guard check in the facts script.** For a piece that is attacked and is the only defender
  of another attacked piece, `explain:facts` lists the moves that keep the defence and who
  attacks each of those squares. Text 21 rests on it.

## Daily session, streak, settings (M5, 2026-11-14, autonomous mode)

Built without the owner; every item here is the developer's decision unless it says "plan".

- **Navigation.** The start screen is "Сегодня". The header has four links: "Сегодня",
  "Ловушки" (now `#/traps`), "Задачи", "Ещё". The free board, the data screen, the settings
  and the diagnostics are under "Ещё": they are not daily things. The bar stays at the top; a
  bottom bar would be more usual on a phone but cannot be judged without the device (safe
  areas, the gesture bar), so it is left as a question for the owner.
- **The daily log** is a record per local calendar date (`YYYY-MM-DD`): how many exercises,
  when the norm was met, the trap started that day, the plan of the session. Every finished
  exercise counts, inside the session or outside it: a puzzle, a chain step, a review.
- **Local dates.** A day is the device's calendar date. All arithmetic is done on the date
  (`addDays`, `daysBetweenKeys`), never by adding 24 hours. A property test walks every day
  of 2026 in nine time zones, including zones that change the clock at midnight and by half
  an hour. It found a real bug in the M3 code: where midnight is skipped (Chile, Egypt), the
  next day began an hour late. Fixed.
- **Streak (plan: soft, no punishments).** Worked out from the log every time, so there is
  no counter that an import or a clock change could leave wrong. The big number is "Дней
  занятий" (days with the norm met, never goes down); the streak is the small one. A gap of
  missed days is covered by freezes, spent by themselves, only when there are enough for the
  whole gap; otherwise the streak starts again without a word and the freezes are kept.
  One freeze per seven active days (counted over all time, not per streak), two at most.
  Today never breaks anything while it lasts.
- **Travel.** A flight east can skip a local date without a missed day. One date without a
  record is not "missed" when the sessions on both sides are less than 24 hours apart, which
  cannot happen without a change of time zone (or the 23-hour day of the spring clock change).
- **Clock set back or forward by hand.** The streak runs up to the date the device shows.
  Records after it count in "Дней занятий" only.
- **The norm** is 1, 3 or 5 exercises a day (plan: one puzzle; default 1). A day that met
  the norm stays met when the norm is raised later.
- **Session (plan: a trap step, three puzzles, due reviews).** About six items: a warm-up
  puzzle from the easy third of the band; what is due (one trap review, up to two failed
  puzzles); up to two chain steps of the trap in progress; then new puzzles of different
  themes from easy to hard, at least two. The plan is made when the session is first opened
  that day and stays the same all day; it survives leaving and a restart. What the day holds
  decides its shape and its title: "ловушка и задачи", "повторение и задачи", "задачи от
  простой к сложной". An item that was done outside the session meanwhile is skipped.
- **Theme names are hidden in the session** and in the entry test (owner's default of
  2026-11-14); the theme screen shows them.
- **A chain step in the session** that was not clean can be repeated at once or left: the
  session goes on either way, the step stays the next step of the trap.
- **One new trap a day (plan).** A trap whose chain has never been run cannot be started on
  a day when another trap was started. "Я это знаю" is not a start. Traps in progress are
  never held back. The chain screen says "Новая ловушка откроется завтра." and the session
  does not offer the trap.
- **FSRS for failed puzzles (owner's request).** A puzzle that was not solved cleanly gets an
  FSRS card (first answer "again" for a wrong move, "hard" for hints only) and is due the
  next day at the earliest. When due, it is graded like a trap review. An extra try before
  its day changes nothing. A puzzle solved cleanly at once is never scheduled: there are
  1,896 of them and more to come. Only the first attempt at a puzzle counts for the level.
  Records of the M4 build are converted when read: failed last time means a card that is due
  the day after that attempt, which is when the old rule brought the puzzle back.
- **Storage.** IndexedDB version 3 adds the store `days`. Progress file format 3 adds the
  daily log, the puzzle cards and the new settings. Files of formats 1 and 2, as the M3 and
  M4 builds wrote them, are kept in `tests/fixtures` and must open; an e2e test builds an
  M4 database by hand and checks the app carries it over.
- **Calendar reminder (plan: an `.ics` file).** One daily event at a local "floating" time,
  five minutes long, with an alarm at its start and a fixed identifier per app address, so a
  second import should replace the first. Folding at 75 bytes never cuts a Cyrillic letter.
  **Not checked on any device**: how Samsung Calendar, Google Calendar and iOS open it.
- **Backup hint (plan: once a month).** One quiet block on the home screen when the last
  saved file is 30 days old (or, if there never was one, after 30 days of practice).
  "Позже" hides it for 30 days. Saving a file records the time.
- **Size budget** is checked in CI by `npm run check:size`: precache 619 KiB of 1,200,
  largest script 88 kB gzipped of 130, start-up scripts 89 kB of 130.
- **E2E.** Seven tests: the three older ones, the daily session over two days with the
  settings and the calendar file, one new trap a day, the M4 data upgrade, and one run with
  the service worker on and the network off.
- **Not done in M5:** an optional bot game in the session (M6), notifications (M7), a
  bottom navigation bar, weekly or monthly summaries.

## Independent review of M4 and M5 (2026-11-15)

A fresh context that had not seen the code reviewed M4 and M5 (logic, data, texts). Fixed
on `m5` (texts of batch 1 on `m4`):

- **Travel rule forgave ordinary missed days.** The limit was 36 hours; 21:00 on Monday and
  08:00 on Wednesday is 35. Now 24 hours.
- **One record after today broke the streak.** The walk ran to the last record and counted
  every empty day up to it as missed. The streak now runs up to today.
- **Freezes were spent on a gap they could not cover**, and then the streak reset anyway.
  Now a gap is covered whole or not at all.
- **Misses in the entry test got FSRS cards**, so puzzles far above the player's level came
  back as reviews. The test no longer schedules anything.
- **The session looked only at the first open trap**, so a trap started out of order from
  the list was never offered. A trap in progress now comes first.
- **An older build open in another tab** held the database upgrade forever: a blank screen.
  The app now starts from memory and says to close the other tab; a page that is outdated by
  a newer build in another tab stops writing and asks for a reload.
- **Imported FSRS cards** were checked by type only. Now the state must be 0 to 3, stability
  positive, counters whole, times real, and only the known fields are kept.
- **The calendar file** promised that a second import replaces the first. It now has a
  sequence number, and the settings screen says to delete the old event first.
- **Session summary** counted items skipped because they were done elsewhere; an empty plan
  showed "session done" with nothing done; the plan was stored while rendering. Fixed.
- **Texts:** batch 1 texts 1 and 6 said both pawn moves "opened the diagonal"; only f3 (f6)
  does. Text 13 named the rook. Batch 2 text 9 called 4...d5 "the best defence" without a
  program check; text 1 now says "фигурами и пешками".
- Checked and found correct by the reviewer: every mate and legal-move count in batches 1
  and 2, the card and due-date invariant, no double counting, every state the app produces
  imports again, the fixtures are read, folding of the calendar file, the database upgrade.

## The bot (M6, 2026-11-15/16, autonomous mode)

- **What the engine offers, read from its own `uci` output** (Stockfish 19 Lite WASM, the
  build the app ships): `Skill Level` 0 to 20, `UCI_Elo` 1320 to 3190, `MultiPV` up to 256,
  `Threads` 1. The owner's target ladder (about 300 to 1200 for people) starts far below
  the lowest `UCI_Elo`, and `Skill Level 0` plays random-looking blunders mixed with
  engine moves. So the weakness is built in the app, not taken from the engine.
- **The policy** (`shared/bot/policy.ts`). On a "tunnel" move the bot looks only at its own
  idea: it takes what can be taken, gives a check, otherwise makes a natural move
  (development, castling, a centre pawn); it does not ask what the opponent threatens, and
  often does not check whether the square it moves to is attacked. This is where a beginner's
  hanging pieces and missed threats come from. Otherwise it compares the engine's best
  moves (MultiPV 8) and picks one with a preference that sharpens with the level. One
  number, `strength` 0 to 1, sets the share of tunnel moves (60% to 2%), how often a tunnel
  move looks at its square (15% to 90%), the sharpness, and the engine nodes per move
  (300 to 12,000, geometric). A mate in one is always played when the bot sees it.
- **Calibration** (`npm run bot:calibrate`, results in `content/bot/calibration.json`). The
  bot plays itself on the bundled engine with fixed nodes and a cleared hash, so a search
  depends only on the position; searches are cached by FEN. Every game has its own seed.
  Run "grid-v1": 9 strengths from 0 to 1, each against its two neighbours on each side,
  60 games per pairing, plus `Skill Level 0` and `UCI_Elo 1320` at 12,000 nodes as
  landmarks: 1,320 games in 11 minutes. Ratings by Bradley-Terry with one virtual draw per
  pairing. The scale runs from 0 (strength 0) to 1,338 (strength 1); the two engine
  limiters land at 559 and 621. Run "levels-v1": the 13 chosen levels, each against its
  neighbours, 40 games per pairing, 480 games: the order holds (0, 86, 240, 326, 431, 536,
  587, 795, 900, 977, 1029, 1192, 1389).
- **Thirteen levels** about 100 points apart on that scale (the stronger of two neighbours
  scores about 64%). **No human rating is shown or claimed:** nothing was measured against
  people. The owner's own results move the level: one up after a win, one down after two
  losses in a row at the same level.
- **On the phone** the engine runs in a Web Worker (the interface never waits for it), one
  search at a time, at most 12,000 nodes and never longer than 1.5 seconds per move; a hot
  or slow phone makes the bot a little weaker instead of slower. The bot never answers
  faster than 0.65 s, the same pause as in the traps. **Not checked on the device:** heat
  and battery (in the QA file).
- **The engine is not precached** (1.9 MB, outside the size budget): the first game needs
  the network once. Offline before that, the screen says so and offers to try again.
- **Trap practice.** From the page of any open trap. The bot opens along the lines of the
  trap file: at every branching point it chooses among the different moves of the lines
  that match the game so far, with equal weights (the owner's rule for opponent moves). The
  lines of the player's mistakes are included, so a mistake is punished as the trap file
  shows. Once the game leaves every line, the bot plays by its level, and the screen says
  from which move.
- **ШВУ checklist** (owner's plan, switched off by default): before each of the player's
  moves, five short questions (what the last move changed and threatens; checks; captures
  and whether the target is defended; threats; whether the moved piece will hang), and the
  board takes a move only after "Проверил".
- **Game review** (optional in the plan, done). After a game with at least three moves of
  the player: every position before a move of the player and after it is searched at
  20,000 nodes; moves that gave up 1.5 pawns or more are mistakes, the three biggest are
  shown in the order of the game with the engine's move as an arrow. Positions where the
  player was already lost by six pawns are skipped. Takes a few seconds on a desktop; not
  measured on the phone.
- **Trap games do not move the level.** In the book the bot plays the trap's mistakes
  whatever its level (a quarter of Legal games go 4...g6 or h6, half of those 5...Bxd1??), so
  a win there says little about its own play. They count for the day. Found by the review.
- **Games are not saved.** Leaving a game ends it without a result. The review pointed out
  that this lets a losing game be dodged; kept on purpose for now (no pressure, a game is an
  extra), and listed for the owner in `docs/PENDING.md`. The level, the last ten
  results and the checklist switch are settings; progress file format 4 carries them.
- **A finished game counts as one exercise of the day** for the norm and the streak.
- **Not done in M6:** a short game as part of the daily session (the session stays about
  five minutes; a game is an extra), takebacks, a clock, saving an unfinished game.

## Independent review of M6 (2026-11-16)

Fixed on `m6`: the move number in "С N-го хода партия ушла от вариантов" was one too high
after a Black move; trap games raised the bot's level; the game review kept the engine busy
after the player left it, so the next game's bot waited behind it; a crashed or timed-out
engine was never replaced; "Случайно" kept the first colour for every next game; a file
from a build with more bot levels would not import (now it opens at the top level). Texts
of batch 3: text 9 gave the wrong reason (see the batch file), texts 14, 16, 17, 20, 21
reworded. Checked and found correct by the reviewer: the bot's move effect (no double move,
no move after the end or after leaving), promotion both ways, the result recorded once,
the policy's legality and mate scores, the review's score signs, the Bradley-Terry fit. Its
note on the calibration: neighbouring levels measured 51 to 208 points apart in the 40-game
run, with about 60 points of noise per pair, so "about 100 apart" is consistent with the
data but only loosely supported; the bottom of the ladder is compressed.

## The Android app (M7, 2026-11-16, autonomous mode)

### What the documentation says (read on 2026-11-16)

Sources: capacitorjs.com (docs for Capacitor 8: Android, local notifications, filesystem,
share, environment setup, target SDK) and developer.android.com (notification permission,
scheduling alarms, Doze and App Standby), plus the plugin's own Android manifest.

- **Capacitor 8** needs Node 22 or later (we have 24), Android 7 (API 24) at least, targets
  API 36 (fixed by the Capacitor version), Android Studio 2025.2.1 for local builds. The
  generated project uses the Android Gradle Plugin 8.13 and Gradle 8.14, so the CI uses JDK 21.
- **Android 13 notification permission** (POST_NOTIFICATIONS): an app targeting 13+ decides
  when to ask; new installs have notifications off until granted; after "Don't allow" the
  app cannot notify. The docs do not promise a second dialog after a refusal.
- **Exact alarms.** On Android 12+ an app needs SCHEDULE_EXACT_ALARM, granted by the user, not
  pre-granted to fresh installs targeting 13+, revocable. USE_EXACT_ALARM is for alarm
  clocks and calendars under Google Play policy: not for us. Inexact alarms
  (setAndAllowWhileIdle) fire "within one hour" of the time on Android 12+.
- **Doze.** Alarms that may fire in Doze (allowWhileIdle) fire at most once per nine minutes
  per app. A daily reminder is far below that.
- **The plugin** (@capacitor/local-notifications 8.3.1) declares POST_NOTIFICATIONS,
  SCHEDULE_EXACT_ALARM, RECEIVE_BOOT_COMPLETED and WAKE_LOCK itself and has a boot receiver
  that restores scheduled notifications (read in its AndroidManifest.xml; the web docs do
  not say so). By default schedule() opens the "Alarms & reminders" screen when exact alarms
  are not allowed; ids must be 32-bit integers.
- **Files.** Directory.Cache needs no permission, and Capacitor's default FileProvider
  shares only files from the cache folder. Share takes file:// URLs.

### Decisions

- **Packages** (approved in advance by the owner): @capacitor/core, android, local-notifications,
  filesystem, share and the CLI (dev), at exact versions 8.6.2 / 8.6.2 / 8.3.1 / 8.1.5 /
  8.0.3 / 8.6.2, all MIT. They bring tslib (0BSD) and @capacitor/synapse (ISC; its license
  file holds the MIT text). npm audit is unchanged (the six known build-time advisories).
- **appId `io.github.storm0090.chesstrainer`**: the GitHub login is already public in the
  repository address. It cannot change after the first release without users reinstalling,
  so it is listed in `docs/PENDING.md`.
- **`android/` is committed** as `cap add android` made it, with three edits: release signing
  from environment variables (nothing about the key in the repository), the version from
  package.json (versionCode = major·1,000,000 + minor·1,000 + patch), and Android's cloud
  backup switched off, because the plan says progress never leaves the device unless the
  owner sends it. (A direct phone-to-phone transfer by Android's own tool is not blocked;
  blocking it needs data extraction rules and would only hurt the owner's move to a new
  phone.)
- **In the APK the service worker is off**: every file is inside the app, and the update flow
  of a PWA makes no sense there.
- **Reminders are local notifications**, scheduled 14 days ahead (the plan) on every start,
  when the app comes back to the screen and after every change that matters (the switch, the
  time, the norm met today, the permission, the exact-alarm setting). The whole plan is
  scheduled again each time and only ids that are no longer wanted are cancelled: the
  plugin's list of pending notifications is its own record, not what Android holds, and
  Android drops alarms after a force stop. Ids are the dates (20261116). Nine varied, quiet texts; two days in a
  row never get the same one. None on a day whose norm is already met.
- **The permission is asked only when the player switches reminders on** (Android 13+), never
  at start. Refused: one line says so and points to the calendar file; nothing else changes.
- **Exact time only if allowed.** The app never sends the player to the "Alarms & reminders"
  screen by itself (the plugin's default); it schedules inexact reminders and offers a button
  that opens that screen, with one line explaining the possible hour of delay (the plan).
- **Files in the APK** go through the share sheet: export and the calendar file are written
  to the cache and offered to Files, Drive or the calendar app. Import uses the same file
  input as the web; Capacitor's WebView opens the system picker for it.
- **License texts** (the owner's request for M7): `scripts/licenses.ts` builds
  `public/licenses.txt` before every build from the license files of everything shipped (the
  runtime packages and what they pull in, the engine, the service worker runtime) plus the
  Apache 2.0 text for AndroidX, and "Ещё", "Лицензии" shows it. Same texts are printed once.
  It is cached for offline use; the precache grew to 777 KiB of the 1,200 budget.
- **Debug APK in CI** on every push of a stage branch from m7 on (the plan: "on request";
  a workflow_dispatch trigger exists too, but GitHub offers it only once the file is on
  main). Signed with the runner's throwaway debug key. Built and checked in CI on 2026-11-16:
  2 minutes, a 5.5 MB artifact. Not installed on any device.
- **Release workflow** only on a tag `v*`, and only when all four secrets exist; otherwise it
  says so and builds nothing. The key is decoded into the runner's temp folder and removed;
  no secret is echoed. The certificate's SHA-256 goes into the release notes (the plan).
  Never run: there is no key yet.
- **Progress file format 5** adds the notification switch.
- **Not done in M7:** iOS; Play Store listing; a custom notification icon (the app icon is
  used); deep links from a notification to a screen.

## Independent review of M7 (2026-11-16)

Fixed on `m7`:

- **Reminders could silently stop.** The app compared its plan with the plugin's list of
  pending notifications and scheduled only what was missing. That list is the plugin's own
  record; after a force stop or Samsung's battery management Android has dropped the alarms
  while the record still says "pending", so nothing was scheduled again for up to two
  weeks. The whole plan is now scheduled on every sync.
- **Granting the permission did not schedule anything** when the switch was already on (an
  imported file, a permission taken away and given back), and **allowing exact alarms did
  not change the reminders already scheduled.** The permission and the exact-alarm setting
  are now part of what triggers a sync, and the settings screen forces one.
- **Times no longer read back from the plugin** (Android returns them as text that does not
  parse for some time zone names).
- Reminders use the device's clock, not the app's test clock.
- **Workflows:** the checkout no longer keeps the write token for the build's third-party
  code; the release stops when the tag is not the version in package.json; line breaks in
  the Base64 secret are tolerated; an unsigned APK fails the fingerprint step.
- **versionCode** could collide once a minor or patch number reached 100.
- **The file picker in the APK** accepted only "application/json"; a file that came through a
  messenger would have been greyed out. No type filter there now.
- **Export in the APK** said "saved" when the file was only handed to another app, and a
  failed write showed nothing.
- **`docs/APK-SIGNING.md`:** the key's certificate would have carried the owner's name, in
  every published APK; the command now sets "CN=Chess Trainer". The password prompt was
  described for an old JDK; the tag commands ran in the wrong folder.
- **Debug builds** are signed with a new key in every run, so one cannot be installed over
  another: now said in the instructions and the checklist.
- **Texts of batch 4:** every line and mate checked out; four texts reworded.

Not covered by this review: `scripts/licenses.ts` and a privacy sweep of the Android
resources.

## Exercises from the owner's games (M8a, 2026-11-16/17, autonomous mode)

- **No network, no chess.com API.** The owner downloads PGN from chess.com by hand and opens
  the file or pastes the text. The API and its terms were never checked (an open point since
  the roadmap), and a file needs neither.
- **Nothing personal is kept.** The names in the PGN are used on the import screen only, to
  ask which side the player had, and are gone when the run starts.
  An exercise is a position, two moves, the move that was played, the
  size of the loss and the time it was added: no names, dates, sites or links. An e2e test
  searches the progress file, IndexedDB and localStorage for the names of its made-up game.
  The tests use invented games only; no real game is in the repository.
- **What becomes an exercise.** The engine (the bundled lite build, 30,000 nodes, two lines)
  looks at every move of the player after the first. A position is taken when the played
  move gave up at least 1.5 pawns, the best move is at least 1.2 pawns better than the
  second best (so there is one answer), the player was not already lost by more than 3
  pawns, and the second-best move did not win by more than 5 anyway. Developer's numbers;
  the checklist asks the owner whether the exercises feel right.
- **An exercise is a puzzle of one move** that starts with the opponent's move from the game,
  so it runs through the same drill, hints and review cards as the Lichess puzzles. It is
  due at once (the move was missed in a real game) and then follows FSRS. Up to two come up
  in the daily session as "Позиция из вашей партии."; "Мои партии" has its own practice.
- **The same position is one exercise**: the id is a hash of the position and the best move,
  so importing a game twice adds nothing.
- **The solution comes from a short search** and can be wrong now and then. The screen says
  so, and every exercise can be removed. A deeper check of each kept position is possible
  later (it costs seconds per exercise). Done on 2026-12-20, see the independent review below.
- **Twenty games per run**, so the phone is not busy for minutes; the run can be repeated.
- **Storage.** IndexedDB version 4 adds the store `own`; progress file format 6 carries the
  exercises, each checked on import by playing it through. The export screen now says that
  the file holds positions from the owner's games.
- **Not done:** fetching games from chess.com, the opening or date of a position, longer
  solutions (several moves), a statistic of which kinds of mistakes repeat.

## Reminders after the owner's pass (M7, 2026-11-27)

The owner's step 13: no notification came, no permission dialog was seen.
- **Facts checked.** The merged manifest of the CI APK (`aapt2 dump permissions`) has
  `POST_NOTIFICATIONS` and `SCHEDULE_EXACT_ALARM`, target SDK 36; the plugin is registered.
  The code asks for the permission only when the switch is turned on (Android shows the
  dialog then), and schedules inexact alarms unless exact ones are allowed.
- **The cause (found on 2026-12-19, after the second APK failed too).** `plugin()` in
  `src/platform/notifications.ts` was an `async` function that returned the plugin itself.
  A Capacitor plugin is a proxy that answers to every name, `then` included, so `await`
  took it for a promise, called `LocalNotifications.then()` and waited for ever: nothing
  was asked, scheduled or reported, in every APK so far. Now the plugin is always returned
  inside an object. **The first explanation, a met norm that day, was wrong.**
- **Why no check saw it:** the unit test replaced the plugin with a plain object, and no
  test ran the native path of the built app. Now the unit test uses the real Capacitor
  proxy, and `e2e/native.spec.ts` runs the built app with only the native side faked; both
  fail on the old code. A native call without an answer in 10 seconds is now an error in the
  diagnostics instead of a silent wait.
- **The nearest time** is worked out from the id (the date) and the setting: the plugin
  returns the time as the text of a Java date ("... CET 2026"), which JavaScript cannot
  read in every time zone.
- **Changes.** Errors of the plugin are kept and shown in "Диагностика", section
  "Напоминания" (switch, permission, exact alarms, queue, nearest, last error); the settings
  panel says when the nearest reminder comes and always reads the state back after the
  switch, so it never shows "on" when nothing happened.
- **A soft offer instead of hoping the switch is found:** in the APK, on a day the norm is
  met while reminders are off, "Сегодня" asks once "Напомнить завтра?". "Напомнить" does
  what the switch does (the Android dialog right away), "Не надо" closes it. The answer is
  remembered in `localStorage` on the device, not in the progress file: losing it only
  shows the offer once more. No dialog before the first met norm, as before.

## Independent review of M8a (2026-12-20)

Sixteen findings, all fixed on `m8a`; the table is in `docs/QA/M8a.md`. Decisions made there:
- **Analysed games are not remembered.** The app could skip them only by storing a trace of
  every game. Instead the run goes through the file 20 games at a time while it is open, the
  newest first, and a position that is known already is not added twice. Dates are read for
  this order and dropped with the names.
- **Who the player is** is chosen in advance only when one name is in more than half of at
  least two games and more often than any other. A wrong guess is silent: the exercises would
  be made of the opponent's mistakes.
- **Two searches.** 30,000 nodes find a candidate; 400,000 nodes (6 seconds at most) must give
  the same best move with the same margins. On 40 bot games: 51 exercises before, 3 of them
  wrong or nearly equal at 1M nodes; 36 now, none. About 0.8 s per candidate on the desktop.
- **A progress file without exercises does not remove them.** Files of format 5 and older do
  not know them, also when M7 saved the file from a database that has them. A file of format 6
  replaces them like everything else, and the screen says how many would go.
- **Removed exercises** are kept as a list of ids (hashes) in the settings store and, as the
  field `ownRemoved`, in the progress file. The field is optional, so format 6 stays:
  M8a was never released. "Удалить все" clears the list: a fresh start.
- **Reviews in a session:** at most two, and one of each kind when both a failed puzzle and
  an own exercise are due.

## Sounds, vibration, drag (M10, 2026-12-23)

- **Sounds are computed, not recorded** (`src/core/sound-synthesis.ts`): damped tones of a wooden
  block and a struck bar, always the same samples. No files, no licences. The owner judges them on
  the phone; if they sound cheap, CC0 recordings replace them.
- **Calmer after the owner's first pass** (2026-12-23). Slower attack (5 to 10 ms instead of 0.5 to 2), lower
  tones, less noise; under 0.2% of the energy lies above 2.5 kHz (it was up to 4%). Moves, captures
  and castling are 9 to 10.5 dB quieter, which is heard as about half; the others 2 to 3 dB above them.
- **Volume** "тихо", "обычно", "громко" (`GAIN` in `src/platform/sound.ts`): 0.45, 1 and 2.7. "Громко" gives
  a move the loudness of the first version, with the new soft tone.
- **The board makes the sound, not the screens.** `Board` compares two positions; a sound comes only
  when `lastMove` is a legal move from the first to the second. So steps back, jumps, a new puzzle and a
  restart are silent, and every board has sounds without its own code.
- **Never late.** A sound that cannot start within 150 ms is dropped. "Диагностика" shows how many were
  played and dropped. In the background the audio is suspended.
- **Vibration only for the player's own moves**, plus a tick on taking a piece and a double one on a
  wrong move. A capture with check sounds as a check and vibrates as a capture.
- **Drag.** Touch only: 1.8 times larger, 0.75 of a square above the finger (`--drag-size`,
  `--drag-lift` in `styles.css`). The lit circle is 1.5 squares wide (owner; it was 2). Done with width and margins: chessground writes `transform` itself.
  A mouse drag and a tap stay as they were. The way back after an illegal drop, the light on the
  target square and the end of a broken-off drag are ours (`src/ui/board/drag.ts`).
- **Screens outside the daily session are loaded when opened** (`src/ui/lazy.tsx`, no new package). They
  are in the precache, so they work offline.
- **`check:size` undercounted the start-up scripts**: the minifier writes `}from"./x.js"` without a
  space, and such imports were missed. v0.9.0 was 117.8 kB, not 109.6; M10 is 110.6 of 130.
- **Progress file format 7**: `soundOn`, `vibrationOn`, both on by default, and `soundVolume`. The first
  previews wrote format 7 without the volume; such a file opens with "обычно". IndexedDB stays at 4.

## Game review (M9, 2026-12-23)

The rules and their measurements are in `docs/PLAN.md`, "M9"; here only what was decided while building.

- **The rules are pure functions** (`src/core/review.ts`); the engine and the book are passed in. Run on the
  stored searches of the owner's 22 games, the code of the app gives the counts of the plan for all
  eleven badges and the same accuracies. Two missed wins of the opponents became blunders after the independent
  review: a trade that went on after the eighth half-move had been taken for a quiet position.
- **Order of the work**: position, badge, position, badge. So the badges appear in the order of the game, and
  the second searches for "!!" and "!" do not wait for the end.
- **The engine works only while the report or the walk is open.** Leaving stops it after the current search,
  coming back goes on where it stopped. It is the same engine and the same queue as the bot's.
- **Time limit of one search: 2.5 s.** On the desktop a search takes about 0.4 s, so it only cuts off a slow or hot
  phone. "Диагностика" shows positions, searches, seconds, speed and the longest search.
- **A score that is only a bound is not taken** (`lowerbound`, `upperbound`): the last finished one counts.
- **Opening book**: 32-bit keys (FNV-1a) of the position without the move counters; the build script stops if two
  positions share a key. Another position could share one with a chance of about 1 in 500,000.
- **The read games stay in memory while a review from the list is open**, with the names, so that "К моим
  партиям" leads back to the list and not to an empty field. Nothing is written anywhere.
- **"Следующая ошибка" starts again after the last one**, but only when the analysis is finished: before that the
  button is grey at the end of what is known.
- **"Найди сам" and "Показать лучший ход" also stand at the opponent's mistakes**; "Следующая ошибка" goes through
  the player's own only, as planned.
- **Two rules changed by the owner after the review** (2026-12-23): a fourth explanation, "После этого хода можно поставить мат в N
  ходов", only when chess.js confirms that the engine's line ends in mate; no "!" when the position is still won
  (from +3.0, or a forced mate) after the second-best move. On the 22 games: 41 of 396 marked moves have the new
  text, 29 of them had "Есть ход лучше." before; 10 "!" instead of 13.
- The short review after a bot game (`findMistakes`, three mistakes at 20,000 nodes) is removed with its tests.

## Start of the engine (branch `m9a`, 2026-12-23)

Asked for by the owner after the second silent start in CI; merged into `main` after `m9`, before the release 0.11.0.

- **Our own worker around the engine** (`src/engine/engine-worker.js`). When the `.wasm` file does not load, the
  error stays in the worker as an unhandled rejection and `worker.onerror` never fires. The wrapper catches
  `unhandledrejection` and `error` and sends the cause to the page, during a search too. The engine's files are not changed.
- **It cannot get stuck in the CacheFirst cache.** The build puts a hash into its name and it lies in
  `assets/`, so it is in the precache. `engine/` keeps its two files and its cache name. Checked: 0.10.0
  updated to this build and then offline, with the engine cached by 0.10.0.
- **The address of the `.wasm` file is the worker's name, not a "#..."**: a worker whose script comes from
  the service worker loses the fragment. The wrapper then loaded itself without end; the offline test found it.
- **Rules of a start** (`src/engine/start.ts`), each used once: an error starts the engine again at once; ten seconds of
  silence start a second engine, the first to answer stays, the other is ended. After 20 more silent seconds, or a
  second error, the start fails as before. An error late from the first engine starts no third one.
- **A download in progress is not silence** (own decision): the engine reports the bytes through a port.
  A second download would only slow down the first on a poor connection.
- **The log of bad starts** (`src/engine/trouble.ts`): counts and the last three causes in "Диагностика", in
  `localStorage` with the database name in its key, because the case is rare. Each cause has the stage the start had
  reached: for silence it is the only trace. Failed searches are counted as well. Nothing about games.
- **In the tests** every spec imports `test` from `e2e/test.ts`; it prints each "[engine]" line, also when the
  test passes. A spec that imports from `@playwright/test` prints nothing.
- **The line about the start stays in its place** (branch `m9b`, 2026-12-23): "Загружаем шахматный движок…" becomes "Движок готов."
  instead of going away. Before, everything below jumped up by 54 pixels, and a tap at that moment chose the wrong name in "Мои
  партии" (in the app since M8a; also in "Игра с ботом"). Found by the CI run 51350317760 of `main`: the tap on one name chose
  its neighbour. A failed start still makes the panel taller: rare, and the button to try again has to be there.
- **The screens of the review listen from their first moment** (`m9b`): `useReview` is a layout effect. With an ordinary effect
  a review that ended just while "Отчёт" opened was never shown as finished ("8 из 9" for good). A fault of M9, found by a
  local run of the browser tests; tested with the effects slowed down.

## New traps, T1 (2026-12-23)

- **A new trap closes nothing.** Trap files have a `batch` (nothing for the first 32, 2 for T1). A trap opens
  after the nearest one above it of the same or an earlier batch (`previousInLadder`), so an old trap
  waits for the same old trap as before. The price: after a mastered trap two may open at once, a new one
  and an old one. `tests/new-traps.test.ts` walks through the whole old ladder. The review screen names both.
- **The trap list goes on with the trap in progress** (`trapInHand`). It used to take the first open trap;
  a new trap above would have pushed aside the one the player is in the middle of.
- **Places.** Stage 1: `italian-ng5`; stage 2: `early-queen-nd4` (a quiet first move); the other six are second
  choices in the opening and stand in stage 5. Each at the end of its stage, after the old ones, although by
  the length of the blow some would stand higher: the order the player knows stays.
- **Titles.** Only Tennison, From and Alekhine are names from the sources. The rest have a description as a title,
  and the note in the file says so.
- **Two lines were changed after `verify` refused them.** 2...f6 3.dxe5 Nc6 4.Qh5+ g6 5.Qh4 is no clear mistake
  (+1.39), so it is out and 3...Bb4+ is in as correct play. 2.Qh5 Bc5 3.Qxe5+ Qe7 4.Qxc5 loses the
  queen: now 3...Ne7 4.Qxc5 and 3...Qe7 4.Qxg7.
- **Both Centre Game traps are "risky"**, not "solid" as the plan said: 2...exd4, the most common reply to 2.d4,
  gives White -0.08, a third of a pawn less than usual. The plan had only looked at the line of the trap.
- **Both Tennison traps are "dubious"** (-1.30 and -1.01 against correct play), as the plan said; the app shows it.
- **"Красивая, но редкая"** is the field `rare` of the trap file, shown under the idea on the page of the trap.
- **The counting script** `scripts/count-traps.ts` takes the mistakes from the trap files. It plays a game only
  while a wanted position can still come (pawns at home, castling rights, number of pieces), which changes
  no count: `early-queen-nd4` gives the 1,396 and 1,146 of the plan.
- **Start-up scripts grew from 113.5 to 120.3 kB** of the 130 kB budget, because all trap files load at the start.
  T2 of the same size would leave about 3 kB. Owner's decision (2026-12-23): the limit is not raised; the lines
  of the traps load on demand before T2 (`docs/PLAN.md`, "16 new traps").

## Basic endings (M8c, short form, 2026-12-26)

The owner asked for a short form: mate with the queen, mate with the rook, a pawn to promotion.

- **Black is not the engine but a solved table** (`src/core/endings.ts`). The plan said "against the engine". Three men are few enough to solve every
  position on the phone when the screen opens (0.1 to 0.35 s on the desktop, up to a second with a processor four times slower), backwards from the goal. So Black always
  defends as well as possible, the hints are exact, a move that lets the win go is noticed at once and with its reason, nothing has to be downloaded, and it works offline at once.
- **How it is checked:** the longest mates (10 and 16 moves) and the numbers of won positions with a pawn (124,960 and 97,604) are the published ones; random
  positions are compared with chess.js move by move.
- **The player is always White** and stands at the bottom. Queen and rook: the black king in the middle, the mate 8 or 14 moves away or more. Pawn: no pawn on the edge (there the advice
  about the king in front does not hold), at least 7 moves to go, and at most two moves that win.
- **The goal with the pawn is a promotion that wins**, not the mate after it: that is the first exercise.
- **The exercise stops when the win is gone**, with "Вернуть ход". It also stops at a position that comes three times and after fifty moves.
- **Nothing is stored and nothing counts** for the day, the streak or the level of the bot, and StormTrack does not count: the format of the progress file stays 12. If the owner
  wants a mark for what was mastered, that is format 13.
- **The advice was checked with the tables**: the king on the sixth rank in front of its pawn wins in all 330 positions, whoever moves, **but only with a pawn from b to g**. The first text did not say so; the
  owner found it (2026-12-26: Ka6, a5 against Kc8 is a draw). The exercises have no pawn on the edge, the text names the exception, a test holds both; with the kings opposite each other below that Black
  to move loses and White to move does not win.
- Sizes: precache 1184 of 1,200 KiB, start-up scripts 104.5 of 130 kB. The limits are not raised.

## New traps, T2 (2026-12-26)

- **The start gets an index, not the traps.** `shared/trap-index.ts` makes it from the trap files, a small plugin in
  `vite.config.ts` puts it into the build as `virtual:trap-index`: id, title, kind, side, stage, order, batch, reliability and the length of
  the chain, which the plan of a session needs. No generated file to keep up to date. Each trap is a file of its own, loaded by
  `useTrap` / `loadTrap` (`src/content/traps.ts`) and kept in memory; the service worker installs all of them.
- **The session waits for all its traps before it starts.** An item that cannot be played is marked as finished for good, so a file that
  is late or does not come must not look like that. When a file does not come, the screen says so and offers to start again.
- **Only what the app reads goes into the app** (`appTrap`): no sources, notes, English texts or engine details. That saved about 45 KiB of
  the precache; without it the eight traps would have left 9 KiB of the 1200. The files in `content/traps/` are unchanged.
- **The page of the very first visit is not served by the service worker** (as before, it is so for every part that loads later):
  whoever goes offline without starting the app again gets the message with the button. From the second start on everything is there.
- **Places.** Stage 1: the two pins of a queen (`scandinavian-qc6`, `center-game-qc3`), one blow each; the other six in stage 5, the two
  beautiful ones last. All after the old ones (T1).
- **Titles.** Only "Greco's Trap" is a name from a source (Wikipedia, Giuoco Piano: 9...Bxc3 after the games of Greco); the move 10.Ba3 is James
  Aitken's, by the same article. The other seven are descriptions, and the note in the file says so.
- **One label differs from the plan:** Greco is "risky", not "solid": after 8...Bxc3 9.d5 White has -0.26.
- **The main line follows what players of 800 to 1200 answer most often** (Vienna 4...Qd6, Scotch 7...c5), except in the Modern Defence, where
  6...Kf6 allows the mate; 6...Ke8 and 6...Kf8 lose the queen and are lines of their own.
- **Review of the texts by a fresh context** (2026-12-26): 75 texts; six with an error, all corrected ("the best is to take the bishop" was not the best; squares missing
  in the mate; "the only defence"). Its claims were checked with chess.js before the change.
- The counts of the plan were repeated with `npm run count:traps`: the same numbers.

## Clocks, take-back, hints, a move ahead (M11)

Approved in `docs/PLAN.md`, "M11"; built 2026-12-23. What the plan did not say:

- **Time is counted from a moment, by the clock of the device** (`src/core/clock.ts`), not in ticks. A page that slept
  shows the right time when it wakes. `performance.now()` is not used: on a phone it can stand still in sleep.
- **The bot is not charged for a phone that sleeps.** A page in the background stands still, and the search with it. The
  bot's move counts from the moment it meant to make it (at most the 1.5 s limit of a search when the search itself was
  caught by the sleep); the rest is the player's. Otherwise locking the phone would beat the bot on time.
- **The first move of each side is free**: the clocks run from the second move of White.
- **How long the bot takes**: usual 5 s or 1.2 s, times 0.6 in the first ten plies, 0.35 for a recapture, 0.3 for the only
  move, 1.3 with four captures or more, times a random factor with the mean 1 (0.4 to 2.2). Never more than a twelfth of
  what is left, so it hurries; never less than 0.65 s or 0.25 s. In bullet it runs out after about 50 to 110 moves.
- **A failed engine stops the clocks**; the bot's time goes back to the start of that turn.
- **The screen stays on in a game with a clock** (the wake lock of the review): at ten minutes a think is longer than
  the usual screen timeout. A lock by hand works as before.
- **Take-back works on the player's turn only, and not after the end**: the result is recorded by then. It can be used
  again and again. The ШВУ checklist asks again.
- **Inside the lines of a trap the hint is the move of the trap**, not of the engine: some traps are not the best move, and
  the engine would lead the player out of what they practise. Lines tagged as mistakes give no hints. Elsewhere: the
  engine at 100,000 nodes.
- **Trap practice has no clocks**, but has take-back and hints. It never moved the level.
- **After a game that does not move the level**, "Ещё партия" keeps the level just played.
- A dropped move ahead makes no sound and shows no message: it is the player's turn, the board says so.
- **Format 8**: `settings.timeControl` (`none`, `ten`, `bullet`). The preview of M12 already writes format 9 **without** this
  field, so from format 9 on a missing `timeControl` is read as `none`; in format 8 it makes the file "damaged".

## Styles and pieces in 3D (M12 and the visual part of M13, branch `m12`, 2026-12-23)

Built in a parallel chat, before M11, on the owner's word. The plan and the mockups are in `docs/PLAN.md`, "M12" and "M13".

- **At the merge after M11.** The file format is 9; 8 belongs to M11, whose fields have to be read for
  every format from 8 on. M11 calls a file without `timeControl` damaged, but the files of format 9 that were saved in
  the previews of this branch have none: there a missing one has to get the default, as `soundVolume ?? 'normal'` does
  for format 7. `tests/fixtures/backup-format-9.json` is such a file; it must stay as it is and open. The colours of premoves are already in `boards.css` for all boards: the
  library's `chessground.brown.css`, which had them, is not used any more.
- **The owner's choice after the pass on the S24 (2026-12-23).** Of the three looks of StormTrack "Механизм" stays;
  "Молния" and "Циклон" are deleted. The style "Реалистичный" is deleted with its pictures and the scripts that drew
  them. The name `realistic` in saved settings and in progress files of format 9 is read as `classic` (`styleOf` in
  `progress.ts`); any other unknown name in a file still makes it "damaged".
- **A style is two attributes on the page**, `data-pieces` and `data-board`. They choose a set of CSS
  properties (`src/ui/board/boards.css`, `sets/*.css`); no component knows which style is on. The classic
  pieces are in the start-up files, the others are loaded when they are chosen, and all are in the
  precache. The first screen waits for them for at most 1.5 s. A set that does not load leaves the
  look as it is.
- **Badges keep their colours in every style** (the plan said: colours of their own). The colour is the
  meaning of a badge, so only its rim and glow go with the board.
- **The marks were measured**, not only looked at: the distance of each mark from the plain square
  (CIEDE2000) on all boards. The square under the finger in "Минимализм" was too weak and was changed. Now all
  are about as visible as on the classic board or more.
- **The flat sets are written by a script** (`npm run build:pieces`) from the files of lila at a fixed commit, with fewer
  digits in their paths; "Ретро" is drawn in the script, "Киберпанк" uses the outlines of cburnett.
- **What the style "Реалистичный" taught**, for any small picture of a 3D piece: at 48 pixels a square the slim
  proportions of a real set cannot be told apart. King, queen and bishop had to be 1.2 to 1.5 times wider at the head.
- **The 3D renderer is ours** (`src/ui/piece3d/`), WebGL 2, no library. Five pieces are turned shapes made in
  code. The head of the knight is the MIT model, cut from 62,500 to 3,600 triangles for one half and mirrored
  (`npm run build:knight`). It draws only while something moves. Without WebGL there is the flat piece of
  the classic set.
- **The counter of StormTrack** (`src/ui/piece3d/storm/`) is a file of its own, loaded when it is wanted. Until M13
  counts, it could be seen on the pieces screen with a switch and the example number 147, in previews and test builds only.
- **Sizes** after the choice, with T1: precache 1,084 of 1,200 KiB (before: 1,123 without T1), start-up scripts
  122.1 of 130 kB. The budget is not raised.
- **Every working folder has its own port for the browser tests**, and a server that is already running is
  never used: two chats may test at the same time.
- **What the independent review changed** (2026-12-23, on `1206aef`). The line about the mixture is always there and
  always two lines high, so the buttons below it do not jump. Vite asks for a style sheet only once, also when it did not
  come: `loadPart` (`src/ui/load-part.ts`) asks for the missing ones again before any lazy part is opened. A board no
  longer waits for the pieces of its style. Black pieces have their light edge in the promotion dialog too. The brass
  rings of the counter had small holes. With less motion the arrow keys turn a piece by steps, and a held key has a top
  speed. A window that goes to a denser screen gets a finer picture (`watch-size.ts`). Two tests proved less than they said.

## Winter mode (M14, branch `m14` from `m12`, 2026-12-23)

The owner's rules are in `docs/PLAN.md`, "M14: winter mode". What they left open:

- **The season goes by the date of the device** (`src/core/winter.ts`), 1 December to 15 January, both included. What is
  stored is the winter that was switched off (the year in which it began), so the next one is on again by itself.
  Out of season the panel "Зимний режим" is not shown.
- **Snow comes back in five steps, one with every half-move** (`src/core/snow.ts`): a fifth of it exactly 5 moves after a square was
  left, all of it after 7; the same for a piece from 8 to 10. On the ground the trace gets weaker with every step.
- **The edges of a square are always white**, also when pieces went over it many times. A piece that never moved stands
  with its foot in the snow.
- **Practice of a trap against the bot has the full rules too**: it is a game against the bot. The walk through a finished game
  is a review and has only falling snow.
- **The crunch** is heard when the square that a piece steps on had any snow in its middle, so also when it takes
  a piece that never moved. In castling either of the two is enough.
- **How it is drawn** (`src/ui/winter/`). chessground owns the elements of the board, so the winter only adds to them: a canvas
  under the squares' marks for the ground, a background on every piece for its snow, a canvas over everything for the flakes.
  The snow of a piece is made on the device from the picture of the chosen set (whatever is nearly level in the
  outline carries snow), so a new set needs no new files. It has a thin dark line, without which it would melt into a white piece.
- **The marks were measured on snow** as on wood (CIEDE2000, all boards, light and dark squares): last move 18 to 30, chosen
  square 20 to 33, targets 23 to 73, check 41 to 50; on wood they are 15 to 30, 20 to 33, 20 to 91, 25 to 55. Light and dark squares under
  snow are 10 to 14 apart (on wood 8 to 30). The weakest is the premove of "Киберпанк" on a light square, 14. Looked at
  with M11 taken in (2026-12-24): the two squares are plain to see in all five styles.
- **The prints** (2026-12-24, `ground.ts`). The outline of a print is a circle bent by the smooth noise that also makes the waves of
  the snow, so every square has a shape of its own, always the same one: a take-back changes nothing. This noise comes again after
  one and a half squares, so every square reads it turned by an angle of its own; without that, squares three apart had nearly the
  same print. Finer noise tears its edge. Around it and on the bare wood lie 22 lumps of three sizes. When the piece has left, the hollow stays with **thin snow in it,
  and the wood only shines through**: how far the colours of such a square are from fresh snow is a quarter of what a print
  under a piece has, before it was the same. The rule of 5 and 7 moves is as it was; during it the hollow gets shallower, slowly at
  first, so that to the eye every step takes away about as much as the one before. For this
  `snowOf` tells two things apart that were both 0 before: `trodden`, a piece stands in its print, and 0, it has just left.
  `tests/ground.test.ts` measures the drawing: edges, bare middle, torn and not round, unlike each other, lumps, calm traces.
- **What it costs**, at the density of the S24 and with the processor slowed down six times. A board that nobody touches takes 9% of
  the main thread instead of 4%. Snow is drawn in stretches of 6 ms (`jobs.ts`), so the longest task at the start of a game is
  262 ms against 246 in summer: that is the computing of the sounds at the first touch, not the snow. The last piece has its snow
  3.1 s after the tap, 0.3 s at full speed. The uneven prints did not change that: they are drawn with 2 points to a pixel of the page
  instead of 1.5, a print takes 18 ms instead of 6, but only the one that a piece has just made is drawn at once, and fresh snow, which is
  smooth, is drawn with half of the points. Late in a long game a move has tasks of 50 to 80 ms, in summer up to 70: the moves of the
  game are read once more. A piece glides as smoothly as in summer. There are 38 flakes at 30 frames a second, and a timer
  asks for each frame, so a fast screen is not kept awake. Nothing moves while the board is out of sight or the page is
  hidden; with "less motion" nothing falls and the lying snow stays.
- **Bells**: 1 to 3 minutes, by chance, of time with a board in sight. The rest of the time goes along from one board to
  the next, so changing screens neither starts it again nor saves anybody from the bells. They are 14 dB below the knock of a move, the
  crunch 4 dB.
- **Format 10** of the progress file; M13, which had 10 in the plan, gets 12. What is written above about `timeControl` and files of
  format 9 holds for the files of format 10 from the previews of this branch too (`tests/fixtures/backup-format-10.json`).
- **The browser tests have a season of their own** (`e2e/test.ts`): summer by default, whatever the calendar says;
  `E2E_SEASON=winter npm run test:e2e` plays all of them in the snow. Run both before a merge. A test that lets the time jump with
  `page.clock` has `season: 'none'` and starts its clock at `dayOf()`: with a season the timers jump and the date does not.
- **Sizes**: precache 1,104 KiB (M12: 1,084), start-up scripts 123.3 of 130 kB (M12: 122.1). The winter itself is loaded only when it snows.
- **What the independent review changed** (2026-12-23, on `98f749b`). The snow on the pieces was drawn in one go: with a processor
  four times slower the page stood still for 1.6 s when a game began, six times slower for 2.3 to 3.4 s, and moves made pieces stop on
  their way. It had been measured at a density of 1, the phone has 3. Now it takes a third of the time, in short stretches, and gives
  the same picture to the last bit. A piece keeps the snow it has until the next picture is ready (it blinked). Snow and flakes come back
  after the graphics chip lost its memory, as Android does to apps that were put aside. No flake falls over the choice of a promotion any
  more (`isolation` on `.board`). A window that is pulled draws its snow once it stands still, and pictures of old sizes are let go.
  Seven browser tests more: silence with all sounds off, the time of the bells, a style that comes late, snow that grows, the window. Each of
  ten faults put in on purpose is found by a test.
- **What the review of the new prints changed** (2026-12-24, a fresh context on `695bbf8` of `m15`; eight findings, none of them serious; those
  of the 3D board stand there). Prints three squares apart were nearly the same: hence the turn of the noise. A trace hardly
  changed for four steps and lost half of itself in the fifth: now every step takes 10 to 30 % of what there was at first. The tests did not see
  a trace that fades unevenly, a hard line between a print and the next square, nor a step of snow that is never drawn. Now they do:
  `tests/ground.test.ts` compares every print with every other one, also by the way from one to the other, and the browser test
  compares the picture that the moves have made with one that is drawn at once. Sixteen of seventeen faults put in on purpose are found; the one
  that is not draws a step of the snow as the step before it.

## The 3D board (M15, branch `m15` from `m14`, 2026-12-23)

The owner's rules are in `docs/PLAN.md`, "M15: the 3D board". What they left open:

- **Where.** Every game against the bot, free or out of a trap. The button "3D" stands in a row of its own under the board, with
  "Вернуть вид" beside it. The choice is remembered like the camera: the next game opens as the last one was seen.
- **Our own renderer, extended** (`src/ui/board3d/`), no library. `camera.ts`, `men.ts` and `pick.ts` are only numbers and have unit
  tests; `scene.ts` draws; `stage.ts` brings touches, time and picture together; `Board3D.tsx` takes the same props as `Board`.
  The pieces are those of M12 with fewer points: 204,400 triangles for all of them, and as many again for the shadows when one moves.
- **What a tap means.** The eye sees a slanted board, and a tall piece hides the square behind it: the king hides the square straight
  ahead of him. So the dots are seen through the pieces, and a tap within a quarter of a square from the middle of a dot is that move, whatever
  stands before it. Only a piece that can be taken itself comes first, and no dot is seen through it. Any other tap goes on through the
  player's own pieces to the first square with which something can be done: a tap on the king in front of a pawn that can move means the pawn.
  It never goes on behind a piece of the other side. A tap that hits a piece with which nothing can be done keeps the choice;
  the chosen piece itself, or an empty square, lets it go. A piece cannot be dragged: one finger turns the board.
- **The camera** goes all the way round, from 24 degrees above the table to straight from above, and up to three times nearer. Without zoom
  the whole board is in the picture from every side. It is stored when the finger is lifted; `null` is the first view, and then "Вернуть вид" is
  not active.
- **One look for all styles**: wood, as on the screen "Фигуры". The styles of M12 are flat pictures; five sets of 3D pieces would be a stage
  of their own.
- **StormTrack**: `src/core/track.ts` follows the piece through the moves of the game, so a take-back brings it back too. Until M13 it
  was the king's knight with the example 147, in previews only.
- **The winter** takes the same numbers as the usual board (`src/core/snow.ts`). On the ground lies a cloth with the heights of
  `winter/ground.ts`, on a piece everything that looks up is white. From straight above nothing else would be seen of it, and White would look
  like Black: so above the foot the snow goes as the camera comes over the board (between 60 and 75 degrees; the first view has 52).
  Flakes, bells and crunch are the same code as on the usual board.
- **The uneven prints of 2026-12-24** come from the same heights, now 64 to a square instead of 48, on a cloth of 30 cells to a square
  instead of 18. The wood shines through thin snow, and a bank of snow throws a small shadow. **The lumps are things of their own**, small balls
  that are not quite round: they lie on the wood and on the snow and throw shadows like the pieces. As bumps of the cloth
  they looked like crumpled paper, however fine it was. Those that would come out of the foot of the piece are left out, so a
  queen has fewer of them than a pawn, and a square is laid out again when a piece with another foot takes there. A picture takes the graphics chip as long as before (GTX 1660, density 2.5: 2.0 ms
  against 1.9), and the board opens as fast in winter.
- **When it does not work** the usual board stays or comes back, with a message: no WebGL 2, a file that does not come, a shader that is refused,
  a graphics chip that lost everything and does not come back within 2.5 s (in the background nobody waits). The game goes on.
  The board waits no longer than 3 s for the counter of StormTrack and the snow; they may come later. Safari does not ask again for a file that
  failed once until the page is loaded anew, so the message says what to do then.
- **It opens without a pause.** A graphics chip needs 0.25 to 0.45 s for each of the big shaders, and whoever asks for the result makes the page
  stand still: 0.65 and 0.57 s even on a fast computer. Now they are made beside the page (`KHR_parallel_shader_compile`) while the usual board
  stays on the screen; after 5 s the page asks all the same.
- **What it costs**, with a real graphics chip (GTX 1660) and the processor slowed down six times: open after 1.7 to 2.0 s,
  in winter after 1.8 to 2.5 s (0.7 s at full speed), the longest task 0.28 s; turning 60 frames a second; in a move the longest gap is 30 to
  40 ms, once about 100 ms, at the first move in the snow. A picture is drawn only when something changes: a board that nobody touches takes less
  than 1 % of the main thread, 3 to 5 % in winter, for the flakes. Density at most 2.5. **How warm a phone gets nobody has measured.**
- **Format 11** of the progress file: `board3d` and `camera` in the settings (`tests/fixtures/backup-format-11.json`). What is written above about
  `timeControl` and the files of formats 9 and 10 holds for format 11 too: files from the previews of this branch have no
  `timeControl`, and a missing one must get the default.
- **With M11** (merged on 2026-12-24) hints, a take-back and a loss on time work as on the usual board: they only change the position, the
  legal moves and the hint. The clock of the player stands between the board and the row with "3D": it is the child of `GameBoard`.
- **A move ahead on the 3D board** (the owner, 2026-12-24; built at the merge with M11). In the game of one minute only, like on the usual board.
  - It is made with the same two taps, and the green dots show where the piece may go: every way that the other side could open, so
    pieces of the player's own have green corners too (to take back there). `src/ui/board3d/ahead.ts` asks `premove()` of chessground, as the
    usual board does: both offer the same squares.
  - The two squares are violet, on wood and on snow (`MARK.ahead` in `shaders.ts`). The piece stays where it is, and nothing ticks.
  - It is played as soon as the player is to move, dropped when it is not legal then, forgotten at the end of the game. A tap anywhere on the
    board takes it back; when that tap is on a piece, the piece is chosen at once. A pawn becomes a queen without asking.
  - It is kept by `stage.ts`, not by the game: whoever changes the board with "3D" while it waits loses it.
- **Found by its test: after a move ahead the bot searched the same position twice**, on both boards, since M11. The board plays the move while the
  screen still shows the position before it, so the first search began too early and its answer was thrown away; the second waited for it, at most 1.5 s of
  the bot's time. Now the bot begins only when the screen has the position of the game.
- **The browser tests** draw without a graphics chip: 0.17 s for a picture, 0.25 in winter, on all cores. So `e2e/board3d.spec.ts` has a
  density of 1, a longer limit, and moves only where the way of a piece is tested. `data-rest` on the canvas says that nothing moves, and how the
  camera stands; from that the tests work out where a square is. Do not run that file beside the others: they starve each other.
- **What the independent review changed** (2026-12-23, on `cb650b0`; thirteen findings). The two that a player would have met: a tap on the
  dot straight ahead of a chosen king or queen let the piece go, as their heads hide it (one step ahead worked with every fourth
  tap, in the middle of the board with none); and in winter nobody could tell White from Black straight from above. Both rules are above. The rest: a chip
  that was lost while the board opened counted as ready; "Вернуть вид" could leave a view from half-way in the settings, and a tap stopped it; a counter or
  a snow that never came kept the board closed; the knight without its counter was turned wrongly and lost the counter when it was taken; a tap on the
  counter itself missed; the flakes did not follow a window of another size; a next game that opens slowly now says so. One stays as it is: the
  number on the counter cannot be read in the first view on a phone, a digit is a millimetre there; two fingers bring it nearer.
  Twelve faults that the reviewer put in on purpose had gone unnoticed. Now each of thirty-four, those twelve among them, is found by a test.
- **What the review of the new prints changed** (2026-12-24, a fresh context on `695bbf8`; eight findings, none of them serious; those of the
  drawing itself stand under "Winter mode"). Lumps came out of the feet of queens, kings and bishops. Some floated over the snow
  or sank in it, most of all along the frame: now they lie on the snow as the cloth has it. The shadow of a bank was black and
  made olive spots on light wood; it has the warm tone of the other shadows. Along the frame a strip of bare wood
  was seen, because the snow runs out there; now it gets thin there and stays white. A browser test compares the picture that some moves
  have made with a 3D board that is opened anew: lumps that stay, a foot that is not followed, a step that is not drawn. Eleven more faults put in on purpose are all found.
- **Sizes**: precache 1,142 KiB (M14: 1,104), the limit of 1,200 is not raised; start-up scripts 123.7 of 130 kB (M14: 123.3). The
  board is a file of 33 kB (14 gzipped), loaded with the first tap on "3D"; the pieces, the counter and the snow were there before.

## StormTrack counts (M13)

Built on 2026-12-26. The plan is in `docs/PLAN.md`, "M13"; this is what it did not say.

- **Where it is**: `src/core/storm.ts` (places, numbers), `src/core/track.ts` (`follow`: where a piece is and what it captured),
  `src/ui/play/useTrack.ts` (the piece in a game), `src/ui/play/StormBadge.tsx` (badge and "+1").
- **The count comes from the moves of the finished game**, not from events on the way. So a take-back cannot leave a wrong number, and nothing
  has to be undone. It is written in the same moment as the result of the game. The game belongs to the piece that was chosen when it began.
- **Nobody counts until the player has chosen a piece.** Then there is no badge and no mark; the screen before a game offers the choice.
  The button "Больше не считать" ends it, the numbers stay.
- **All levels and all time controls count**, bullet and games with a hint too: those rules are for the level of the bot, and StormTrack measures nothing.
- **The name of the piece is its place**: "Конь g1", in a game with Black "Конь g8". The king can be chosen too, it captures as well.
- **The mark** is an amber round sign in a corner of the square: top right on the usual board (the numbers of the ranks are on the left), near right on the 3D board,
  where the piece itself hides the far side. The hints are green rings and arrows, so it cannot be taken for one. It was planned for the
  usual board only; from above the counter under the piece is hardly seen, so the 3D board has it too (`MARK.storm`).
- **The badge** shows the number from before the game, and the new one as soon as the game is over. The drums on the 3D board turn on to the new
  number then, each forward only. The panel after the game says it in words. The badge stays when the piece was taken.
- **A pawn that becomes a queen** gets a new counter of the right size on the 3D board, made at that moment; until then the queen stands without.
- **Skins** are code in the shader of the single piece (`skins.ts`), no pictures: marble, gold, neon, malachite, and the wood of before. Black has its own
  variant of each. The counter stays brass. A skin belongs to its piece. Skins are not on the boards (the owner's decision).
- **The other pieces have no counter on the screen**, only the numbers in the list; so it is always clear which one counts.
- **Totals** hold five numbers (pawns to queens) and the best game, no dates and no list of games.
- **Two tabs**: the change is made to what is stored in the database, in one transaction, not to what the page remembers. A game finished in another tab stays counted.
  A change that could not be written waits in a list for the next write; the page never writes its whole memory over the database. An import asks the database what is there
  just before it replaces everything. (Review by a fresh context, 2026-12-26: before that, any failed write, or an old file loaded in a tab left open, could take back the games of another tab.)
  The import says when the numbers stay and when the file has fewer. Left as it is: 0.12.0 still open in a tab, importing a file there, removes the numbers.
- **Format 12** of the progress file: `storm` with the active piece and a record for each piece with which something was done
  (`tests/fixtures/backup-format-12.json`, from the real build). Numbers that cannot be (a best game of more than 15 captures, or more than the total) make the file
  "damaged", like everywhere else. **A file of format 11 or older knows nothing of StormTrack, so importing it leaves the numbers on the device as they are**, the
  same rule as for the exercises from own games. IndexedDB stays at version 4: a new key `storm` in `settings`.
- **`TRIAL` is gone**: nothing of M13 is shown in previews only, apart from the test clock. (The branch `chess2` has the flag again, for Chess 2 alone.)
- **Sizes**: precache 1,165 of 1,200 KiB, start-up scripts 125.5 of 130 kB. The limits are not raised.

## Chess 2, the prototype of the duel (stage 1)

Branch `chess2`, 2026-12-24. The rules are in `docs/CHESS2.md` (Russian); the owner's ok is for stage 1 only.
The owner decided: a flat board with simple signs, a fixed army, banners from round 30 or 20 by a switch, a journal
that can be copied, a bot that does not repeat its way into a lost count, a save apart from the progress file.

- **How it stays apart.** Everything is in `src/chess2/`, loaded by `lazyScreen`; the bot thinks in a worker of its own.
  The files (47 KiB) are left out of the precache list and kept by the service worker when they are first used, like the
  engine. The service worker looks after a page from the second visit on, so the first visit alone is not enough for
  offline use. `npm run check:size` fails when Chess 2 gets into the start-up scripts, into the precache list or into a
  shared file. The cost for the trainer: one address, 0.7 kB of start-up scripts (124.7 to 125.4 kB, most of it because
  the bundler now cuts two shared files differently) and 1 KiB of precache.
- **Where it is seen.** `#/chess2`, only where `TRIAL` is set: previews, the dev server, test builds. The site root and the
  APK answer "Страница не найдена". No link leads to it.
- **Storage.** A small IndexedDB database of its own, the name of the trainer's one plus `#chess2`, with the game that is
  being played and the journal. The database of the trainer, its version, the progress file and the backup are untouched.
  A game is its list of orders; the position is always worked out again. The chance of the bot comes from the seed of the
  game and the number of orders, so a restart does not change what it would have played.
- **Who begins.** White is always first and the lot decides the colour of the player. "Белые" and "Чёрные" can be chosen.
- **Giving up** is a fifth way to end, "сдача" in the journal: otherwise a hopeless game would have to be played out or
  would be missing from the results. There is no take-back: question 10 of the document is not answered.
- **What the document left open.** A pawn that takes a hedgehog on the last rank dies as a pawn. A held banner is a part of
  the position, so holding it is never a repeat. Repeats are counted after every turn. The joker learns nothing from
  pawns, hedgehogs, kings and jokers. A pawn may become any piece of this game except a king.
- **Bot 3** looks at its own order, every answer and the captures after it. By the table of the document bots 2 and 3 would be
  the same with one order in a turn. An error of bots 2 and 3 is an order chosen without a look at the answer.
- **Repeats.** An order that brings a position for the third time, or lets the opponent do so with the next order, counts as
  a loss when the count is the opponent's; the second time costs a little. In a closed position with nothing but kings to
  move the bot can run out of other orders after round 40; the test allows exactly that and nothing else.
- **Checks of the rules.** The number of possible games is that of chess.js (20, 400, 8902, 197281) without the new pieces,
  and 400 random games agree order by order with the scratch model that was written from the document by itself.
- **Measurements** (section 8 of the document): 39 % of the games ended by the count in the model, 11 % here. The bot of the
  model gives the old numbers on the new rules; the new bot without its planned errors gives 39 % too. So the errors are
  the reason, not the rules.

## Chess 2, the big sea map (stage 2)

Branch `chess2`, 2026-12-24. The owner replaced the lever by this stage and said ok to it alone; the duel stays as it was, next
to it. The rules are in section 11 of `docs/CHESS2.md` (Russian), what follows is what was decided without asking.

- **Where it is.** `src/chess2/sea/`, address `#/chess2/sea`, a link from the setup of the duel and back. Pure rules, a screen
  of its own on a canvas, a bot in a worker of its own, a database of its own (`#chess2-sea`). It shares nothing with the duel
  but small helpers and styles. Loaded when it is opened; the start-up scripts and the precache are as before.
- **The map** is 20×25, not 20×24: with an odd height the lower half can be mirrored and both sides get the same ways. The lot
  turns it left to right. The player is always below and goes first; ties of the count go to the bot.
- **Long moves end after seven cells**, slow pieces march three cells while nobody is in sight, the king stays in his castle.
  Without the first a rook strikes across the whole map out of the fog, without the second soldiers walk for twenty rounds.
- **A castle is taken by standing in it at the end of three own turns**, not by one step: with three orders a turn and fog a
  single step could not be answered.
- **The fog lifts at round 40, the spoils are counted after round 60.** Every battle has a winner.
- **The fog is one function**, `viewFor`. The screen, the bot and the kraken get its result and nothing else; what is hidden is
  not in it. The test changes everything hidden (pieces, kinds, land, coins, mines, who is on board, the kraken) and asks for the
  same view and the same order. The bot takes unknown land to be like its own shore: both halves are alike, the player knows it.
- **Short sight** (the owner's correction, 2026-12-24): two cells, a soldier one, scout, frigate and lamp three. Before that a side saw
  83 % of the enemy in round 4. The owner proposed four for the scout and left the numbers open, with the goal of a third at most in
  round 6: with four it was 46 %, with three it is 23 %, and 31 % when everything seen during the turn is counted.
- **A scout is seen by those it watches**, wherever it stands, as long as it watches somebody (`isWatching`). The bot pays for it:
  150 hundredths of a point more for a scout, and something for a place from where a scout can be struck next. It rarely gets a
  scout at once, as a scout sees who could strike it.
- **What the short sight brought along:** the own docks see one cell around them, or a ship would be hired blindly on top of somebody
  hidden; a miner sees strange mines two cells away instead of three, as far as he sees at all. The kraken keeps its sight of four.
  The version of a saved battle is 5, a battle of the first preview is given up with a notice.
- **An order that opens the king to a hidden piece** is not carried out and costs nothing, the piece is shown. Otherwise the fog
  would decide battles by orders nobody could know to be wrong.
- **Left out of this stage:** ★ upgrades, camps and barracks, soldiers that become something else, taking back an order.
- **Coins and pirates** work alike for both sides. The bot does not see how many coins the player has, nor the player the bot's.
- **Armies** cost 40 points, at most 22 pieces, two of a kind (eight soldiers, three ships); six strong ones only once. The bot
  gets an army by the lot of the battle, for the same 40 points.
- **New pieces** beyond the document: scout, turtle, diver, fire ship, catapult, miner, lamplighter.
- **The kraken** costs the bot no points: in the matches the blows on its head make up for what it drags down. It strikes at the
  end of the bot's next turn, so the player has a whole turn after the card. The setup has "Без козыря" and "Кракен" instead of a
  level number, so the two can be compared. The other six trumps are only described (section 11.8).
- **The weaker bots** give orders without a look at the answer: the boatswain every second one, the ship's boy four of five. The
  first numbers (12 % and 30 %) made no difference, the captain won 53 % against the boatswain; then 81 %, and 69 % since the sight
  is short. Blurring the weighing
  instead was tried and dropped: such bots do not finish, 38 to 42 % of their battles went to the count.
- **The bot goes away from under a shell.** Before that the mortar decided battles; found by comparing the armies of winners and
  losers.
- **Saved battles** are a list of orders with a version. A change of the rules raises it, and a battle of an older version is
  given up with a notice; the journal stays.
- **The map goes past its right edge**, by the width of the small map and the buttons and no farther, so that every cell can be
  pressed (the owner's find, 2026-12-24: seven cells at the usual size could not). The width is measured on the page. Only a finger,
  a touch on the small map or news from such a cell goes there; the first look is as before, and "Дальше" to the end still shows
  the whole map in the middle. The small map and the buttons stayed on the map: beside it they would take height or width from the
  board of a phone.
- **The screen** draws nine pictures a second while nothing moves and stops when it is out of sight, after 45 seconds without a
  touch, and with reduced motion. Whether the phone stays cool is for the owner to say.
- **The sounds** are computed like all the others; the tune of the pirates was made here, nothing is taken from anywhere.

## Chess 2, the showcase in 3D

2026-12-25, branch `chess2`, on the owner's word: a piece of the sea map, 8×8, in 3D, with three looks to choose from. The whole
map stays flat until the owner has chosen. What it shows is in `docs/CHESS2.md`, section 12.

- **No library.** The renderer is our own WebGL 2 code (`src/chess2/world/`), on top of the parts of the trainer's 3D board:
  programs, shadows, the wood of the pieces, the camera, the shapes of the pieces.
- **The models come from the authors' own pages on OpenGameArt.** kenney.nl refuses automated downloads, and that was not worked
  around; the newer pirate pack of Quaternius lies on a Google Drive that was over its quota. So: Pirate Kit 2.1 by Kenney,
  Ultimate Nature Pack (June 2019) by Quaternius, both CC0. `npm run build:props` checks the SHA-256 of both archives.
- **Colours of the sources become materials.** Every point of a model carries the number of its stuff (wood, cloth, stone, leaf),
  the shader paints it. That is why two packs look like one set, why three looks need no second set of models, and why no
  pictures are loaded. A model with other colours needs a rule in `stuffOf` in `scripts/build-props.ts`.
- **The water draws its own bed.** The map of heights is a picture for the shader; the water computes depth, refraction, foam and
  light on the bed in one pass, with nothing see-through behind it. Cheaper on a phone than a second picture of the scene.
- **Fog as clouds.** Every hidden cell is a box in which the shader takes nine steps through a small cube of noise. Its edge stays
  inside the hidden cells, so a visible cell is never covered. Pieces in the fog are not drawn at all.
- **The models are a file of their own** (107.6 kB gzipped): together with the code they were over the budget of 130 kB for one
  script, and the budget was not raised.
- **Moves by touch are chess moves on this land** (nobody but ships goes to sea, mountains stop everybody but the knight). It is a
  toy to look at the animations, not the rules of part 2. Kings can be taken.
- **Reserved words of the shader language** stopped the first picture twice (`long`, `cast`); `tests/chess2-world.test.ts` looks for them.

## Chess 2, the sea map with a chess army

2026-12-25, branch `chess2`, part 2 of the owner's new direction: rules simpler and closer to chess. The rules are in section 11 of
`docs/CHESS2.md` (Russian). It takes the place of what "the big sea map" above says about armies, coins, scouts and new pieces; the
fog, the map, the ends, the camera and the kraken stay. The owner gave the army, the six variations and what goes away; decided
without asking:

- **The line-up is that of chess**, the king in the middle of his castle. King and queen are not changed. Two of a kind are allowed
  (two bastions, say): the matches (section 11.9) show no pair that decides a battle.
- **A pawn at a wall steps aside.** Mountains, water and the edge of the map close the way of half of the pawns for good. Of four rules
  tried in 240 battles each, a step to the side along the barrier was chosen: twice as many pawn steps, a third more promotions, it
  is not mixed up with a blow, and a piece in the way is still a blockade.
- **Pawns become officers in the castle or right at its walls**, the player chooses one of four. On the last row of the map they
  would stand in the water. Pawns do not go on board, or ships would carry them there.
- **The bastion has its shield up only when it has not moved in its turn.** First the shield was always up: two bastions won 66 % of the
  battles against two rooks, since one could walk into the castle and stay. A longer rest, no shield in the enemy castle and a shield
  lost by taking changed nothing (66 to 67 %).
- **The thunderer** shoots at any cell two to six away, not only at those in sight: the place is the player's guess. A shell takes
  whoever stands there, own pieces too, but no king, and gives no check.
- **The siren** cannot be used to pull and take in one turn: with three orders that would be a queen for nothing. **The frost** protects
  what it freezes. **The mockingbird** learns from strangers too, but not from kings, pawns and ships.
- **A chest brings back the dearest lost piece but a queen**, or a pawn when there is nobody. The free frigate after six rounds without
  one stays, since there is no shop any more.
- **Pirates**: the first ship between rounds 12 and 18 by the lot, then every twenty rounds, always two of them.
- **Guards**: the bot keeps at most half of its officers at home. Before that everybody guarded in the end, and a third of the battles
  went to the count.
- **Saved battles** have version 6; a battle of the older rules is given up with a notice. The journal reads the older entries and
  marks them.
- **3D models of the variations** (`src/chess2/world/variations.ts`) are the points of the officer as they are plus one thing of gold,
  iron or ice, made in code, our own work. A test holds them to it. They stand on the showcase, the map itself stays flat until the
  owner has chosen a look. They are loaded with the showcase and nowhere else.

## Chess 2, the whole sea map in 3D

2026-12-25, branch `chess2`. The owner chose the look "Кабинет" and ordered the whole map in it: 20×25 cells, full armies, every
animation, 60 frames on the S24, rest when nothing moves, the flat map behind a switch until the 3D one is accepted. The description
is in `docs/CHESS2.md`, section 13. Decided without asking:

- **One renderer.** `src/chess2/world/picture.ts` draws the showcase and the map; `src/chess2/sea3d/` knows the battle. The rules,
  the bot and the saved battles do not know which board is on the screen.
- **Nothing lies over the map.** The buttons and the small map are a strip under the picture, or beside it when the phone lies on its
  side. The frame counter lets touches through. So the old fault (cells under buttons) cannot come back.
- **What a touch means.** The body of a piece wins over the cell behind it; a marked cell near its middle wins over a body; the very middle of a
  cell wins over the edge of a body. A second touch at the same place gives the cell behind. `tests/chess2-sea3d-camera.test.ts` checks all
  500 cells at five distances, three screen shapes and four angles, `e2e/chess2-sea3d.spec.ts` presses them in a browser.
- **The bot's next order waits** until the animation of the last one is over. Sounds come with the blow, not with the order.
- **What the player may not know is not animated.** The play is made from the view of the player before and after the order. How a way into
  the fog is cut: see "The fog is a haze" below.
- **Rest.** 60 pictures a second while something moves, 30 when not, none after 7.5 seconds without a touch. Water and trees
  stand still then. With "reduce motion" a picture is drawn only when something changes.
- **From afar the pieces have fewer triangles** (`coarse.ts` joins points that lie close together), made on the phone, so nothing more is loaded.
- **Trees shrink** where a piece stands and where a possible move is marked.
- **The switch** is kept in `localStorage` (`chess2-sea-flat`), not in the progress file. When the 3D map is accepted, `SeaBoard.tsx`, the
  drawing part of `scene.ts` and `flat.ts` can go.
- **Size.** Precache 1154.5 of 1200 KiB, start-up scripts 126.0 of 130 kB: nothing had to be moved out. Chess 2 is 443 KiB, loaded when opened.
- **Sight.** Knight, petrel and siren see three cells (the owner's word). All matches were played again: battles are three to four rounds shorter, in round 6
  the player sees 21 % of the bot's pieces instead of 8 %, two bastions fell from 53 to 46 %, the side with the kraken rose from 55 to 58 %.
  Nothing else was changed after that.

### The fog is a haze

2026-12-25, the owner's word after seeing the map: not a white sheet but a half-transparent haze through which the land shows, weaker where one
has been, none where something is seen, a few wisps of cloud on top; the first camera closer. Rules, bot and matches unchanged. Decided without asking:

- **The land under the haze is drawn from the original map**, not from the view: the map is the same in every battle. What can change there is
  not shown: no chest before it has been seen, and a wood that was burnt out of sight still stands.
- **The haze belongs to the land, not to the air.** The shaders of land, water and things mix it in (`misty`), thinner towards the
  summits; only the wisps go through the slower pass of the clouds. The showcase keeps its thick clouds.
- **A way with one end in the fog is cut** (`inSight` in `timeline.ts`). Of a straight way and of a voyage only the cells in sight and the first one in
  the fog are left, and the piece is dissolved at that border; the length of the play depends on those cells only, or it would tell how far
  the piece has gone. A leap has a direction that names its other end, so it is shown as a jump on the cell in sight.
- **Boarding or leaving a ship in the fog** is turned into an ordinary step before the board, the sounds and the news get it (`discreet`).
- **The mark of the enemy's last move** is left out when that cell is in the fog, on the flat map too.
- **The first look** fits the eight files of an army and leaves the frigate out: with it a cell was 33 points wide, now it is 51.
- **What it costs.** The white sheet spared the land below it. Now the whole land is drawn from the first round, so the first round costs as much as
  round 40, when the fog is gone: 60 frames on the desktop card, about twice the time of before for the whole map without a graphics card. The haze adds next to
  nothing, the wisps end at once where there are none. The browser tests in CI draw without a card: two of them asked for an
  answer within five seconds and failed once; they wait for a minute now (`settled` in `e2e/helpers.ts`).
- **Left as it is:** the small map stays grey where nobody has been, because it says what is explored.
- **A correction:** the description said that the blast of an own shell is seen in the fog. By the rules (`shown`) it is not; the text is corrected, the
  rules are not touched.

## Chess 2, sight and long moves

2026-12-26, branch `chess2`. The owner played on the phone: a queen went from l15 to j15, saw the pawn on i16 only there, and was taken. The
owner's rules: queen, rook, bishop, their variations and the king see three cells; a long move ends as soon as the piece notices an enemy
whom nobody of its side saw, for the bot too, and the game says why; leaps are never cut; no marks beyond a mountain that shows through
the haze. The rules are in `docs/CHESS2.md`, 11.4, the numbers in 11.9. Decided without asking:

- **"Nobody saw" means at the moment of the order.** An enemy seen a round ago and lost in the fog stops a piece again. Remembering who was
  seen would need a memory in the rules, and the player could not tell from the map who counts.
- **Every way of more than one cell is cut**, not only that of the officers: the voyage of a frigate and the double step of a pawn too.
- **A strike is cut as well** when somebody else comes into sight before the victim is reached. Tried the other way (strikes go through), 240 battles:
  the queen is lost to an ambush after 8.2 % of her moves instead of 3.4 %, and 21 points in a battle instead of 14.
- **The order is spent.** The one exception is the king: when the shortened way leaves him in check, the order is refused as before, those who were
  met are shown, and the next try is not stopped by them. So a check that can be answered is never called a mate (`hasEscape`).
- **What the player is told.** "Ход оборван на l15: показался враг, которого никто из ваших не видел. Замечены: пешка i16.", and a frame around
  that enemy. That a piece of the bot was stopped is not told (`shown` in `fog.ts`): it would say whom the bot sees. An order of the bot that was refused for
  the sake of its king was told to the player before, with the cell; now it is not.
- **The land behind the haze is taken from the map** in the rules too (`landOf`), for long ways only, for both sides. A wood that was burnt
  out of sight still counts as a wood. Everything else goes over land that has been seen, as before.
- **The rings that floated over mountains are gone**: nothing is marked there any more.
- **The bot had to learn it.** At first its queen was stopped in two of five moves and stood where it had not meant her to stand: 12 % of her moves ended with
  her loss to somebody it could see. Now it weighs a long way into the fog together with the cells where it may end (`chanced` in `bot.ts`),
  and counts on one enemy in 25 cells of fog (`CROWD`). It knows nothing the player does not know.
- **Saved battles have version 7.** A battle that was going on under the old rules is given up with the usual notice, the journal stays.
- **A test of the 3D board** gave the next order before the play of the last one was over, which the game never does. A ship that was still
  fading was taken for a betrayal of the fog. The test waits now.

## Chess 2, the lever and the look (stage 3)

**The lever, the shield and the passage in a circle were removed the same day**, see "Chess 2, the turned board in the game". The haze, the message about 3D, the
colours and the first page stayed.

2026-12-26, branch `chess2`. The owner's word: take `main` in (M13, T2), a more real haze, no flat map and a clear message when 3D does not start,
then the lever: variant A (the fallen king) and the spare door C, the name "Chess 2", open after the first finished game with the bot, kept in "Ещё" once
found. The description is in `docs/CHESS2.md`, sections 6 and 13. Decided without asking:

**The merge.** `TRIAL` is back in `src/build-info.ts`: Chess 2 exists in previews and test builds only. `src/core/storm.ts` imports its types with
their file extension, as the scripts and the browser tests need it; no `tsconfig` was touched.

**The haze** (`src/chess2/world/haze.ts`). Every cell used to fade by itself, so a move looked flat. Now a front runs out from whoever walks, about ten cells a
second; it piles the haze up, tears it into lumps and pushes them away; behind the piece the haze creeps back in two seconds. The shader looks at three heights on
the way to the eye, so the lumps shift against the ground. The front starts at own pieces only and ends at the cells the player sees, so it tells nothing new.

**No flat map.** Its files are gone, the drawing of the small map stays (`small-map.ts`). When WebGL 2 is missing, or the shaders or the models do not come,
the place of the map says so and offers another try; the battle is saved as before.

**The lever.**

- **Both doors open at the same time**, after the first finished game (`hasPlayed`: exercises that are neither puzzles nor trap steps nor reviews). A practice
  game of a trap and a resignation count too. "Found" means the lever was pulled; it is a mark in `localStorage`, not in the progress file.
- **The game that is left through the lever is not recorded**, as when the player goes to another screen.
- **No secret in a practice game of a trap**, where the bot plays by the book, and none after the end of a game.
- **Only a king without a legal move hides the lever** (the owner's word of 2026-12-26, after the first check: a king who was held for over 0.9 seconds could not castle,
  neither by dragging nor by the tap after it). `stuck.ts` asks chess.js at the first touch and again when the position changes under the finger. While the bot is to move
  the answer is what it would be in the player's turn. Decided without asking: in bullet no lever while the bot is to move, because the king may be held there
  for a move ahead, and that may go to a square that is not legal yet.
- **After 0.9 seconds the finger is the lever's.** Both boards are told that their finger was taken away, the way the system does it. That costs no move: the king has none.
  The hold and the swipe are both needed: one finger turns the 3D board.
- **He never falls off the board.** On the side without a square he only leans. Who stands where he falls hops aside, towards the player, and comes back.
- **The lever is a part of the picture.** On the usual board it is an SVG over the squares and a style on chessground's own king; on the 3D board real shapes
  with the light and the shadows of the scene. For that the 3D board of the trainer learned three things: a piece can lean, a square can be open, and somebody
  else can add shapes for a while (`stage.act`).
- **The feel** is a spring (`grip.ts`): it follows the finger up to two fifths of the way, resists, and gives at seven tenths. A tap only shakes it.
- **The ten seconds are counted in pictures**, each for a tenth of a second at the most. Without a graphics card a picture of the snowy 3D board takes over a second,
  and the hatch closed before anybody could have reached the lever; the test in winter found it.
- **What the open square costs the 3D board**, measured on the desktop card at the size of the S24: 1.43 ms a picture in summer (1.47 without it), 1.88 ms in winter (1.81).
- **The passage** uses the view transitions of the browser. Where they are missing, or with "reduce motion", the colours simply change.
- **The first page** is new: the document did not name it, but the lever has to lead somewhere. The duel moved from `#/chess2` to `#/chess2/duel`; its title is "Дуэль" now.
- **What stays out of the trainer.** The start has the check of the mark and of the first game, 0.3 kB. All the rest is in files called `chess2-…`, which are
  neither in the start nor in the offline list; they come when a game begins after the first finished one, or in "Ещё". Without a network nothing is shown.
  A style sheet that several of these files share gets its name from the source file: hence `chess2-lever.css`. `npm run check:size` catches a file that slips through.
- **Size.** Precache 1176.8 of 1200 KiB (1173.0 after the merge), start-up scripts 104.9 of 130 kB. Chess 2 is 470 KiB. Limits unchanged.

## Chess 2, the turned board (prototype)

The owner's word of 2026-12-26: the shield, the wires and the lever look foreign and have no chess joke in them. A prototype on a page of its own first
(`#/chess2/flip`, `src/chess2/flip/`), the game unchanged. Decided without asking:

- **The secret is made after the mate, not before.** No listener, no canvas, no work while the game goes on, so it cannot cost a move. The game of the page is a position
  in which every one of the 27 moves of White is answered by mate; a test plays them all.
- **One picture over the page.** A second canvas shows the same board at the same place, point for point, and takes over from the board of the trainer. So neither
  `stage.ts` nor `scene.ts` had to learn anything. It is not modal until the first screw is touched.
- **The board steps back when the screws come.** At full width the near corners are 10 points from the edge of the screen, where Android takes a swipe for "back".
- **Winding, not angle.** The camera moves while a finger turns a screw, so the change of direction of the finger counts as well as the angle around the screw (`winding.ts`).
- **The sea is drawn by the shaders of the sea map as they are.** They get the camera, the lamp, the eye and the sun as seen from the back of the board.
- **The fall is a small simulation of its own** (`bodies.ts`): fixed steps of 1/240 s, a seed, balls against the table and against each other, sleep. The board drives everybody
  out of its way before it lands. About 1 ms of work in a picture on the desktop; the same start always gives the same fall.
- **Everything heavy is computed in the silence after the mate**: the relief and the ripples of the sea take a quarter of a second, the sounds as much. Before that they fell into the
  turning of the screws. The sea is drawn once in a corner of the picture, or the graphics chip would finish its programs in the middle of the flight.
- **Measured on the desktop** at the size and density of the S24, the processor made two times slower: no picture of the flight took over 5 ms. Not measured on the phone;
  the last line of the scene tells it there.
- **Size.** Precache 1176.4 of 1200 KiB, start-up scripts 105.2 of 130 kB. Chess 2 is 525 KiB. Limits unchanged.

## Chess 2, the turned board in the game

Built on 2026-12-26 on the owner's word of the same day. The owner decided: whoever plays on the flat board sees the same scene, the board leans back into 3D; the whole
scene once, then a card in "Ещё" with a turn of one or two seconds; the lever and the shield go; screws only after a loss to the bot, never over the buttons of the
result and the review, never again after the first find. Decided while building:

- **The lever is gone completely**, and with it what the 3D board and the progress of the trainer had learned for it: `scene.ts`, `shaders.ts` and `daily.ts` are those of `main`.
  The key under which it was remembered is not read any more, so the owner sees the whole scene once.
- **A loss is a loss**: mate, time and resignation. Not the practice of a trap, where the bot plays along a line, and not the endings.
- **The picture lies inside the board until a screw is touched.** It is cut off at the edge of the board, so it cannot cover anything else at any size of the screen. With the first
  touch it gets the whole page in the same task, and everything behind it becomes `inert`.
- **Nothing is loaded before the loss**, not even in advance: a request in the middle of a game would be the only thing that could disturb a move. The price is about two seconds
  between the result and the screws, a silence that the scene wants anyway.
- **Found means turned over.** Whoever closes it at the screws or at the king has not seen the sea yet.
- **It is remembered beside the database**, in `localStorage` (`src/storage/door.ts`), like the lever was. The progress file is untouched.
- **The card has a picture of what the player saw**, taken out of the canvas when the sea is still. No file for it in the app.
- **The card gets everything ready while "Ещё" is open**, on a canvas nobody sees: without that the chip needed longer for its programs than the whole turn takes. Measured on the
  desktop: 1.7 s from the tap to the first page of Chess 2; with the processor made four times slower 2.2 s. A device that draws too slowly for that breaks the turn off
  after 2.6 s: in CI, without a graphics chip, it had gone on for more than twenty.
- **Long work in small steps** (`world/steps.ts`). The relief and the ripples of the sea took up to 0.6 s in one piece with the processor made four times slower, just when the
  buttons of the result appear. Now they rest every 6 ms. What is left there: 0.3 s once for the start of WebGL and 0.3 s for the longest sound.
- **A scene that is closed early waits for the chip before it is freed.** Giving up a context while its programs are being made held up the page for three seconds on Windows.
- **At most four million points in the picture.** An iPad at full density would need hundreds of megabytes. One run at that size ended with a crash of the page while two
  browsers were drawing; the cause is not proven, and it did not happen again.
- **"Для проверки: забыть вход"** at the end of the first page of Chess 2, so that the scene can be seen again. It must go before a release.
- **Size.** Precache 1190.2 of 1200 KiB with `main` taken in, start-up scripts 106.5 of 130 kB, Chess 2 504.7 KiB. The owner allowed 1500 KiB for the precache if it is needed; it was not.

## Chess 2, the campaign and level 1

Built on 2026-12-27 on the owner's word of the same day: all proposals of `docs/CHESS2-LEVELS.md` accepted, stage 1 only. Two reservations of the owner: coins and camps
are looked at again after the owner has played levels 1 and 2, and go if it is too much again; CC0 models may be downloaded, with source and licence in
`THIRD_PARTY_NOTICES.md` (stage 1 needed none). Decided while building:

- **One sheet for all maps.** The numbers of the cells stay those of a sheet of 20×25; a smaller map lies in its lower left corner, and what is outside is `BEYOND`, a ground
  that nobody enters and both sides know. So cell names, saved orders and the tests of the big map stay as they are. Only what is drawn or stored by area (haze, marks, feet) counts the
  cells of its own map, `plotOf`.
- **A level is data** (`src/chess2/sea/levels/`): a drawing like the one in the document, the rounds, the army and the errors of the bot, the reward, the test for the medal. The lot
  only turns the map over from left to right.
- **The same rules for both.** The big map and the level go through the same functions with another `Field` (maps, rounds, lives of the kraken, who gets a new ship). Checked with 320
  battles of the bots on the big map before and after: the detailed reports are the same in everything but the time.
- **The order of the pieces** is the same on both maps of a level (officers, pawns, ship). The model outside the repository numbered them by cells. That changes which of two equal
  orders a bot takes, and with it some shares by up to ten wins; with the numbers of the model 30 of 30 battles are the same, order by order.
- **The medal needs a victory.** The document did not say so. Otherwise one could drive the kraken away and give up.
- **"Полегче" is more than no look at the answer.** With that alone the weakest bot in the place of the player won 55 % instead of 48 %. Now one order in three is any legal order
  (`whims`): 48 % become 72 %, and for the Boatswain 68 % become 84 %.
- **Progress is read from the journal**, there is no second place that could disagree with it: a level is open when the one before it was won, "Полегче" is there while the last two
  battles of the level were lost. The journal of the sea keeps every battle.
- **Two saved battles side by side**, one of the campaign and one on the big map, under two keys of the same store. The database keeps its version, old battles and the journal stay.
- **An order is safe as soon as it is seen.** The database was asked to save and then waited for answers; a page that went away in the same moment took the order with it (9 of 24 times in
  a test that reloads at once, 0 of 24 now that the transaction is told to finish, `tx.commit()`). This was so before the campaign too; a test in CI came upon it.
- **A level that is changed later** gets another `edition`: a battle that was going on is given up with the usual notice, the journal stays.
- **The first picture of a level has the ship in it**, unlike that of the big map: on this map the sea is what is new.
- **File names.** What the pages of Chess 2 share is named by the bundler after one of the files. Two style sheets had got names without "chess2" and were on the way into the files that
  are installed with the trainer; `npm run check:size` found it. The files are called `chess2-battle.ts` and `Chess2Campaign.tsx` for that reason.
- **The cache of Chess 2 on the device holds 70 files instead of 30.** One version has about 30 now, so the first files were thrown out while the last ones came in.
- **Size.** Precache 1190.4 of 1200 KiB, start-up scripts 106.6 of 130 kB, Chess 2 524.7 KiB. Limits unchanged.

## Chess 2, music and the look of White

Built on 2026-12-28 on the owner's word of the same day (stage 2 of `docs/CHESS2-LEVELS.md`), after level 1 had passed on the S24. Decided while building:

- **White was told apart badly for two reasons.** From the height of the camera a turned piece is little more than its round top, and pale wood under the sun is so bright that its
  folds are gone while its stripes stay. So the stripes are quieter, the folds are stained, and every kind has a top of its own: the pawn a plain ball on a dark collar, the bishop a dark
  cleft, the rook a dark well, the queen a crown of gold, the king a larger cross of gold, the knight a dark mane. Only on the sea map and its showcase (`src/chess2/world/dressed.ts`): the
  pieces of the trainer are the same as before, a test looks after that.
- **Black has the same shapes**, with gold on crown and cross; its dark parts are black wood, for there the folds were seen all along. The cross leans away from the player on both kings.
- **A held castle is told in turns:** "уже 1 ход, ещё 2 хода подряд". "2 из 3" was read as a number of pieces.
- **The music is made of notes, not of pieces of eight bars.** The plan counted on 8 to 10 recordings and up to 15 MB. Now each of the 51 different notes is computed once (about 5 MB, a
  quarter of a second in all on the desktop, one at a time between other work) and put on the clock of the speaker a second ahead. A mood changes in the middle of a bar, and the
  order of the four sections is a new one every time.
- **The tunes are our own**, in D minor, 100 beats a minute, written for this game. Nothing is taken from Worms or anywhere else.
- **Loudness is measured as a phone plays it:** without what lies below 250 Hz the loudest moments are about a quarter of those of the sounds. It is one number, `LEVEL` in
  `chess2-music.ts`. It steps back while something is announced.
- **The music may only know what the player sees.** The mood is taken from the view of the player (`src/chess2/sea/mood.ts`), or a marimba would betray who hides in the fog.
- **One speaker for both.** The music uses the audio context of the sounds (`accompany` in `src/platform/sound.ts`), so the rules for the hidden page and for the first touch are in one
  place. The rest of its code is loaded with the battle and is not installed with the trainer.
- **Its switch is kept on the device**, beside the data of the trainer and not in it, like the way in to the hidden mode. The format of the progress file stays 11.
- **No music in the duel and outside of battles.** The duel stays as it was, and a list of levels needs no tune.
- **Teeth chatter when something happens, not all the time:** when the kraken has come up, and when a piece in its arms is touched. A sound that repeats itself while somebody thinks would
  be the first reason to switch all of them off.
- **The arms of the kraken were drawn inside out** (found in the chat of the launch intro, there since the 3D map): all 728 triangles of their skin went round the wrong way, and what is seen
  from behind is not drawn, so the dark far wall was seen with the suckers in front of it. `tests/chess2-faces.test.ts` now looks at every model of Chess 2, for each thing it is made of; a new
  model of `src/chess2/sea3d/models.ts` is looked at by itself. Up to 1 % of a surface may lie the wrong way: tiny triangles in the folds of the birds.

## The launch intro, stage 1

The plan, the times and the rules are in `docs/INTRO.md`. The owner approved plan and storyboard on 2026-12-27 with five
corrections: the lower part of the king in the logo must be read as an A, CHESS TRAINER is as big as CHESS 2 and the window
opens on it, the king of the horde is the same white grump, short version first and the long one once after the find, GRAND
THEFT ROOK stays and goes with one line. The following was decided while building (2026-12-28).

- **Two times moved against the storyboard.** The words I, HATE, CHESS hit the wall at 2.30, 2.47 and 2.66 (2.20, 2.38, 2.56
  before), because the title before them needs 0.6 s to be read. The watch runs from 1.08 to 3.21 (1.40 to 3.53 before): it
  stops, and is seen to have stopped, before the pawns come. It still runs for exactly 2.13 s.
- **The letter A.** Two shapes were drawn (`docs/mockups/intro-logo-a.png`) and given to a text recognition in rows of
  letters that are no word, so the neighbours gave no hint. The pointed opening with a lightning bolt as its crossbar was
  read as an A in 6 of 6 pictures, the one whose crossbar is cut in two by the bolt in none, an ordinary A of the same
  letters in 4 of 6. So the first one is used. On a screen of 384 px the name is 318 px wide.
- **Flashes are counted.** The first version of the rewind made six flashes within a second over a quarter of the picture;
  three are allowed (WCAG 2.3.1). Now it loses its light on the way back. The king on the lathe flickered with every turn
  of his shape; now he gets brighter once. The words come out of the shade and light up when they hit; the letters of the
  title and the white horses go into the shade right before the lens (the horses alone made four flashes on a monitor). Now
  there are at most three whole ones in both shapes and both versions. The count takes a moving edge for a flash too, so it
  is stricter than needed.
- **The app is silent while the intro is open** (`stepAside` in `src/platform/sound.ts`). The first touch wakes the speaker
  of the app, which then computes its 15 sounds between the first pictures of the intro. With the processor slowed down four
  times the slowest half second had 42 pictures a second, now it has 60. Behind the intro the next touch wakes the app as
  before; an e2e test looks after both.
- **The picture follows the sound**, never the other way round: the clock is that of the speaker. If the phone is too slow,
  the scene is drawn with fewer points (down to 40 percent), and no picture waits. Before the start the eight heaviest
  moments are drawn unseen and timed, and four more that have something of their own (the window, the rewind, the lightning,
  the name), so nothing is drawn for the first time before the eyes.
- **The sound is computed in a worker** when the page opens, about two seconds on the PC, instead of being stored: the code
  of all instruments is 22 KiB, a recording would be over 200.
- **No new dependency**, no sample, no font. ffmpeg was already on the owner's PC and was only used to look at the draft.
- **Every caption is whole as long as it is read**, on ten shapes of screen from a phone upright to a phone on its side, with
  the bars of a browser and without them. The captions are placed by the edges of the picture (`edgesAt` in `view.ts`), and a
  test checks each letter: before it, a monitor cut THE ROOOOK! and CHESS 2, and a tablet GENGHIS KHAN.
- **Size.** Precache 1193 of 1200 KiB with the address of the preview and the music of `chess2` taken in, start-up scripts
  107.0 of 130 kB. The intro has three files of its own (112 KiB); with the models it shares with Chess 2 and the 3D board,
  189 KiB gzipped are loaded, and only when it is opened. There are 7 KiB left for stage 3, enough for a trigger and two
  buttons. `check:size` fails when a part of the intro gets into another file or into the offline cache.
- **Two endgame tests may take 30 s** (`tests/endings.test.ts`), like the other heavy ones. Alone they need 1.4 and 1.8 s, but
  when all 63 files run at once on the owner's PC up to 5.2 s, and the usual limit is 5.
- **Found on the way, not changed:** in `src/chess2/sea3d/models.ts` 728 of the 5948 faces of `krakenArm()`, its skin, are
  wound against their normals; no other model of the sea map is built like that. The intro turned them round for itself. The
  3D sea map hides back sides too (`src/chess2/world/picture.ts`), so it shows the inside of the arms: white and dark half
  pipes instead of the red of the head, seen in the pictures of the e2e test of the kraken. Put right in
  the model on 2026-12-28 (branch `chess2`), and the turn of the intro went away with the merge.

## The launch intro, the second direction

On 2026-12-28 the owner turned down stage 1: weak, the idea is not carried out the way the model does it. New order: structure,
rhythm and smoothness as in the model, literally; first only a preparation. What is wanted, the measured times and the storyboard
are in `docs/INTRO.md`; this section holds what was decided while preparing (2026-12-28).

- **What was wrong with stage 1.** Scenes built from few plain shapes, drawn live, one cut hidden after another, a title over
  every scene. The model is one picture that never ends: 15 to 20 things at a time, light and air as in a painting, and the next
  picture seen long before one gets there. So the picture had to change, not only the times.
- **A living newspaper** joins the pictures. Four other ways were drawn and compared (`docs/INTRO.md`).
- **All four pictures were sketched, not only one.** Asked was one picture and one passage. Whether the camera enters each point
  cleanly, and whether the way back works, is only seen when everything stands on one line. The room and the horde are in full
  quality, the rook and the sea are sketches with half the samples and simpler things in them.
- **Drawn by a path tracer of our own** in WebGPU, in Chrome on the owner's PC (GTX 1660 SUPER), as layers with depth. No new
  dependency: Playwright is there already, ffmpeg is a program on the PC and not part of the project, as the owner allowed.
  The live renderer of stage 1 cannot make soft shadows, light under skin and blur of depth at this quality on a phone.
- **The photo in the newspaper is a fixed print from afar and a window from near.** Seen straight through the sheet, only a gap
  between the horses would be in it. So it shows what a camera one metre before the sheet sees, with flash and a dark sky, in
  dots; it turns into the real view while one comes closer.
- **On a phone** the row of six takes 46 % of the width and the logo 25 % (25 % and 11 % on a monitor, as in the model): with the
  shares of the model they would be 4 mm and 2 mm wide. The horde rides closer together there.
- **What the code does and does not do.** It gives the rhythm, the single picture, light, materials and blur. It does not give the
  hand of a painter, people, or animals that move their legs: the horses hop as whole pieces. For that there are prompts for an
  image generator (sent to the owner), with the point of entry marked in every picture.

## Known open points

- **The engine did not answer twice in CI** (2026-12-23, runs 51253829200 and 51317702862): both files were loaded
  in milliseconds, then 30 seconds of silence. Cause unknown; not repeated in 628 and 102 starts in Chromium. Since
  `m9a` a second engine takes over and the log names the stage: look for "[engine]" in the log of the smoke test.
- **Two open tabs overwrite each other's settings** (found in the review of M10, older than it): each tab
  writes the whole settings record. A sound switched off in one tab can come back after a bot game in
  the other. Fix: read, merge and write in one transaction.
- **`npm audit` on 2026-12-23, before the release APK: 12 (1 critical, 6 high, 5 moderate), 0 in
  what is shipped.** All in build tools: `cross-spawn` (critical, on Windows), `tar`, `plist` and
  what depends on it (Capacitor CLI), `terser`, `glob`, `minimatch`, `workbox-build`,
  `vite-plugin-pwa`. The owner released with this known.
  Updated the same day in the lock file only: `cross-spawn` 7.1.2, `terser` 5.51.4, `tar` 7.5.24.
  Left: 10 (6 high, 4 moderate). `tar` is still listed: the fix is in 8.x, and Capacitor CLI
  8.6.2 asks for `^7.5.3`; forcing 8.x under it is not done. `plist` waits for Capacitor too.
  Before `v0.12.0` (2026-12-25): 5 left (`tar` high; `glob`, `minimatch`, `workbox-build`, `vite-plugin-pwa` moderate), still 0 in
  what is shipped. Before `v0.13.0` (2026-12-26): the same 5, 0 in what is shipped.
- The Lichess opening explorer API requires OAuth2 (it answers 401), so there is no frequency
  data for opponent mistakes yet.
- Reproducibility of verify across machines: confirmed on 2026-11-13. The manual workflow
  "Verify traps (full, no cache)" searched all 109 positions again on a GitHub Linux runner
  (3 workers) and matched every committed result from the owner's Windows machine.

- **`npm audit` on 2026-11-17 (branch `m8b`, without `--force`): 4 moderate, 0 in what is
  shipped.** `npm audit --omit=dev` finds nothing. The four are `glob` (GHSA-3g3m-2fjr-6pw4),
  `minimatch` (GHSA-g3hv-75wg-m249), `workbox-build` 7.4.1 and `vite-plugin-pwa` 2.0.0, the
  same build-time chain as below; the two low ones (`deepmerge`, `@rollup/plugin-node-resolve`)
  are gone. The only offered fix is `--force`, which would downgrade `workbox-build` to 7.3.0
  (a breaking change). Accepted again; next look before the release APK.
- **`npm audit`: 6 advisories (2 low, 4 moderate), accepted for now; revisit in M5.**
  Recorded on 2026-11-11. All six sit in the build-time chain
  `vite-plugin-pwa` -> `workbox-build` -> (`glob` -> `minimatch`, `@rollup/plugin-node-resolve`
  -> `deepmerge`). None of this code is shipped to users; it runs only on the developer machine
  and in CI, on our own files. Owner's decision: never `npm audit fix --force` (it would change
  pinned versions and can downgrade `vite-plugin-pwa`). Re-check in M5, before the APK release,
  or earlier if `workbox-build` publishes a fixed version.

  | Package | Severity | Affected range | Cause |
  | --- | --- | --- | --- |
  | `minimatch` | moderate | 7.0.0 - 11.0.0 | GHSA-g3hv-75wg-m249: denial of service via glob-part amplification |
  | `glob` | moderate | 9.0.0 - 14.0.1 | GHSA-3g3m-2fjr-6pw4: AbortSignal cancellation bypass; also depends on `minimatch` |
  | `workbox-build` | moderate | >=6.0.0-alpha.0 | depends on `glob` and `@rollup/plugin-node-resolve` |
  | `vite-plugin-pwa` | moderate | >=1.2.0 | depends on `workbox-build` |
  | `deepmerge` | low | >=4.2.0 | GHSA-gcqx-w48m-w2h4: `mergeObject()` prototype poisoning of returned objects |
  | `@rollup/plugin-node-resolve` | low | >=8.0.0 | depends on `deepmerge` |
- Stockfish inside a real Capacitor WebView is unconfirmed until tested on the device
  (cheap early check: open the diagnostics page from Telegram's in-app browser).
