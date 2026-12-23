# Chess Trainer

Learn chess opening traps and basic tactics in five minutes a day.
A phone-first PWA for beginner-level players. The UI is in Russian.

**Status:** early development. Stage M3 is done: 32 verified opening traps with a View mode, a
Learn mode with hints and a backward chain; progress is saved on the device, learned traps
come back in spaced reviews, and the progress file can be exported and imported.
Stages M4 to M8a are done too: puzzles from the Lichess database (CC0) in nine themes with an
entry test that sets the level; a daily session, a soft streak and a calendar reminder; a bot
with 13 calibrated levels and trap practice against it. From M7 the same code is also an
Android app (Capacitor): a debug APK is built in GitHub Actions on every stage branch.
M8a adds exercises made from the player's own games (PGN, on the device only).
M9 adds the review of a game: a report with accuracy and badges, and a walk through the moves.
The plan is in [docs/PLAN.md](docs/PLAN.md).

## Stack

TypeScript, Vite, Preact, [chess.js](https://github.com/jhlywa/chess.js),
[chessground](https://github.com/lichess-org/chessground),
[Stockfish.js](https://github.com/nmrugg/stockfish.js) (lite, single-threaded, in a Web Worker),
vite-plugin-pwa. Deployed to GitHub Pages.

## Development

Requires Node.js 24.

```bash
npm ci
npm run dev
```

Other commands: `npm run build`, `npm run typecheck`, `npm test`.

Smoke test in a phone-sized browser (once: `npx playwright install --only-shell chromium`):
`npm run build`, then `npm run test:e2e`.

## License

GPL-3.0-or-later. See [LICENSE](LICENSE) and [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
