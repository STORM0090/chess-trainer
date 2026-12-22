# QA checklist: M8a, exercises from your own games

Preview URL: https://storm0090.github.io/chess-trainer/preview/m8a/
Debug APK: Actions, "Android debug APK", the latest run on branch `m8a`.

Built in autonomous mode; passed by the owner with real chess.com files on 2026-12-22. The tests
use made-up games: real games are personal data and stay with the owner.

## Results

| Check | Status | Date | Notes |
| --- | --- | --- | --- |
| Android emulator (section A) | Passed | 2026-12-22 | The owner's pass: A2 to A17. A13 (offline) only in part. |
| Real chess.com files | Passed | 2026-12-22 | 22 games, in the emulator: all read, the right name chosen, 23 exercises, no duplicates when a file is imported again, no errors in the console. In all 23 the best move is the one full Stockfish gives. |
| Samsung S24 Ultra, Chrome, the preview | Passed | 2026-12-22 | 3, 3 and 16 games in 17, 13 and 62 seconds (about 4 seconds a game). The phone did not get warm, the screen stayed on. |
| Windows (section B) | Not reported | | |

"Ещё", "Диагностика" must show "Версия" 0.9.0 and "Сборка" `m8a @`.

## Independent review (2026-12-20)

A fresh context read only the diff from `m7` to `m8a`: 16 findings, all fixed the same day on
`m8a`. Each fix has a test; the tests use the shape of a chess.com export (the whole tag block,
`[%clk]`, "1... e5", BOM, Windows line ends) with made-up names and games.

| # | Severity | Finding | Fix |
| --- | --- | --- | --- |
| 1 | high | Only the first 20 games of a file were ever read, without a word | All are read, the newest first, 20 per run, then "Разобрать следующие" |
| 2 | high | Leaving the screen or an engine failure lost everything found | Saved after every game; "Остановить"; a run goes on after a failure; the screen stays on |
| 3 | medium | Importing an older progress file wiped the exercises and left their cards behind | They stay; the screen says what happens to them; orphan cards are dropped |
| 4 | medium | No name common to all games: one colour for all, so the opponent's mistakes became exercises | The most frequent names, in any letter case; games without the chosen name are left out |
| 5 | medium | With two names White was chosen in advance | Nothing is chosen when it is not clear |
| 6 | medium | Some solutions were not justified (3 of 51 at 1M nodes) | A second search with 400,000 nodes has to agree: 0 of 36 on the same 40 games |
| 7 | medium | A big file froze the screen for seconds | Read in slices with "Читаю партии: …" |
| 8 | medium | A crafted progress file passed the check and broke a screen | Every position of an exercise is checked, ids are looked up safely |
| 9 | low | With one exercise "Следующая задача" said there were none | "Других упражнений пока нет." |
| 10 | low | Own exercises could take both review places of a session | One, when a failed puzzle is due too |
| 11 | low | No size limit, minutes on long blank runs, no message for an unreadable file | 10 MB limit, reading line by line, messages |
| 12 | low | Own exercises counted as solved puzzles | Not counted |
| 13 | low | A removed exercise came back with the next import | It stays out until "Удалить все" |
| 14 | low | The limit of 5000 was checked on import only, so an export could be unreadable | Checked when adding |
| 15 | low | Rare shapes of PGN lost games | No blank line between games, games without tags, brackets and blank lines in comments, quotes in tags |
| 16 | low | A screen reader read out every move of the progress | Only the game number |

Found while testing the fixes and fixed too: an address that changed in the moment the app
starts was ignored, and the old screen stayed.

Also checked with the real builds of M7 and M8a on one database: M8a, M7 (read-only, saves a
file), back into M8a: exercises, cards and removed ids come back unchanged.

**Not checked:** the import without a network from start to end (A13); a file with hundreds of
games on the phone; the APK. The fixes themselves were not reviewed by a second fresh context.

## A. Samsung S24 Ultra

| # | Step | Expected |
| --- | --- | --- |
| A1 | On chess.com open your game archive and download a few games as PGN (one file with several games is fine). | A `.pgn` file in Downloads. Please note where chess.com puts the download button on the phone; the hint in the app describes the desktop site. |
| A2 | In the app: "Ещё", "Мои партии". | "Упражнений пока нет.", a text box and the buttons "Прочитать" and "Выбрать файл". Below: a line that games are analysed on the device and only positions are kept. |
| A3 | "Выбрать файл", choose the PGN file. | "Читаю партии: …" for a big file, then "Партий прочитано: N." The names from the file with the number of games. Yours is chosen already when it is in most of the games; with one game, or one opponent, nothing is chosen and "Найти ошибки" waits for you. |
| A4 | Check the name, press "Найти ошибки". | "Партия 1 из 20." and the moves counting up; "Остановить" below. The newest 20 games come first. The screen should not go off by itself. A game takes 2 to 10 seconds on a desktop, **not measured on the phone**: please note the time for 20. Then "Партий просмотрено: 20. Новых упражнений: K." |
| A5 | Look at the count. | A handful of exercises per ten games is normal: only positions with one clearly best move that you missed are taken, and none where the game was already lost or won anyway. Zero is possible. |
| A6 | Press "Решать". | "Из ваших партий", your side, "Найдите лучший ход." The opponent's move is played first, as in the game; then it is your move. |
| A7 | Solve it (or use hints). | The verdict, "В партии вы сыграли …", "Следующая задача", "Убрать это упражнение". |
| A8 | Check a few solutions with your own eyes. | The move the app wants should be clearly better than what you played. The engine looks only briefly: if a solution looks wrong, please write down the position; "Убрать это упражнение" removes it. |
| A9 | Open "Сегодня", start the session. | Among the first items one is "Позиция из вашей партии." (two when no failed puzzle is due). A failed one comes back the next day, a solved one later. |
| A10 | Import the same file again. | "Новых упражнений: 0. Уже были в списке: K." |
| A11 | "Ещё", "Данные", "Сохранить файл"; open the file in a text viewer and search for your chess.com name. | Not there. The file has positions (FEN) and moves only. |
| A12 | "Мои партии", "Удалить все упражнения", "Да, удалить все". | "Упражнений пока нет." They are gone from the session too. The same games can be imported again after this. |
| A13 | Airplane mode on, import a game. | Works offline once the engine was used online (the APK always works offline). |
| A14 | During a run press "Остановить"; then "Разобрать следующие". | The count of the games done, what was found is in the list; the run goes on with the next game. |
| A15 | Start a run, leave the screen after two or three games, come back. | The exercises of the finished games are there. The rest of the file has to be opened again (the app does not keep it): the known positions are not added twice. |
| A16 | Solve one, press "Убрать это упражнение", import the same file again. | "Убраны вами раньше: 1.": it does not come back. |
| A17 | "Ещё", "Данные": load a progress file saved from the root (M7). | "Файл сделан без упражнений из ваших партий. Те, что есть на устройстве (N), останутся." After the import they are still there. So the order of this step and the PGN import does not matter. |

### What to judge by feel

- Are the exercises positions you recognise as "yes, I should have seen that"?
- Are 20 games per run right? Is the waiting bearable on the phone?
- Should the app also keep which opening the position came from (it keeps nothing now)?

## B. Windows

| # | Step | Expected |
| --- | --- | --- |
| B1 | Download a month of games from chess.com as one PGN file and import it. | All games are read; the newest 20 are analysed; then "Осталось партий: …" and "Разобрать следующие: 20". |
| B2 | Paste the text of one game into the box, "Прочитать". | The same flow. |
