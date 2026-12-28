# Progress

**Start here after a limit reset or a new session.** The path is in `docs/PLAN.md`, "Path after
the return"; things only the owner decides are in `docs/PENDING.md`; the hand-over of the
autonomous mode is `docs/RETURN.md`.

Since 2026-11-17 the work is step by step again: every stage ends with a stop and the owner's
"ok", `main` only after the owner's checklist. Branches build on each other (`m5` from `m4`,
and so on); a fix goes on the earliest branch with the problem and is merged forward.

## State

| Stage | Branch | State |
| --- | --- | --- |
| M4 puzzles, entry test, batch 1 texts | `m4` | merged into `main`, `v0.5.0-m4` (2026-11-27) |
| M5 daily session, streak, settings, `.ics`, FSRS for puzzles, batch 2 | `m5` | merged into `main`, `v0.6.0-m5` (2026-11-27) |
| M6 bot ladder, trap practice, ШВУ checklist, batch 3 | `m6` | merged into `main`, `v0.7.0-m6` (2026-11-27) |
| M7 Capacitor, APK workflows, notifications, license texts, batch 4 | `m7` | merged into `main`, `v0.8.0-m7` (2026-12-20) |
| M8a exercises from own games (PGN) | `m8a` | merged into `main`, `v0.9.0-m8a` (2026-12-22) |
| M8b batch 5 texts | `m8b` | merged into `main` (2026-12-22), no tag: the version is still 0.9.0 |
| Release APK | tag `v0.9.0` | published and installed on the S24 (2026-12-23) |
| M10 sounds, vibration, drag | `m10` | passed on the S24 in the second pass, merged into `main`, `v0.10.0` (2026-12-23), installed over 0.9.0 with the progress kept; iPad and Windows not checked |
| M9 game review | `m9` | passed on the S24, merged into `main`, `v0.11.0` (2026-12-23); iPad and Windows not checked |
| Start of the engine: causes, second start | `m9a` | passed on the S24, merged into `main` after `m9`, `v0.11.0` (2026-12-23); iPad not checked |
| Two faults found by the tests after the merge: buttons that jumped when the engine got ready; a report that stayed "8 из 9" | `m9b` | fixed and tested, merged into `main` on the owner's word, `v0.11.0` (2026-12-23) |
| Traps T1: eight new traps, new lines of Scholar's Mate | `traps-1` | read and passed on the S24, merged into `main` (2026-12-23), `v0.12.0` (2026-12-25); iPad not checked |
| M11 clocks, take-back, hints, premove | `m11` | passed on the S24, merged into `main` (2026-12-24), `v0.12.0` (2026-12-25); iPad not checked |
| M12 styles, M13 StormTrack: the visual part | `m12` | made in a parallel chat; passed on the S24 on 2026-12-23. Then, on the owner's word: only the look "Механизм" stays, the style "Реалистичный" is gone. Merged into `main` after `m11` (2026-12-24), `v0.12.0` (2026-12-25); iPad and Windows not checked. The format of the progress file is 9 |
| M14 winter mode | `m14` from `m12` | parallel chat. Built and reviewed by a fresh context on 2026-12-23; on 2026-12-24, on the owner's word, uneven prints with lumps of snow, reviewed again. Passed on the S24 as a part of M15, merged into `main` after `m12` (2026-12-24), `v0.12.0` (2026-12-25); iPad and Windows not checked. The format of the progress file is 10 |
| M15 3D board | `m15` from `m14` | parallel chat. Built and reviewed by a fresh context on 2026-12-23, uneven prints on 2026-12-24, reviewed again; passed on the S24 (2026-12-24). At the merge the move ahead came to the 3D board. Merged into `main` after `m14` (2026-12-24), `v0.12.0` (2026-12-25) on the owner's word after the list of checks for the site root; iPad and Windows not checked. The format of the progress file is 11 |
| M13 StormTrack counts | `m13` from `main` | passed on the S24 (on the preview of `traps-2`), merged into `main` (2026-12-26), `v0.13.0` (2026-12-26); iPad and Windows not checked. The format of the progress file is 12 |
| Traps T2: lines on demand, eight new traps | `traps-2` from `m13` | texts read and passed on the S24, merged into `main` after `m13` (2026-12-26), `v0.13.0` (2026-12-26); iPad and Windows not checked |
| M8c in a short form: queen mate, rook mate, a pawn to promotion | `m8c` | passed on the S24, merged into `main` (2026-12-26), no release yet; iPad and Windows not checked. The size limits are not raised |
| Chess 2, stage 1: the prototype of the duel | `chess2` | parallel chat. Built on 2026-12-24, the owner's ok is for this stage only. **Waits for the owner's ten games on the S24** (`docs/QA/CHESS2-1.md`); not to be merged, no release, stage 2 needs its own ok. The progress file is untouched, its format stays 11 |
| Chess 2, stage 2: the big sea map | `chess2` | parallel chat. Built on 2026-12-24 in four parts (map and fog; fleet, pirates, coins; pieces and armies; the kraken), the owner's ok is for this stage only. The same day, on the owner's word: short sight, and a scout that is seen while it watches. The owner played it: too far from chess, see part 2 of the new direction below. The other six trumps are only described. Not to be merged, no release. The progress file is untouched |
| Chess 2, new direction, part 1: the showcase in 3D | `chess2` | parallel chat. Built on 2026-12-25 on the owner's word of 2026-12-24: an 8×8 piece of the sea map in 3D with three looks, `#/chess2/3d` (`docs/QA/CHESS2-3D.md`). The owner chose "Кабинет" on 2026-12-25 |
| Chess 2, new direction, part 2: rules closer to chess | `chess2` | parallel chat. Built on 2026-12-25 on the same word: the chess set and a frigate, pawns, up to three of six variations, no coins; the variations in 3D on the showcase. **Waits for the owner's battles on the S24** (`docs/QA/CHESS2-4.md`, which takes the place of `CHESS2-2.md`). Not to be merged, no release. The progress file is untouched |
| Chess 2, the whole sea map in 3D | `chess2` | parallel chat. Built on 2026-12-25 on the owner's word of the same day: the look "Кабинет", every cell in reach, an animation for every order and ability, sight 3 for knights, petrels and sirens. The flat map stayed behind a button until the 3D one was accepted. The same day, on the owner's word: the fog is a haze through which the land shows, the first camera is closer. The owner's checks on the S24 passed on 2026-12-26 (`docs/QA/CHESS2-5.md`). The same day, on the owner's word: every piece but the pawn sees three cells, a long move ends where an unseen enemy comes into sight, no marks beyond a mountain in the haze. **The owner accepted the 3D map on 2026-12-26**; the flat one is gone. Not to be merged, no release. The progress file is untouched |
| Chess 2, stage 3: the lever and the look | `chess2` | parallel chat. Built on 2026-12-26 on the owner's word of the same day, with `main` (M13, T2) taken in first: a haze that opens in a round front, a message when 3D does not start, the name "Chess 2", its colours and first page. The lever under the own king and the shield in "Ещё" were removed the same day on the owner's word. **The rest waits for the owner's check on the S24** (`docs/QA/CHESS2-6.md`, parts C and D). Not to be merged, no release, the next stage needs its own ok. The progress file is untouched |
| Chess 2, the turned board: the way in | `chess2` | parallel chat. The prototype was accepted on the S24 on 2026-12-26 (45 pictures a second, 43 while turning, `docs/QA/CHESS2-7.md`). The same day, on the owner's word: `main` (v0.13.0, M8c) taken in, the scene built into the game with the bot after a loss, for the flat and the 3D board, a card in "Ещё" with a short turn after the first find, the lever, the shield and the page of the prototype removed. **Waits for the owner's check on the S24** (`docs/QA/CHESS2-8.md`). In the preview only, not to be merged, no release, the seven levels need their own ok |
| Chess 2, the seven levels: the plan | `chess2` | parallel chat. `docs/CHESS2-LEVELS.md`, in Russian, written on 2026-12-27 on the owner's word: seven maps from 12×15 to 20×25, one new rule and one trump of the bot for each, camps, coins, music, what is there in the code and what is not, the order of the stages, nine questions. The numbers come from a rough model outside the repository. Accepted by the owner on 2026-12-27 with all proposals and two reservations: coins and camps are looked at again after the owner has played levels 1 and 2; CC0 models may be downloaded |
| Chess 2, the campaign, stage 1: level 1 | `chess2` | parallel chat. Built on 2026-12-27 on the owner's word of the same day: maps of any size, the page of the campaign, level 1 "Тихая бухта" with the young kraken, `npm run chess2:levels`. The Captain wins 94.5 % there, as planned. Big battle and duel as before. **Passed on the S24 on 2026-12-28**: fun, smooth, never below 30 pictures a second, won in round 15 after 8 minutes (`docs/QA/CHESS2-9.md`). In the preview only, not to be merged, no release. The progress file is untouched |
| Chess 2, the campaign, stage 2: music and cartoon sounds | `chess2` | parallel chat. Built on 2026-12-28 on the owner's word of the same day, after two corrections: a held castle is told in turns in a row, and every piece has a top of its own, so White is told apart from above. Music computed from notes in three moods, a motif for the kraken, chattering teeth, a whistle for the taken, a toy trumpet, a switch under the map. **Waits for the owner's ears on the S24** (`docs/QA/CHESS2-10.md`). In the preview only, not to be merged, no release; stage 3 (level 2) needs its own ok. The progress file is untouched |
| The launch intro, stages 0 and 1 | `intro` from `chess2` | parallel chat, a worktree of its own. Stage 1 built on 2026-12-28 (`docs/QA/INTRO-1.md`), **turned down by the owner the same day**: weak, not what the model does. Its stage 2 is not to be started; the page `#/intro` of the preview still shows it |
| The launch intro, second direction: preparation | `intro` | Ordered by the owner on 2026-12-28 (`docs/INTRO.md`): structure and rhythm of the model literally, one picture that never ends, no big titles, no hint at Chess 2, a small quiet logo. Built the same day: storyboard with the points of entry, five ways compared, the room "I hate chess" and the passage into the horde in full quality, the rook and the sea as sketches, a draft of the sound, prompts for an image generator. The files were sent to the owner; nothing of it is in the app or in the preview. **Waits for the owner** (`docs/QA/INTRO-2.md`). Nothing goes into `chess2` or `main`, no release |

## Next

Steps 1 to 3 of the path (`docs/PLAN.md`) are done: the storage fix, the owner's pass, `m4` to
`m7` in `main`. Open from step 3: the owner has not yet said whether
the root opens the real M3 progress (diagnostics: `chess-trainer`, version 4 since M8a).

Step 4, M8a, is done: reviewed, fixed, passed with the owner's real chess.com files, in `main`. The
site root serves M8a and M8b. Two points for own games wait in `docs/PENDING.md` (opponents with one game
in the choice of the name; bullet games).

Step 5, M8b (batch 5), is done: reviewed by a fresh context, corrected, read by the owner, in
`main`.

Step 6, the release APK: `v0.9.0` is published (2026-12-23), signed with the owner's key; the owner
installed it on the S24, everything works. `v0.10.0` (M10) went over it without losing the progress.

Step 7, M9 with the protection of the engine start (`m9a`), passed on the S24 and is in `main`.
**CI of `main` failed (run 51350317760): a real fault of the app since M8a; a second one, of M9, came up in the local
run. Both were fixed on `m9b` and are in `main`. The tag `v0.11.0` follows a green CI. Next: the owner installs the APK
0.11.0 over 0.10.0; then T1, then M11** (the owner's order of 2026-12-23; `docs/PLAN.md`, "Stages after the first release"). The time of a review on the S24 (step A4 of `docs/QA/M9.md`) was not
reported; if it is ever over 30 s for 40 moves: 100,000 nodes, `REVIEW_NODES` in `src/core/review.ts`.

Step 8, T1, is in `main` (2026-12-23), no tag: the traps go into the APK together with M11. Step 9: M11 passed on the S24 and
is in `main` (2026-12-24). 386 unit tests, 40 browser tests; start-up scripts 120.8 of 130 kB, precache
952 of 1200 KiB. Step 10, the owner's order of 2026-12-24: `m12`, `m14` and
`m15` into `main`, one after the other, each with `main` taken in and green checks; done on 2026-12-24. 573 unit tests; start-up
scripts 124.6 of 130 kB, precache 1151 of 1200 KiB. The owner released it as
`v0.12.0` on 2026-12-25. The owner installed the APK 0.12.0 over 0.11.0 on 2026-12-26: everything works.

Step 11, on the owner's "ok" of 2026-12-26: M13, then T2, each on its own branch. **Before a merge into `main` the owner gets a checklist for the
phone; a release only on the owner's word.** M13 is built on `m13`: 592 unit tests, reviewed by a fresh context (two faults with two open tabs, fixed), start-up scripts 125.5 of 130 kB, precache 1165 of 1200 KiB.
T2 is built on `traps-2`, which goes on from `m13` (both change `PlayScreen.tsx`): 595 unit tests, 48 traps, start-up scripts 102.5 of 130 kB,
precache 1168 of 1200 KiB. The owner passed both on the S24 on 2026-12-26; `m13`, then `traps-2` went into `main`.
The owner released them as `v0.13.0` on 2026-12-26. M8c in a short form is built on `m8c`: 607 unit tests, start-up scripts 104.5 of 130 kB,
precache 1184 of 1200 KiB. The owner passed it on the S24 on 2026-12-26 and had it merged into `main`.
**No release until the owner says so. Next: the owner installs the APK 0.13.0 over 0.12.0 and decides on the next step.**

Not read by the owner: the texts of batches 2, 3 and 4 (in `main`).

## Log

- 2026-11-14 to 2026-11-17: autonomous mode, M4 to M8a and batch 5 (details in
  `docs/RETURN.md` and `docs/archive/PLAN-autonomous-mode.md`).
- 2026-11-17: the owner is back. `m8a` and `m8b` pushed. Check of the state: all previews and
  the site root share one IndexedDB database (the decision said otherwise). Path revised and
  approved; `docs/DECISIONS.md` shortened (M1b to M3 in `docs/archive/`).
- 2026-11-27: the owner's pass on the M7 preview; notifications fixed on `m7`; `m4` to `m6`
  merged into `main`.
- 2026-12-19: step 13 failed again; the real cause was `await` on the Capacitor plugin proxy
  (`docs/DECISIONS.md`, "Reminders after the owner's pass"). Fixed on `m7`, passed the same day.
- 2026-12-20: the morning reminder came (step 16). `m7` merged into `main`.
  Independent review of M8a: 16 findings, all fixed on `m8a` and merged into `m8b`.
- 2026-12-22: the owner's pass of M8a with real files (emulator and phone). `m8a` merged into
  `main`. Independent review of batch 5: texts 2, 11 and 15 reworded, source marks of 13 and 14
  corrected; the "idea" sentences of `owen-greco-mate` and `magnus-smith-trap` corrected.
  The owner read the texts and the two sentences; `m8b` merged into `main`.
  Plan of M9 (game review) approved with two changes; order: release APK, M9, M8c.
- 2026-12-23: the owner made the signing key and the secrets; `v0.9.0` is the first signed release,
  installed on the S24. `cross-spawn`, `tar`, `terser` updated in the lock file. Plan of M10 to M13 and
  of 16 traps written from the owner's wishes, with counts from the Lichess database and mockups.

  M10 (sounds, vibration, drag) passed on the S24 after a second pass and merged into `main`, `v0.10.0`.
  Additions to M9 approved: badges "excellent" and "good", game report, accuracy, seven badge sounds.

- 2026-12-23: APK 0.10.0 installed over 0.9.0, progress, sounds and vibration fine. M9 built on `m9`.
  Start of the engine protected on `m9a`. Both passed on the S24; `m9`, then `m9a` merged into `main`; the tests found two faults, fixed on
  `m9b` and merged; `v0.11.0`. The owner gave the visual part of M12 and M13 to a parallel chat.

- 2026-12-23: texts of T1 read, passed on the S24; `traps-1` merged into `main` without a release. M11 built on `m11`.
- 2026-12-24: `docs/CHESS2.md`, the design of a hidden mode, on the branch `chess2`; stage 1 of it, a prototype, built there.
- 2026-12-24: `m11`, `m12`, `m14`, `m15` merged into `main`, with the move ahead on the 3D board.
- 2026-12-25: `v0.12.0`: T1, M11, the visual part of M12 and M13, M14, M15.
- 2026-12-26: APK 0.12.0 installed over 0.11.0, everything works. M13 (StormTrack counts) and T2 (lines on demand, eight traps)
  built, passed on the S24 and merged into `main`; `v0.13.0` (2026-12-26).
- 2026-12-26: `main` taken into `chess2`; there the flat sea map went and the lever came (stage 3 of `docs/CHESS2.md`), then a prototype of another door, the turned board (section 14), and after the owner's ok that door in the game instead of the lever.
- 2026-12-26, later: the lever took long touches of a king who could move, so he did not castle. Now it is there only while the own king has no legal move.
- 2026-12-27: `docs/CHESS2-LEVELS.md`, the plan of the seven levels of Chess 2, on the branch `chess2`. Accepted the same day; stage 1 of it, the campaign with level 1, built there.
- 2026-12-28: level 1 of Chess 2 passed on the S24. Stage 2, music and cartoon sounds, built on `chess2`.
- 2026-12-28: the arms of the kraken are no longer drawn inside out; a test looks at the faces of every model of Chess 2.

## Working notes

- Every stage closes with: typecheck, unit tests, e2e (phone screen, offline), `verify:check`,
  `check:privacy`, size budget, a QA file. An independent review by a fresh context only for
  logic where a mistake is silent or costly: streak and FSRS, data migrations, notifications,
  the bot, trap texts.
- Explanation texts: `docs/explanations/batch-N.md` is the reviewed text;
  `npm run explain:apply` copies it into the trap files; one commit per batch.
- Engine runs: only changed positions, with the FEN cache.
