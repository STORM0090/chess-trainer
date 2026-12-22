# Plan

Approved by the owner on 2026-11-13. It replaces the milestone list in the first message of the
project; `docs/DECISIONS.md` keeps the reasons. Every stage has its own branch, a preview at
`/preview/<branch>/`, a checklist in `docs/QA/M<n>.md`, and ends with a stop until the owner's "ok".

## Stages

| Stage | Goal | What the owner checks by hand on the S24 | Size |
| --- | --- | --- | --- |
| M1a (done) | Scaffold, CI, deploy, offline shell, board, diagnostics | `docs/QA/M1a.md` | |
| M1b (done) | Verified trap content, verify script, two-year roadmap | `docs/QA/M1b-content.md` | |
| M2 (done) | Learning modes: View and Learn on all 32 traps, ШВУ hints, reliability label | `docs/QA/M2.md` | |
| M3 (done) | Progression: backward chain, FSRS reviews, stages and unlocking, collection, game log, export and import | `docs/QA/M3.md` | |
| M4 (built; waits for the owner's pass) | Lichess puzzles by theme, entry test of 10 puzzles, hint ladder; explanations, batch 1 | `docs/QA/M4.md`: take the test; solve 5 puzzles in three themes with the network off | medium |
| M5 (built; waits for the owner's pass) | Daily session, trap of the day, soft streak, settings, `.ics` reminder, FSRS for failed puzzles; explanations, batch 2 | `docs/QA/M5.md`: a week of sessions; add the calendar reminder | medium |
| M6 (built; waits for the owner's pass) | Bot ladder of 13 levels (Stockfish lite plus a layer of beginner-like mistakes, calibrated by self-play), trap practice against the bot, ШВУ checklist, game review; explanations, batch 3 | `docs/QA/M6.md`: games at several levels; watch heat and battery | large |
| M7 (built; nothing installed on a device yet) | Capacitor project, debug APK in GitHub Actions, prepared signed release, local notifications, files through the share sheet, full license texts; explanations, batch 4 | `docs/QA/M7.md`: install, move the progress over, get a notification the next morning | medium |
| M8a (merged into `main`, 2026-12-22) | Exercises from the owner's own games (PGN, on the device only) | `docs/QA/M8a.md`: import a real chess.com export | medium |
| M8b (batch 5 texts only; merged into `main`, 2026-12-22) | Explanations, batch 5 | read `docs/explanations/batch-5.md` | small |
| M9 (approved, not started; after the release APK) | Game review: one own game, move by move, with badges, the best move and "Найди сам" | the checklist in "M9" below | medium |
| M8c (on hold; after M9) | Basic mates and simple pawn endgames against the engine | to be written | large |

Dependencies that need the owner's approval when their stage starts: `@playwright/test` (M2,
the smoke test; approved and added on 2026-11-13), `idb` and `ts-fsrs` (M3; approved and added on
2026-11-14), the Capacitor packages including
`@capacitor/local-notifications`, `@capacitor/filesystem` and `@capacitor/share` (M7), and a JDK
for `keytool` (M7).

## Path after the return (approved by the owner on 2026-11-17)

The autonomous mode of 2026-11-14 is over (its rules: `docs/archive/PLAN-autonomous-mode.md`).
Every stage again ends with a stop and the owner's "ok"; `main` only after the owner's
checklist. The branches still build on each other (`m5` contains `m4`, and so on), so a fix
goes on the earliest branch that has the problem and is merged forward along the chain.

1. **Storage fix, on `m4`, merged forward to `m8b`.** Every preview gets its own IndexedDB
   database; the site root keeps `chess-trainer`. A build that meets a newer database than it
   knows says so, shows the progress read-only and offers the progress file. The diagnostics
   page shows the database name and version. "На день вперёд" exists only in previews. Progress
   files of formats 3 to 5 exported from the real `m5`, `m6`, `m7` builds become test fixtures.
   `npm audit` (without `--force`) is recorded.
2. **The owner's pass** (`docs/RETURN.md`, section 2) on the M7 preview. Fixes go on the
   earliest affected branch and forward; each is written into the QA file of its stage.
3. **Merge `m4`, `m5`, `m6`, `m7` into `main` one by one, with tags.** `m7` once its web part
   and steps 12 to 14 (APK install, notification, file) pass. Then one check on the phone: the
   root opens the owner's real M3 progress after the database upgrade.
4. **M8a**: finish the independent review (fresh context, the diff from `m7` to `m8a` only),
   the owner imports a real chess.com export, merge.
5. **M8b, batch 5**: review of the texts by a fresh context, the owner reads them, merge.
6. **Release APK**: the owner makes the signing key and the secrets (`docs/APK-SIGNING.md`).
7. **M9, game review** (added by the owner on 2026-12-22; section "M9" below). Its release is
   the first update installed over the release APK, so it also checks that the progress stays.
8. **M8c**, if the owner wants it: the reviews will show whether endgames cost points.

On hold: **M8c** (basic mates and pawn endgames), decided after M9.
Deferred: **batches 6 and 7**. Dropped: a separate opening-principles module; four or five
principles go into the ШВУ checklist later.

## M9: game review ("Разбор партии"), approved by the owner on 2026-12-22

The player chooses one game from their PGN and walks through it: a badge for a move in the move
list and on the board, for a mistake the best move with a short continuation, and "Найди сам".
Branch `m9`, after the release APK. If the key is delayed, M9 does not depend on it; starting
it earlier is the owner's word.

### Badges

Win% = 50 + 50 * (2 / (1 + exp(-0.00368208 * cp)) - 1), from the mover's side. One badge per
move; the first rule that fits wins:

| Badge | When |
| --- | --- |
| Missed mate | A mate in 3 or less was there, and after the move there is no forced mate |
| Missed win | The evaluation was +3.0 or more and is now about equal (Win% 45 to 60), **and the move itself gives up no material** (owner, 2026-12-22) |
| Blunder ??, mistake ?, inaccuracy ?! | The move loses at least 15, 10, 5 points of Win%, or the mate rules below |
| Book | The position after the move is in the opening book |
| Best | The move is the engine's first choice |

- **"Gives up material"**: play the engine's line after the move, at most 8 half-moves, to its last
  quiet position (no capture or check pending). If the mover's material balance there is lower than before the move, the
  move gives up material and gets the ordinary ??, ? or ?!. Not winning something is not giving
  it up. A move after which the player is worse is also an ordinary mistake, never a missed win.
- **Mates** (as lila judges them). A forced mate is lost: ?! when the evaluation is still above
  +10, ? above +7, otherwise ??. A mate against the mover is allowed: ?! when it was below -10
  before the move, ? below -7, otherwise ??. A slower mate is no mistake.
- The engine's first choice is never a mistake. The only legal move gets no badge. No
  "brilliant" badge.
- **Checked in the sources on 2026-12-22** (lila `modules/tree/src/main/Advice.scala`,
  scalachess `eval.scala`): lila has 0.1, 0.2, 0.3 on a scale from -1 to +1, which is 5, 10, 15
  points of Win%. lila is AGPL: only the numbers are used, the code is our own.
- The badges are drawn for this app; no set is copied. Shape and sign tell them apart, not only
  the colour.

### Opening book

`lichess-org/chess-openings`, CC0 1.0 (to be recorded in `THIRD_PARTY_NOTICES.md`): 3,865 lines,
7,982 positions. As 32-bit hashes about 42 KiB, in a file loaded with the screen, not at start
(start-up scripts are at 108.7 of 130 kB, the precache at 810 of 1,200 KiB). The set holds bad
moves too (2.g4 of the Fool's Mate), so a mistake badge goes before the book badge.

### How it works

1. "Мои партии", after reading the PGN: "Разобрать одну партию", a list with date, opponent and
   number of moves. The player's side is taken as in M8a, and the board can be turned.
2. One search per position covers the moves of both sides. The game can be walked through
   while the analysis runs; badges appear as they are ready.
3. "Следующая ошибка" goes through the player's own ?, ?? and missed chances.
4. On a mistake: the explanation, "Найди сам" and "Показать лучший ход". **The arrow comes only
   with the button** (owner, 2026-12-22): shown at once it would spoil "Найди сам".
5. "Найди сам" also accepts another move that loses less than 5 points (one search on the
   spot). It changes no progress.
6. Explanations of three kinds only, each confirmed on the board with chess.js: a piece without
   defence, a missed mate, lost material. Otherwise "Есть ход лучше."

Screen at 384 px, no scrolling: header; board at full width with the badge on the corner of the
target square; one row of moves with badges; explanation with two buttons; "back", "Следующая
ошибка", "forward". Touch targets of 48 px.

### Time and stability

- Approved: 100,000 nodes per position, one line; 400,000 for a mistake before it is shown; a
  time limit per search for a slow or hot phone. **Proposed after the check below, waits for the
  owner: 200,000 nodes in one pass, no second search.**
- Measured on the desktop with the bundled engine: 61 positions in 11.3 s at 100,000 nodes,
  without the second search. Expected on the S24: 15 to 30 s for a game of 40 moves; an estimate
  from the M8a pass (16 games in 62 s), not a measurement.
- "Диагностика" shows for the last review: positions, seconds, nodes per second, the longest
  search. In memory only, without anything about the game. Limit: 30 s for 40 moves; over it, fewer nodes.
- **Stability on real games (2026-12-22): all 22 games of the owner's three files**, 1,213 moves
  of both sides, read on the owner's machine only. The files stay outside the project; no game,
  name, move or path goes into the repository, the tests or the documents, only the counts.
  Compared with a search of 1,000,000 nodes, which marks 389 moves (150 ?!, 61 ?, 157 ??,
  11 missed wins, 10 missed mates). "Serious" is every badge but ?!:

  | Search | Same badge | Serious, but no badge in the long search | No badge, but serious in the long search | Nodes per game on average |
  | --- | --- | --- | --- | --- |
  | 50,000 | 85.0% | 10 | 6 | 2.8 million |
  | 100,000 | 86.8% | 7 | 8 | 5.6 million |
  | 200,000 | 89.2% | 4 | 3 | 11.2 million |
  | 100,000, then 400,000 for every marked move | 91.1% | 1 | 8 | 16 million |

  Most differences are one step at a threshold (at 100,000 nodes 138 of 160 are between no badge,
  ?!, ? and ??). The second search costs more than the first pass, because real games have about
  18 marked moves each, and it cannot find what the first pass missed.
- An earlier check on 10 artificial games gave 98.3%; it had only 17 mistakes and was too kind.
- "Best": the same moves get the badge in 269 of 333 cases at 100,000 nodes; of the other 64, 63
  lose less than 5 points, so a wrong "best" is still a good move.
- The material rule was tried with the first and the last quiet position of the line: 5 of 1,213
  badges differ. The last one is taken: it also sees a fork that wins a piece two moves later.

### Storage

Nothing is stored: IndexedDB stays at version 4, the progress file at format 6. The review lives
in memory while the app is open. The opponent's name is seen only in the list of games; an e2e
test looks for the names in IndexedDB, localStorage and the progress file.

### The owner's checklist (becomes `docs/QA/M9.md`)

1. Choose a game from a real PGN: date, opponent and own colour are right.
2. Start: the screen stays on, the game can be walked through at once.
3. Three games (short, middle, long; the middle one twice): the time from "Диагностика", and
   whether the phone gets warm.
4. Badges in the list and on the board agree, pieces are not hidden, no scrolling.
5. Five mistakes: the best move and the explanation are right and clear. No "missed win" on a
   move that gives up material.
6. "Найди сам": the best move, another good one, a bad one.
7. One game against the analysis on Lichess: small differences are normal, blunders agree.
8. A game with Black, a game that ends in mate, a very short game.
9. Airplane mode: the review works.
10. Save the progress file and search it for the names: not there.
11. Dark theme; then iPad and Windows.

Not in M9: stored reviews, opening names (the book has them in English), an evaluation graph,
accuracy in percent.

## Rules for every stage

### Quality bar for every stage

1. Green: typecheck, unit tests, e2e on the phone-sized screen including one offline run,
   `verify:check`, `check:privacy`, and the size budget below.
2. Data: the IndexedDB schema and the progress file are versioned; migrations have tests;
   files written by every earlier build (format 1 from M3 to format 5 from M7) must open, and
   the fixtures are files exported by those real builds.
3. An independent review by a fresh context that has not seen the implementation, before the
   stage is closed. What it finds is fixed first.
4. What cannot be checked without the device is marked "not checked on the device" and is
   built so that a failure is harmless.
5. New UI texts: Russian, short, no pressure.

### Size budget (checked by `npm run check:size` after the build, from M5)

| What | Budget | At the end of M4 |
| --- | --- | --- |
| Precache (everything installed for offline use, without the engine) | 1,200 KiB | 587 KiB |
| Largest script chunk, gzipped | 130 kB | 85 kB |
| Start-up scripts (entry chunk and what it imports statically), gzipped | 130 kB | 80 kB |

The engine (1.9 MB) stays outside the precache and is cached on first use. A stage that needs
more than the budget says why in `docs/DECISIONS.md` and changes the number in the script.

## Owner's requests of 2026-11-14

- **Backward chain** ("откат на ход назад", the owner's main idea) is M3 and is built there:
  see "Progression (M3)" in `docs/archive/DECISIONS-M1-M3.md`.
- **"Skip variant" button** in Learn: done in M3. Deviation steps of the chain can be skipped
  too; the main steps of the chain cannot.
- **"Я это знаю" button** on the trap page and **the `order` field** inside a stage: done in
  M3 at the owner's request; see "Progression (M3)" in `docs/archive/DECISIONS-M1-M3.md`. The owner
  confirmed the proposed order on 2026-11-14.
- **Russian explanations for every line.** Approved by the owner on 2026-11-14 with the
  rules below. The split into batches was redone at the owner's request and waits for a last
  look.
  - **Length.** The main line gets one or two sentences: the idea of the trap and why the
    opponent's mistake can be punished. Every other line gets one phrase.
  - **No invention.** A text states only what can be checked. Each text carries a source
    mark: "по доске" (seen in the position), "по оценке движка" (the stored verify result),
    or a link to a listed source.
  - **Concrete claims are checked by program, not from memory:** which piece is pinned or
    attacked, what is won, whether the line ends in mate or in material. chess.js answers the
    questions about the position, the engine result from verify answers the questions about
    the evaluation, and a new fixed-node search is run where the stored one does not answer.
  - **Review before merge.** The texts of a batch are published as one file,
    `docs/explanations/batch-<n>.md` (trap, line, text, source mark, how it was checked), in
    the stage branch. The owner shows it for review; the batch is merged only after that.
  - **Batches:** at most five traps and about 25 lines each, in ladder order.

    | Batch | Traps | Lines | With stage |
    | --- | --- | --- | --- |
    | 1 | Stage 0: Fool's Mate, Fool's Mate (White), Scholar's Mate, its defence | 23 | M4 (which also has the entry test, so only one batch) |
    | 2 | Stage 1: King's Gambit Declined Qh4, Knight Attack on f7, Petrov discovered check, Damiano Defence, Blackburne Shilling refutation | 26 | M5 |
    | 3 | Stage 2: Legal Trap, Mortimer Trap, Englund Trap | 24 | M6 |
    | 4 | Stage 3 and 4: Blackburne Shilling, Fishing Pole (Exchange), Fishing Pole (Berlin), Fried Liver, Noah's Ark | 25 | M7 |
    | 5 | Stage 5: Caro-Kann smothered mate, Budapest Kieninger, Magnus Smith, Stafford, Owen Greco mate | 17 | M8b |
    | 6 | Marshall Trap (stage 5); stage 6: Halosar, Siberian, Tarrasch, Sea Cadet | 15 | deferred (owner, 2026-11-17) |
    | 7 | Stage 6: Smith-Morra queen trap, Cambridge Springs, QGA b5, Elephant, Lasker | 15 | deferred (owner, 2026-11-17) |

  - If the owner's practice gets ahead of the texts, the next batch can be done earlier as
    its own content branch, with the owner's "ok".

## Engagement

- **Collection** (M3). A grid of all traps with three statuses: seen, mastered, worked in a
  game. A counter "mastered N of 32".
- **"It worked in a game" button** (M3). Three outcomes: it worked; the opponent did not fall
  for it; the opponent knew the refutation. The log feeds the Englund review (after 25 games
  that started 1.d4 e5).
- **Trap of the day** (M5). The next unlocked trap; never more than one new trap a day.
- **Session formats** (M5). A trap step, three puzzles, due reviews; from M6 an optional short
  game against the bot.
- **Soft streak** (M5). The daily norm is one puzzle. One freeze is earned per 7 active days,
  at most 2 are stored, and they are spent automatically. The main counter is "days of
  practice in total", which never goes down. No punishments.
- **Adaptive difficulty** (M3, M4). Target success rate 70-80%, a hint ladder, FSRS for reviews.

## Reminders

- Settings screen with the reminder time and the daily norm (M5).
- APK (M7): `@capacitor/local-notifications`, no server. Permission is asked when the user
  switches reminders on (Android 13+). The exact-alarm setting is checked; without it the app
  falls back to inexact notifications and says so in one line. On every launch the app
  schedules 14 days ahead and cancels today's notification once the norm is done. Eight to ten
  varied texts, none of them pressuring.
- PWA, iPad and Windows (M5): a downloadable `.ics` file with a daily repeat.
- No server and no Web Push.
- Not verified yet, to be tested on the S24 in M7: delays in Doze, Samsung "sleeping apps",
  survival of the schedule across a reboot, how Samsung Calendar opens an `.ics` file.
  Scheduled local notifications in a PWA without a server are believed to be unavailable; this
  was not checked.

## Data

- The PWA and the APK store their data separately, so export and import of a JSON file come in
  M3, before the APK. The file holds progress, settings, the game log and the exercises made
  from the owner's games. It never leaves the device unless the owner sends it somewhere.
- A gentle backup reminder once a month and before installing the APK.
- Can be postponed without harm: exact notification time, the bot game inside the daily
  session, exercises from the owner's own games.

## APK signing key

- The owner creates the keystore locally with `keytool` and types the passwords personally.
  Nothing about it is shown in the chat.
- The keystore and its passwords live in GitHub Actions secrets, set by the owner (`gh secret
  set` or the web UI). The workflow builds only on tags and prints no secrets.
- Copies: a password manager and a second offline medium. Losing the key means reinstalling
  the app and losing its data, which is why export comes before the APK.
- The certificate fingerprint is published in the release notes.
- **License texts (M7, before the first APK).** The full texts of the MIT, ISC and BSD
  licenses of the shipped packages are generated into the build and linked from the app;
  `THIRD_PARTY_NOTICES.md` only names them today. Owner's request of 2026-11-14.
