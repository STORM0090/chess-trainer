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
| M10 to M13, traps T1 and T2 (approved 2026-12-23; M10 built) | Sounds, clocks, styles, StormTrack with a 3D piece, 16 traps | section "Stages after the first release" | |
| M9 (merged into `main`, `v0.11.0`, 2026-12-23) | Game review: one own game, move by move, with badges, the best move and "Найди сам" | `docs/QA/M9.md` | medium |
| M8c (short form, owner's word of 2026-12-26) | Mate with the queen, mate with the rook, a pawn to promotion | `docs/DECISIONS.md` | small |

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
6. **Release APK**: done, `v0.9.0` on 2026-12-23; installed on the S24.
7. **M9, game review** (added by the owner on 2026-12-22; section "M9" below), after M10 (2026-12-23). The first of the two is
   the first update installed over the release APK, so it also checks that the progress stays.
8. **M8c**, if the owner wants it: the reviews will show whether endgames cost points.

On hold: **M8c** (basic mates and pawn endgames), decided after M13. The order since 2026-12-23 is
in "Stages after the first release".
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
| Brilliant !! | The engine's first choice with a real sacrifice, see below (owner, 2026-12-23) |
| Great ! | The engine's first choice, and the only good move, see below (owner, 2026-12-23) |
| Best | The move is the engine's first choice |
| Excellent | The move loses less than 2 points of Win% (owner, 2026-12-23) |
| Good | The move loses 2 to 5 points (owner, 2026-12-23) |

- **"Gives up material"**: play the engine's line after the move, at most 8 half-moves, to its last
  quiet position (no capture or check pending). If the mover's material balance there is lower than before the move, the
  move gives up material and gets the ordinary ??, ? or ?!. Not winning something is not giving
  it up. A move after which the player is worse is also an ordinary mistake, never a missed win.
- **Mates** (as lila judges them). A forced mate is lost: ?! when the evaluation is still above
  +10, ? above +7, otherwise ??. A mate against the mover is allowed: ?! when it was below -10
  before the move, ? below -7, otherwise ??. A slower mate is no mistake.
- The engine's first choice is never a mistake. The only legal move gets no badge; every other move
  gets exactly one, so there are eleven badges and no gap between them.
- **No "!?" (difficult)** (owner, 2026-12-23).
- **Checked in the sources on 2026-12-22** (lila `modules/tree/src/main/Advice.scala`,
  scalachess `eval.scala`): lila has 0.1, 0.2, 0.3 on a scale from -1 to +1, which is 5, 10, 15
  points of Win%. lila is AGPL: only the numbers are used, the code is our own.
- **"!!", all of these:**
  1. The engine's first choice, and there was another legal move.
  2. The opponent can take something, and after all exchanges on that square the player is at least
     2 points down against the position before the move (a piece for a pawn, a rook for a piece,
     the queen). What the move itself took is counted.
  3. **Real**: the opponent takes, the player answers with the engine's move, and is still 2 points
     down, or it is mate. If the answer wins the material back, it was a trade.
  4. After the move the player stands at least equal (Win% 50 or more).
  5. It was needed: without this move the position was not won anyway (Win% of the second-best move
     below 90, about +6).
  6. The second-best move does not lose the same material: a piece that was lost in any case is not
     a sacrifice.
- **"!", all of these:**
  1. The engine's first choice, and there was another legal move.
  2. Every other move is at least a mistake: the second-best loses 10 or more points of Win%.
  3. After the move the player is not worse than slightly (Win% 45 or more).
  4. Not an obvious move: neither taking back what was just taken, nor simply winning undefended
     material.
  5. After the second-best move the position is no longer won: its evaluation is below +3.0 and it has no
     forced mate (owner, 2026-12-23, after the review of M9).
- Both are for the two sides, like all badges. The line under the board says why: "Жертва коня:
  позиция не хуже", "Единственный хороший ход: остальные заметно хуже", each confirmed by the search.
- The badges are drawn for this app; no set is copied, chess.com's neither. Shape and sign tell them
  apart, not only the colour: a star "!!", a hexagon "!", a target for best, two chevrons for excellent and one
  for good, a bookmark for the book, a diamond "?!", a triangle "?", an octagon "??", a shield with # for a
  missed mate and with a falling arrow for a missed win.

![Badges, the game report and the review; the numbers are invented](mockups/m9-report.png)

### Game report ("Отчёт о партии"), owner, 2026-12-23

- It opens before the review, for a game from the PGN and for a game with the bot.
- On top the accuracy of both sides; below one row per badge: the player's number, badge and name, the opponent's
  number. Only "Вы" and "Соперник", no names.
- **A tap on a number opens the review at the first such move** of that side, with the board turned as before.
  Zeros are grey and cannot be tapped. "Смотреть партию" starts from the first move; "back" returns to the report.
- Rows with 0 on both sides are left out. Every one of the 22 games has at least one, the median game three, so the
  list is at most 10 rows of 48 px there. On a small screen the list scrolls and the button stays in place.
- The numbers grow while the engine works, and the game can already be opened. The accuracy appears at the end:
  before that it would jump.
- The only legal move has no badge, so the numbers may add up to less than the moves of the game.

### Accuracy in percent (owner, 2026-12-23)

The open formula of Lichess, read on 2026-12-23 in lila `AccuracyPercent.scala` and scalalib `Maths.scala`. lila is
AGPL: only the formula is used, the code is our own.

1. Win% of every position as above, with the evaluation limited to ±10 pawns and a mate counted as ±10.
2. Accuracy of a move that loses d points: 103.1668 * exp(-0.043544 * d) - 3.1669 + 1, between 0 and 100; a move that
   loses nothing has 100.
3. Weight of a move: the standard deviation of Win% in a sliding window around it, between 0.5 and 12. The window is
   a tenth of the game's half-moves, between 2 and 8 positions. Moves in a sharp phase count more.
4. Accuracy of a side: the mean of the weighted mean and the harmonic mean of its moves.

- Book moves and only moves count, as at Lichess. With fewer than two half-moves "нет данных" is shown.
- **It is not the number of chess.com**, whose formula is not open: the same game shows another percentage there.
  The page says "по формуле Lichess".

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
6. Explanations of four kinds only, each confirmed on the board with chess.js: a missed mate, a mate
   allowed to the opponent, a piece without defence, lost material. Otherwise "Есть ход лучше."
   "После этого хода можно поставить мат в N ходов" (owner, 2026-12-23) is shown only when the engine's line, played out with
   chess.js, really ends in mate after N moves. In the 22 games 41 of 396 marked moves have it.

Screen at 384 px, no scrolling: header; board at full width with the badge on the corner of the
target square; one row of moves with badges; explanation with two buttons; "back", "Следующая
ошибка", "forward". Touch targets of 48 px.

### Time and stability

- **200,000 nodes per position, one line, one pass, no second search** (owner, 2026-12-22, after
  the check below); a time limit per search for a slow or hot phone.
- Measured on the desktop with the bundled engine: 61 positions in 23.1 s at 200,000 nodes, so
  about 31 s for a game of 40 moves. The S24 is not measured yet.
- "Диагностика" shows for the last review: positions, seconds, nodes per second, the longest
  search. In memory only, without anything about the game. Limit: 30 s for 40 moves; over it, back to
  100,000 nodes.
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
- **"!!" and "!" on the same 22 games (2026-12-23)**, 1,213 moves of both sides, 606 of the player; read
  on the owner's machine only, numbers only:

  | | Both sides | The player | Games with it |
  | --- | --- | --- | --- |
  | !! | 0 | 0 | 0 |
  | ! | 13 | 8 | 9 of 22 |
  | "!" without rule 4 (obvious moves) | 49 | 21 | 19 of 22 |

  - "!!": 291 moves were the engine's first choice; 4 of them offered material and only 2 were real, both
    in positions that were won in any case (the second-best move won too).
    **So "!!" will be very rare: none in these 22 games.** That is honest.
  - The rule itself works: on known positions it marks Légal's Nxe5, Morphy's Qb8+ in the Opera game,
    Nxf7 of the Fried Liver, Bxf7+ of the Modern trap and Nxf7 of the Tennison, and not a plain exchange, a
    trade of queens, a recapture or a smothered mate without a sacrifice. Not marked: 5...Qxg3+ of From's
    Gambit, because 5...Bxg3+ mates as fast.
  - "!" agrees with a search of 1,000,000 nodes in 12 of 14 cases (one extra, one missed). At most 4 in one game,
    none in more than half of the games.
- **What they cost: 2 to 6% more time**, measured on one engine: a game of 33 half-moves 12.6 s and 0.4 s more,
  50 half-moves 17.8 and 0.4, 82 half-moves 22.8 and 1.4. A second search of 100,000 nodes, without the best move,
  runs only where a badge is still possible: 80 of 1,235 positions, at most 9 in a game. The check of an accepted sacrifice was
  needed 4 times.
- Not done: two lines in every search. It costs no extra time, but the first choice then agrees with the long
  search in 77% of the positions instead of 83%, so all other badges get worse.
- **All eleven badges on the 22 games (2026-12-23)**, numbers only, from the searches already made:

  | | !! | ! | Best | Excellent | Good | Book | ?! | ? | ?? | Missed mate | Missed win | No badge |
  | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
  | Player, 606 moves | 0 | 5 | 117 | 153 | 70 | 37 | 81 | 33 | 74 | 10 | 6 | 20 |
  | Opponents, 607 moves | 0 | 5 | 135 | 159 | 71 | 36 | 71 | 34 | 80 | 2 | 5 | 9 |

  (The trial code had 78 and 7 for the opponents: it took the end of the eight half-moves for quiet in the middle of a
  trade. Corrected in the review of M9. Rule 5 of "!" turned 3 of the player's 8 "!" into "best"; the measurements
  of "!" above are from before it.)

  - Against 1,000,000 nodes 80% of the badges are the same (89% before "excellent" and "good" existed): the new
    differences are mostly between best, excellent and good, so the finer badges are less certain.
  - "Excellent" and "good" need no search of their own.
- **Accuracy on the 22 games**: the player 23 to 77%, median 58; opponents 29 to 98%, median 56. Against
  1,000,000 nodes the mean difference is 1.0 point, the largest 5, within 3 points in 42 of 44 cases, and the same side is ahead
  in all 22 games. The trial code gives the expected value in all 15 examples of Lichess's own test. No extra searches.
- "Best": the same moves get the badge in 269 of 333 cases at 100,000 nodes; of the other 64, 63
  lose less than 5 points, so a wrong "best" is still a good move.
- The material rule was tried with the first and the last quiet position of the line: 5 of 1,213
  badges differ. The last one is taken: it also sees a fork that wins a piece two moves later.

### Storage

Nothing is stored: IndexedDB stays at version 4, the progress file at format 7 (M10). The review lives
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

12. Report: the numbers of both sides, a tap on five different numbers opens the right move, a grey zero does nothing.
13. Accuracy: the side that played better has the higher number; one game compared with the analysis on Lichess, a few
    points of difference are normal.

Not in M9: stored reviews, opening names (the book has them in English), an evaluation graph,
the badge "!?".

## Stages after the first release (approved by the owner on 2026-12-23)

Approved with the order and four decisions: trap practice does not count for StormTrack and a
resigned game does; for Black the piece is the mirror one (g1, g8); skins show only on the piece
screen (the style "Реалистичный", which would have shown them too, was taken out later); bullet does not move the bot level. The owner's six corrections are
worked in below. Each stage still starts only after an "ok".

`v0.9.0` is installed on the S24 and works; M10 is in `main` as `v0.10.0`, M9 as `v0.11.0`; T1, M11, M12, M14 and M15 as `v0.12.0` (2026-12-25); M13 and T2 as `v0.13.0` (2026-12-26). Order of the next stages:

| # | Stage | Branch | Why here |
| --- | --- | --- | --- |
| 1 | M10: sounds, vibration, drag | `m10` | Small; M9 needs the sound code for its badges |
| 2 | M9: game review, now also for games with the bot | `m9` | Approved earlier; section "M9" |
| 3 | M11: clocks, take-back, hints, premove | `m11` | Changes the end of a game (loss on time), so before the counter |
| 4 | M12: styles, with the 3D pieces and the look of StormTrack | `m12` | Built in a parallel chat, passed on the S24 on 2026-12-23; in `main` |
| 5 | M13: StormTrack, counting | `m13` | Needs M11 (finished games, take-back) and M12 (models). In `main` since 2026-12-26 |
| parallel chat | M14: winter mode | `m14` from `m12` | The owner's task of 2026-12-23: season from 1 December to 15 January. Passed on the S24, in `main` (2026-12-24) |
| parallel chat | M15: 3D board | `m15` from `m14` | The owner's task of 2026-12-23: uses the 3D pieces of M12. Passed on the S24, in `main` (2026-12-24) |
| 6 | M8c: basic mates and pawn endgames | `m8c` | In a short form on the owner's word of 2026-12-26: queen mate, rook mate, one pawn. In `main` since the same day |
| in parallel | Traps, batches T1 and T2, 8 each | `traps-1`, `traps-2` | Content only; T1 after M10, T2 after the owner has read T1; T2 starts with the loading of the trap lines on demand. Both in `main` since 2026-12-26 |

Since 2026-12-23 the visual part of M12 and M13, M14 and M15 are made in a parallel chat (branches `m12`, `m14`, `m15`,
each from the one before); on the owner's word all of it went into `main` after M11, on 2026-12-24.

Every stage ends with a stop, a checklist and an APK installed over the previous one.

### Storage and the progress file

| Stage | Progress file | What is added |
| --- | --- | --- |
| M10 | format 7 | settings: sound on, vibration on |
| M9 | no change | nothing is stored |
| M11 | format 8 | settings: the last chosen time control |
| M12 | format 9 | settings: piece set, board |
| M14 | format 10 | settings: the winter that was switched off, bells on |
| M15 | format 11 | settings: 3D board on, the camera |
| M13 | format 12 (was 10) | StormTrack: the active piece, a counter per piece, skins |
| T1, T2 | no change | progress of a trap is already stored by its id |

IndexedDB stays at **version 4**: settings are one record, and StormTrack becomes a new key in the
same store, as the tactics level is today. Missing fields get defaults, so old files of every
format still open; each format gets a fixture from the real build. An older app refuses a newer
file, as now.

### Size

| | Precache, KiB | Start-up scripts, gzipped kB |
| --- | --- | --- |
| v0.9.0 (measured) | 814 | 117.8 |
| M10, more screens loaded on demand (measured) | +17 | -7.2 |
| M9 review, report and opening book (measured) | +68 | +2 (texts and the seven sounds) |
| M11 clocks (measured) | +8 | +0.5 |
| M12 five new piece sets, boards in CSS | +125 | +1 |
| M13 renderer 8, knight model 49, screen 12 | +69 | 0 (loaded with the screen) |
| M13 counting, skins, badge (measured, on top of the row above) | +13 | +0.9 |
| 16 traps | +39 | +11 |
| M14 winter (measured) | +19 | +1.2 |
| M15 3D board (measured) | +36 | +0.4 |
| **Estimate, without M14 and M15** | **about 1,146 of 1,200** | **about 127 of 130** |

It fits without raising the budget. The narrow place is the start-up scripts. The plan first said
109.6 kB: `check:size` missed imports written without a space by the minifier, so two files were not
counted; fixed in M10. M10 therefore loads the bot game, "Мои партии" and the screens under "Ещё"
only when they are opened. The APK grows from 4.8 to about
5.2 MB. Measured: the sets, the models, the trap files; the lines for code are estimates.

### M10: sounds, vibration, drag

- **Sounds are synthesised in the app (Web Audio), no files**: our own work, no licences, offline.
  Lichess sounds are not taken: AGPL, non-free or non-commercial.
- **If they sound cheap on the phone, CC0 recordings replace them** (owner, 2026-12-23): real wooden
  pieces, each file with its source and licence in `THIRD_PARTY_NOTICES.md`, at most 60 KiB in all.
  Only the source of the sample changes; the rest of the code stays.
- Eight: move, capture, check, castling, promotion, mate, wrong move, end of the game. One sound
  per move, the most important one: mate, check, promotion, castling, capture, move. They work
  on every board: traps, puzzles, the bot.
- Vibration: short on a move, longer on a capture, double on a wrong move. Android only: Safari
  has no vibration, there the switch is hidden. The APK needs the `VIBRATE` permission (granted
  without a question). No new package.
- Settings: switches "Звуки" and "Вибрация", and a list to listen to every sound.
- **Drag.** Today the piece stays under the finger at its normal size. Planned: it grows about
  1.8 times and sits above the finger, the target square is lit, a light tick on pick-up and on
  drop, an illegal move glides back. Tap-tap stays. The feel cannot be judged without the phone:
  the owner decides on the preview, and size and lift are one number each.

Checklist: every sound by ear, also with music playing and in silent mode; both switches, after
a restart too; twenty drags in a row, to the edge squares and with the thumb; no scrolling of the
page; no late sound; the file from v0.9.0 loads.

### M9, additions

- After a game with the bot the button **"Разобрать"** opens the same review. It replaces the
  present short review (three mistakes at 20,000 nodes). Taken-back moves are not in it.
- **Seven badges have a calm sound of their own** (owner, 2026-12-23), made like the sounds of M10:
  soft attack, nothing sharp, as loud as a check, and following the same switch and volume. They are told apart
  by the number of notes and the direction, not by loudness:

  | Badge | Sound |
  | --- | --- |
  | !! | four notes up, the last one rings on |
  | ! | two notes up, a wide step |
  | ?! | one low note |
  | ? | two notes down, a small step |
  | ?? | three notes down, the last one low and long |
  | Missed mate | the first two notes of the mate sound, then a low one: the melody breaks off |
  | Missed win | up and back down to the first note |

  Best, excellent, good and book have none: there the ordinary sound of the move is enough, so that it does not
  get tiresome. In the 22 games 409 of 1,213 moves, every third, would have a sound of its own.

- **When it plays:** on opening a move with "forward" (the knock of the move first, the badge about
  0.15 s later) **and on "Следующая ошибка"** (the badge only: the board jumps, so there is no knock). A tap on a
  number of the report is the same jump: the badge sound, or the sound of the move for the four quiet badges. Not when
  going back or tapping a move far away in the list. A new badge cuts off the one before, so fast stepping
  is not a jumble.
- The list "Послушать звуки" gets the seven sounds under a heading of their own.
- Checklist, in addition: review a won, a lost and a resigned bot game; tell the seven sounds apart
  by ear with closed eyes; are they still pleasant after a whole game; "Следующая ошибка" sounds every time;
  every "!" makes sense; a game with a known sacrifice (Légal's mate) gets its "!!".

### M11: clocks

| | No clock | 10 minutes | Bullet, 1 minute |
| --- | --- | --- | --- |
| Take-back, hint | yes | no | no |
| Premove | no | no | yes, one |
| ШВУ checklist | by the setting | by the setting | off |
| Moves the bot level | yes, unless a hint or a take-back was used | yes | no |

- **Take-back and hints do not exist in the bot game today**: they are built here. A take-back
  returns the player's last move with the bot's answer; a hint shows the piece first, then the move.
- No increment. The clocks start after the first move of each side. The clock keeps running
  when the app is in the background. Time out is a loss, or a draw when the winner could not
  mate (bare king, lone knight or bishop).
- **The bot spends time too**: about 5 s a move at 10 minutes and about 1.2 s in bullet, less for
  a recapture, more in a complicated position, hurried when low; it can lose on time. Never
  less than the search really took.
- Premove: a tap on the board cancels it, a move that became illegal is dropped, a pawn becomes
  a queen.
- The levels were calibrated without a clock; that is why bullet does not move the level.

Checklist: one game of each kind; a premove that works, one that is dropped, one cancelled; time out
on both sides; the screen locked for 20 seconds; take-back after a capture, castling and promotion.

### M12: styles

![Six ready-made styles](mockups/m12-styles.png)

**Five of the six stay: the owner took "Реалистичный" out after trying it on the phone (2026-12-23).** Pieces and
board are chosen separately, or together as a ready-made style:

| Style | Pieces | Licence |
| --- | --- | --- |
| Классика | cburnett, as now | GPLv2+ |
| Ретро | our own, drawn as pixels | GPL-3.0-or-later |
| Киберпанк | our own neon version of cburnett | GPLv2+ |
| Турнирный | merida, green board | GPLv2+ |
| Минимализм | mpchess, grey-blue board | GPLv3+ |

- All are compatible with GPL-3.0-or-later (list of the sets: `COPYING.md` of lila, read on
  2026-12-23). Not taken: sets "for non-commercial use" (staunty, california, fresca and others),
  AGPL sets (pixel, pirouetti), the pieces of chess.com. Boards are our own CSS.
- Each style has its own colours for the last move, check, hints and badges.

Checklist: every style in daylight and in the dark; pieces told apart at a glance, above all
"Киберпанк"; a mixed choice; the choice after a restart; arrows and badges visible; no lag.

### M13: StormTrack and the 3D piece

![Screen of the piece](mockups/m13-piece.png)

- The player picks one piece of the starting position. It counts what this piece captures in
  **finished games with the bot**: mate, draw, time out, resignation. A closed game is not counted.
- Counted once at the end, from the final moves: taken-back moves never get in. En passant
  counts; the rook is followed through castling; a promoted pawn stays the same piece.
- Playing Black, the piece is its mirror: g1 becomes g8. Each piece keeps its own number, so
  changing the piece loses nothing. It starts at 0: earlier games were not stored.
- **Trap practice does not count**: there the bot loses pieces by the book.
- **During the game the chosen piece is marked on the board**, in every style: a small amber mark on
  its square that moves with it, through castling and promotion too (owner, 2026-12-23). When it
  captures, a "+1" rises from the square. The mark must not be taken for a hint, the last move or
  a check. The counter is still written once, after the game, so a take-back or a closed game
  never leaves a wrong number; no running total is shown during the game.
- **The number is shown as a flat badge beside the board too** (owner, 2026-12-24). On the 3D board it stands on the counter under
  the piece, but a digit is about a millimetre high there in the first view on a phone and cannot be read. The badge is there on both boards,
  for the same number as on the counter: the one before this game, as no running total is shown.
- Screen: the model turned by a finger, the number on a plate on its base, five skins, totals by
  kind of piece. The other pieces get skins without a plate.
- Skins show on this screen; the flat sets have no material to change.
- **Our own small WebGL renderer, not three.js**: a prototype drew the mockup with 4 kB gzipped,
  three.js needs 142 kB gzipped (620 KiB in the precache, over the budget). Five pieces are turned
  shapes made in code; the knight is the MIT model, reduced from 62,500 to 7,200 triangles.
- It draws only while the piece moves; without WebGL there is a still picture.
- **The look of the piece that counts is "Механизм"** (owner, 2026-12-23, out of three that were built): brass
  rings, and a counter with four drums under the piece. "Молния" and "Циклон" are gone.

Checklist: the badge beside the board is easy to read on the phone, on both boards, and shows the number of the counter; the mark is easy to see in all five styles and gone when the piece is captured; "+1" on
every capture and only for this piece; a game with captures and a take-back, counted by hand; a game with Black; resignation;
a closed game; change the piece and back; turning is smooth and the phone stays cool; the number after
export and import.

Built on 2026-12-26. Not in the plan before: the amber mark is on the 3D board too, because the counter under a piece is hardly
seen from above; the panel after a game says what was added (`docs/DECISIONS.md`, "StormTrack counts (M13)").

### M14: winter mode

The owner's task of 2026-12-23. The winter is on by itself from 1 December to 15 January; it can be switched off in the
settings and comes back the next winter.

- Snow falls on every board. The full rules hold **only in a game against the bot**; puzzles, traps and the review have
  only falling snow.
- At the start of a game all squares and pieces are in snow; a piece that moves shakes it off. Under a piece that stops
  the snow is cleared, along the edges of its square it stays.
- An empty square begins to be covered again after 5 moves and is all white after 7. A piece that was not touched begins
  to be covered after 8 moves and is after 10. A move is a pair: White's and Black's.
- **The prints are uneven** (the owner's wish of 2026-12-24; they looked like round tokens, all the same): torn edges, lumps of
  snow, another shape on every square. On an empty square the trace is calmer, so that nobody takes it for a piece.
- The snow follows from the moves of the game, not from a timer: a take-back and a continued game give the same picture.
  This logic is a file of its own with its own tests (`src/core/snow.ts`).
- **Easy to read before beautiful**: white pieces do not melt into the snow, light and dark squares differ, targets, last move and
  check are seen, a piece in snow is still known.
- Sounds made in code like the others: a crunch when a piece steps on a snowy square; bells, very quiet, once in 1 to 3
  minutes while a board is on the screen. The bells have a switch of their own; the switch of all sounds holds for both.
- The phone must not get hot: nothing moves while the app is put aside, and the system's "less motion" is respected.

### M15: the 3D board

The owner's task of 2026-12-23.

- A button on the screen of the game changes between the usual board and the one in 3D; the usual one is the default.
- A move is two taps: the piece, then the square. One finger turns the camera, two fingers bring it nearer, a button
  puts it back. The place of the camera is remembered.
- The 3D pieces of M12, and "Механизм" on the StormTrack piece. The real count of captures stays with M13.
- Legal moves, the last move, a check and the choice of a promotion are seen.
- The winter works here too, by the same rules.
- Without WebGL the usual board stays.
- A move ahead (M11, in the game of one minute) works here too: the owner, 2026-12-24. It is built when M11 and M15 meet; what
  it takes is in `docs/DECISIONS.md`, "The 3D board".
- Our own renderer is extended; no heavy 3D library without the owner's word. Everything new is loaded on demand; the
  start-up scripts stay within 130 kB, the precache may grow to 1,500 KiB.

### 16 new traps

**How they were chosen.** 336,297 blitz, rapid and classical games of 1 November 2026 from the open
Lichess database (CC0) with at least one player rated **800 to 1200**: the first 900 MB of 30.9 GB.
The owner is about 435 on chess.com, and Lichess ratings are higher; the first count, for 400 to 900,
did not allow for that. Names were not kept, no game goes into the repository. Counted by position,
for the moves of these players only. The match with the owner's opponents is still approximate.

**Each batch of eight has six frequent traps and two beautiful ones** (owner, 2026-12-23). The
beautiful ones are rare, and the app says so on the page of the trap: "Красивая, но редкая".

"Falls": of the players who reached the position, how many made the mistake. "Correct play": the
evaluation for the trap's side when the opponent does not fall for it. "After": the evaluation
after the mistake. Stockfish 19.0.1, full network, 2,000,000 nodes; the label by the rule of
`scripts/verify.ts`.

| # | Trap | Side | Falls | Per 10,000 games | Correct play | After | Label |
| --- | --- | --- | --- | --- | --- | --- | --- |
| | **T1, frequent** | | | | | | |
| 1 | Early queen on f3: ...Nd4 hits f3 and c2. 1.e4 e5 2.Bc4 Nc6 3.Qf3 Nf6 4.g4? Nd4; also 4.Nh3, and by 2.Qh5 | Black | 31% of 1,396; 23% of 1,146 | 20.5 | +0.24 | +4.66 | solid |
| 2 | 1.e4 e5 2.d4 Nc6 3.d5 Nd4? 4.c3, the knight has no way out | White | 49% of 879 | 12.7 | +0.70 | +6.39 | solid |
| 3 | Italian: 3...Bc5 4.Ng5? Qxg5; also 3...d6 | Black | 6% of 6,638 | 12.5 | -0.22 | +6.98 | solid |
| 4 | 1.e4 d5 2.Nf3 dxe4 3.Ne5 f6? 4.Qh5+ | White | 23% of 900 | 6.2 | -1.33 | +4.01 | dubious |
| 5 | 1.e4 e5 2.d4 f6 3.dxe5 fxe5? 4.Qh5+ | White | 186 of 203 | 5.5 | +1.65 | +8.13 | solid |
| 6 | Alekhine: 1.e4 Nf6 2.e5 Ne4? 3.d3 Nc5 4.d4 Ne4? 5.f3 | White | 22% of 674, then 8 of 17 | 4.4, then 0.2 | +1.36 | +6.43 | solid |
| | **T1, beautiful** | | | | | | |
| 7 | Tennison Gambit: 1.e4 d5 2.Nf3 dxe4 3.Ng5 Nf6 4.d3 exd3 5.Bxd3 h6? 6.Nxf7 Kxf7 7.Bg6+ and the queen | White | 15 of 64 | 0.4 | -1.02 | +4.00 | dubious |
| 8 | From's Gambit: 1.f4 e5 2.fxe5 d6 3.exd6 Bxd6 4.Nc3? Qh4+ 5.g3 Qxg3+ 6.hxg3 Bxg3#, a queen sacrifice | Black | 2 of 8 | 0.1 | -0.41 | mate in 3 | solid |
| | **T2, frequent** | | | | | | |
| 9 | Four Knights, Scotch: 4.d4 Nxd4 5.Nxd4 exd4 6.Qxd4 b6? 7.e5 | White | 18% of 600 | 3.3 | +1.22 | +3.61 | solid |
| 10 | Vienna: 2...Bc5 3.Nf3 Qf6? 4.Nd5 | White | 12% of 820 | 2.8 | +0.26 | +3.35 | solid |
| 11 | Petrov: 3.Bc4 Nxe4 4.Nxe5 Bc5? 5.Bxf7+; also 4...d6, 4...Qh4 | White | 18% of 495 | 2.7 | -0.44 | +4.02 | risky |
| 12 | Scotch: 4...Nxd4 5.Qxd4 Nf6 6.e5 Nh5? 7.g4 | White | 34% of 265 | 2.7 | +2.44 | +5.88 | solid |
| 13 | Scandinavian: 3.Nc3 Qc6? 4.Bb5 | White | 1% of 6,815 | 2.6 | +0.64 | +7.91 | solid |
| 14 | Centre Game: 3.Qxd4 Nc6 4.Qc3? Bb4 | Black | 5% of 1,854 | 2.6 | +0.08 | +7.51 | solid |
| | **T2, beautiful** | | | | | | |
| 15 | Modern Defence: 1.e4 g6 2.d4 Bg7 3.Nf3 d6 4.Bc4 Nd7? 5.Bxf7+ Kxf7 6.Ng5+: the king runs into mate or the queen is trapped | White | 5 of 101 | 0.1 | +0.43 | +6.48 | solid |
| 16 | Greco: 4.c3 Nf6 5.d4 exd4 6.cxd4 Bb4+ 7.Nc3 Nxe4 8.O-O Nxc3 9.bxc3 Bxc3? 10.Ba3, two pawns and a rook for the attack | White | 14 of 14 | 0.4 | +0.10 | +2.87 | solid |

**What changed against the count for 400 to 900** (first number: old "per 10,000 games"):

| Trap | Was | Now | |
| --- | --- | --- | --- |
| 2.Qh5 g6 (old 1) | 74 | 17 | out: Scholar's Mate, its missing moves go into the old files |
| 2.Bc4 Bc5 3.Qh5 (old 3) | 24 | 7 | out: the same |
| 2.Bc4 Qh4 3.g3 (old 7) | 10 | 2.6 | out: the more frequent of its two ways is dubious (-3.47) |
| Petrov 4.f3 (old 12) | 5 | 0.7 | out: hardly happens |
| Philidor 3...Bg4 (old 16) | 1 | 0.8 | out: hardly happens |
| Four Knights 6...b6 | not found | 3.3 | in, frequent |
| Tennison, From, Modern, Greco | not counted, or 0 to 1 game | 0.1 to 0.4 | in, beautiful |
| ...Nd4 against Qf3 | 30 | 20.5 | now first |
| 3.d5 Nd4 | 11 | 12.7 | up to second |
| 4.Ng5 Qxg5 | 16 | 12.5 | falls 6% instead of 13% |
| 3.Ne5 f6 | 6 | 6.2 | same, moved to T1 |
| 2...f6 | 5 | 5.5 | same, moved to T1 |
| Alekhine 2...Ne4 | 10 | 4.4 | rarer |
| Vienna 3...Qf6 | 7 | 2.8 | rarer |
| Petrov 3.Bc4 | 7 | 2.7 | rarer, moved to T2 |
| Scotch, Scandinavian, Centre Game | 2 each | 2.7, 2.6, 2.6 | about the same |

- Stronger players fall for many of these traps two to four times less often. "Frequent" in T2 means
  about one game in 3,500.
- Left out although it is more frequent than T2: Petrov 3.Bc4 h6 4.Nxe5 (4.2). It wins only a pawn.
- **New lines for the old files, with T1** (texts are read by the owner as well). `scholars-mate`:
  2.Qh5 Bc5 3.Qxe5+ (3.5 per 10,000 games); 2.Qh5 d6 3.Bc4 Nf6 4.Qxf7# (1.2); 2.Bc4 Bc5 3.Qh5 g6
  4.Qxe5+ (3.0), 3...Nf6 4.Qxf7# (1.1), 3...Nh6 4.d4 (2.7). The mirror errors join
  `scholars-mate-defence` where they are missing.
- Number 1 has one line in common with `scholars-mate-defence` (5.Qb3 Nd4); that line stays there.
- Checked now: the position before the mistake, after it, and after the refutation, for the first way
  of each trap. The full lines with `decline` and `sound`, the sources and `verified: true` come with
  the batch, so a label may still change; a trap that fails `verify` is replaced, not bent to fit.
- Number 3 is plain attention ("is the square defended?"), not a trick; it is here because it is common.
- **First step of T2, before any new trap: the lines of the traps load on demand** (owner, 2026-12-23). The start
  keeps only what the lists and the unlocking need (id, title, side, stage, order, batch, reliability); lines,
  texts and sources come when a trap is opened. Offline everything still works from the precache. **The limit
  of the start-up scripts stays 130 kB, it is not raised**; after T1 they are at 120.3 kB. That also holds for M11,
  which comes before T2. Tests: a trap page, Learn, a review and the bot practice offline after a fresh
  install; the size check. **Done on 2026-12-26** (102.1 kB before the new traps; `docs/DECISIONS.md`, "New traps, T2").
- Each batch: 8 trap files with texts in `docs/explanations/`, a review by a fresh context, then
  the owner reads. **Into `main` only after the owner's "ok".** The counting script joins `scripts/`
  with T1, so the numbers can be repeated. The CI workflows get the branch names `traps-*`.
- New traps go into the ladder by their stage. What is already open or learned must not close
  again; a test covers it. The collection counts to 40, then 48.

Checklist for each batch: read the texts; play every trap in Learn; the traps opened before are
still open; one trap against the bot.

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
