# QA checklist: M9a, start of the engine

Preview URL: https://storm0090.github.io/chess-trainer/preview/m9a/

A branch from `main` (0.10.0), without the game review of M9. The preview has a database of its own.
"Ещё", "Диагностика" must show "Сборка" `m9a @`.

## Results

| Check | Status | Date | Notes |
| --- | --- | --- | --- |
| Automatic tests | see `docs/PROGRESS.md` | | Silent and failing workers, in unit tests and in Chromium; offline |
| Update from 0.10.0, then offline (Chromium on the desktop) | Passed | 2026-12-23 | The engine came from the cache made by 0.10.0 |
| Samsung S24 Ultra, Chrome, the preview | Waiting | | |
| APK | Waiting | | With the signed APK 0.11.0; until then only its contents are checked |
| iPad Pro (M5), Safari | Waiting | | |

## Samsung S24 Ultra, Chrome

| Step | What to do | Expected |
| --- | --- | --- |
| 1 | Open the preview, wait for "Приложение готово к работе без интернета.", reload. Start a game with the bot. | The bot answers as before. |
| 2 | "Ещё", "Диагностика", "Запустить тест движка". | "Движок работает.", "Осечки движка: не было". |
| 3 | Aeroplane mode on. Close the tab, open the preview again, start a game. | The bot answers. |
| 4 | Aeroplane mode off. | If "Осечки движка" ever shows a number, send the report ("Скопировать отчёт"). |

A bad start cannot be made by hand on the phone; the automatic tests do that.

## iPad Pro (M5), Safari

Steps 1 to 3.
