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
| M8b batch 5 texts | `m8b` | reviewed by a fresh context, corrected (`115e3af`); waits for the owner's read-through |
| M8c basic mates, pawn endgames | none | on hold until the owner decides |

## Next

Steps 1 to 3 of the path (`docs/PLAN.md`) are done: the storage fix, the owner's pass, `m4` to
`m7` in `main`. Open from step 3: the owner has not yet said whether
the root opens the real M3 progress (diagnostics: `chess-trainer`, version 4 since M8a).

Step 4, M8a, is done: reviewed, fixed, passed with the owner's real chess.com files, in `main`. The
site root serves M8a. Two points for own games wait in `docs/PENDING.md` (opponents with one game
in the choice of the name; bullet games).

Now: step 5, M8b (batch 5). The review by a fresh context is done and its findings are fixed; the
owner reads `docs/explanations/batch-5.md` and the two corrected "idea" sentences (see
`docs/PENDING.md`); merge only after the owner's "ok". Then step 6, the release APK (the owner's
key and secrets).

Not read by the owner: the texts of batches 2, 3 and 4 (in `main`) and 5 (on `m8b`).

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

## Working notes

- Every stage closes with: typecheck, unit tests, e2e (phone screen, offline), `verify:check`,
  `check:privacy`, size budget, a QA file. An independent review by a fresh context only for
  logic where a mistake is silent or costly: streak and FSRS, data migrations, notifications,
  the bot, trap texts.
- Explanation texts: `docs/explanations/batch-N.md` is the reviewed text;
  `npm run explain:apply` copies it into the trap files; one commit per batch.
- Engine runs: only changed positions, with the FEN cache.
