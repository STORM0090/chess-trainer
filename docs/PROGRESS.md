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
| M7 Capacitor, APK workflows, notifications, license texts, batch 4 | `m7` | owner's pass: ok, step 13 passed on 2026-12-19 with the third APK; step 16 open; not merged |
| M8a exercises from own games (PGN) | `m8a` | built, CI green; the independent review was never finished |
| M8b batch 5 texts | `m8b` | texts in the trap files (`af71039`), not reviewed |
| M8c basic mates, pawn endgames | none | on hold until the owner decides |

## Next

Step 1 of the path is done (2026-11-17): own database per preview, read-only mode for a newer
database, database name and version in the diagnostics, the test clock in previews only (fix on
`m4`, merged forward to `m8b`); fixtures of formats 3 to 5 from the real builds (on `m7`);
`npm audit` recorded.

The owner's pass (2026-11-27): steps 1 to 12, 14, 15 ok; step 13 (notifications) failed.
Fixed on `m7` (reminder state and plugin errors in the diagnostics, an offer after a met
norm), merged forward; step 13 to be repeated with the next debug APK. Step 16 pending.
`m4` to `m6` merged into `main` on the owner's word (2026-11-27, tags `v0.5.0-m4` to
`v0.7.0-m6`; batches 2 and 3 merged before the owner's read-through). Next: the owner checks
that the site root opens the real M3 progress; step 13 again with the new debug APK (`m7`);
step 16; then `m7` into `main`.

2026-12-19: step 13 failed again with the second APK. The real cause was in the app (`await` on
the Capacitor plugin proxy never ended, see `docs/DECISIONS.md`), fixed on `m7` and merged
forward. Step 13 passed the same day with the third APK. Next: step 16 (a reminder in the
morning), then `m7` into `main` on the owner's word.

## Log

- 2026-11-14 to 2026-11-17: autonomous mode, M4 to M8a and batch 5 (details in
  `docs/RETURN.md` and `docs/archive/PLAN-autonomous-mode.md`).
- 2026-11-17: the owner is back. `m8a` and `m8b` pushed. Check of the state: all previews and
  the site root share one IndexedDB database (the decision said otherwise). Path revised and
  approved; `docs/DECISIONS.md` shortened (M1b to M3 in `docs/archive/`).
- 2026-11-27: the owner's pass on the M7 preview; notifications fixed on `m7`; `m4` to `m6`
  merged into `main`.

## Working notes

- Every stage closes with: typecheck, unit tests, e2e (phone screen, offline), `verify:check`,
  `check:privacy`, size budget, a QA file. An independent review by a fresh context only for
  logic where a mistake is silent or costly: streak and FSRS, data migrations, notifications,
  the bot, trap texts.
- Explanation texts: `docs/explanations/batch-N.md` is the reviewed text;
  `npm run explain:apply` copies it into the trap files; one commit per batch.
- Engine runs: only changed positions, with the FEN cache.
