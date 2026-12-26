# QA checklist: M8c in a short form, three basic endings

Preview URL: https://storm0090.github.io/chess-trainer/preview/m8c/

"Ещё", "Диагностика" must show "Сборка" `m8c @`. A branch from `main` (0.13.0). The preview has a database of its own. The format of the progress file does not
change (12): nothing about the endings is stored.

## Results

| Check | Status | Date | Notes |
| --- | --- | --- | --- |
| Automatic tests | see `docs/PROGRESS.md` | | The tables against chess.js and the published numbers; every way to lose the win; all three endings played to the end in the browser |
| Looked at on a phone-sized screen on the desktop | Done | 2026-12-26 | In winter, the usual and the 3D board |
| Samsung S24 Ultra, Chrome | Passed | 2026-12-26 | Build 1db3dd0 or the one before it, which differs in one advice text (the owner found the error) |
| iPad Pro (M5), Safari | Waiting | | |

## A. Samsung S24 Ultra, Chrome

| # | Step | Expected |
| --- | --- | --- |
| A1 | "Задачи", "Простые окончания". | Three cards: "Мат ферзём", "Мат ладьёй", "Проведение пешки". |
| A2 | Open each of them. | A position in about a second or faster. Above the board: how many moves the fastest way takes. |
| A3 | Read "Как это делать" under each board. | **Is every sentence clear?** |
| A4 | "Мат ферзём": give mate by yourself. | Black answers in half a second. At the end: your moves and the fastest way. |
| A5 | Put the queen next to the black king, away from your own. | "Победа упущена" and the reason. "Вернуть ход" takes only that move back, and you play on. |
| A6 | Try to make a stalemate. | "Пат: чёрным некуда ходить, а шаха нет." |
| A7 | "Мат ладьёй": mate with hints. | First the piece, then the arrow. At the end the hints and take-backs are counted. **Is the mate with the rook too hard without them?** |
| A8 | "Проведение пешки": play it until the pawn is a queen; then once make a wrong move on purpose. | The choice of the piece appears. After the wrong move: the black king now stops the pawn. |
| A9 | "Другая позиция" several times; after an end "Эта же позиция сначала". | Always another position; the second button gives the same one. |
| A10 | "3D" on one of them. | The pieces stand as on the usual board, moves work. |
| A11 | Flight mode, open the preview again, one ending. | It works, the chess engine is not needed. |
| A12 | "Игра с ботом": one short game. | As before: the list of moves has moved to a file of its own. |

## B. iPad Pro (M5), Safari

A1 to A8, A10.
