# QA checklist: M9a, start of the engine

Preview URL: https://storm0090.github.io/chess-trainer/preview/m9a/

A branch from `main` (0.10.0), without the game review of M9. The preview has a database of its own.
"Ещё", "Диагностика" must show "Сборка" `m9a @`.

## Results

| Check | Status | Date | Notes |
| --- | --- | --- | --- |
| Automatic tests | see `docs/PROGRESS.md` | | Silent and failing workers, in unit tests and in Chromium; offline |
| Update from 0.10.0, then offline (Chromium on the desktop) | Passed | 2026-12-23 | The engine came from the cache made by 0.10.0 |
| Samsung S24 Ultra, Chrome, the preview | Passed | 2026-12-23 | "Checked, all ok." |
| Samsung S24 Ultra, the signed APK 0.11.0 | Waiting | | |
| Steps 5 and 6 on the S24 (`m9b`) | Not reported | 2026-12-23 | The owner ordered the merge and the release; tested in Chromium |
| iPad Pro (M5), Safari | Waiting | | |

## Samsung S24 Ultra, Chrome

| Step | What to do | Expected |
| --- | --- | --- |
| 1 | Open the preview, wait for "Приложение готово к работе без интернета.", reload. Start a game with the bot. | The bot answers as before. |
| 2 | "Ещё", "Диагностика", "Запустить тест движка". | "Движок работает.", "Осечки движка: не было". |
| 3 | Aeroplane mode on. Close the tab, open the preview again, start a game. | The bot answers. |
| 4 | Aeroplane mode off. | If "Осечки движка" ever shows a number, send the report ("Скопировать отчёт"). |
| 5 | On the preview https://storm0090.github.io/chess-trainer/preview/m9b/ ("Сборка" `m9b @`): close the tab, open the preview, go at once to "Ещё", "Мои партии", then the same with "Игра с ботом". | "Загружаем шахматный движок…" turns into "Движок готов." in the same place; the buttons below do not move. |
| 6 | The same preview: "Мои партии", choose a game, "Смотреть партию"; go to "Отчёт" and back a few times while the engine works. | The count goes on to the end, then both accuracies appear. |

A bad start cannot be made by hand on the phone; the automatic tests do that.

## iPad Pro (M5), Safari

Steps 1 to 3.
