# QA checklist: Chess 2, the lever and the look

Address: https://storm0090.github.io/chess-trainer/preview/chess2/

This is the trainer of the preview, with a database of its own: the real progress is not touched. If "Обновить" is offered, tap it first.
Chess 2 needs the network the first time.

## Results

| Check | Status | Date | Notes |
| --- | --- | --- | --- |
| Automatic tests (CI, phone-sized screen) | see the runs of `chess2` on GitHub | | |
| Looked at on the desktop, the screen size of the S24 | Done | 2026-12-26 | Both boards, light and dark, winter; the fall and the passage picture by picture |
| Samsung S24 Ultra, Chrome (C to E) | Waiting | | |
| iPad Pro (M5), Safari (F) | Waiting | | |

## A and B: gone

The lever under the king and the shield in "Ещё" were removed on 2026-12-26 on the owner's word. The way in is the turned board now: `CHESS2-8.md`.

## C. Samsung S24 Ultra: Chess 2 itself

| # | Step | Expected |
| --- | --- | --- |
| C1 | The first page. | "Chess 2", cards of the sea map and of the duel, "Назад в тренер". Everything can be read. |
| C2 | "Море", "Дуэль" in the header, the name "Chess 2" at the left. | Each opens its page. The battle and the duel are where you left them. |
| C3 | "Назад в тренер". | The trainer is back in its own colours. |
| C4 | "Ещё". | See part B of `CHESS2-8.md`. |
| C5 | Close the app or the tab while Chess 2 is open, then start it from the icon. | The trainer opens. (A tab that Chrome restores by itself keeps its address.) |
| C6 | Dark and light theme of the phone. | Both look right. **Your word on the colours.** |
| C7 | Flight mode, after everything was opened once. | Chess 2 and the sea map work. |
| C8 | "Сегодня": streak, exercises of the day, level of the bot before and after a visit. | Unchanged. |

## D. Samsung S24 Ultra: the fog

| # | Step | Expected |
| --- | --- | --- |
| D1 | "Море", a battle. Send a rook, a bishop or the queen into the haze. | The haze opens in a round front around the piece while it goes; its edge is torn, lumps roll away and melt. |
| D2 | Go back with it. | Behind it a weaker haze creeps back slowly. |
| D3 | Move the map with a finger near the haze. | The haze has a depth: its lumps shift against the ground. |
| D4 | The number in the corner during D1 with "Вся карта". | Not below 30. **Write down the lowest number.** |
| D5 | Your word. | **Is it real enough now? What still looks flat?** |

## E. Samsung S24 Ultra: no flat map, and the trainer

| # | Step | Expected |
| --- | --- | --- |
| E1 | The strip under the map. | No button "Плоская карта". |
| E2 | "Сегодня", "Ловушки", "Задачи", a game on the usual board and on the 3D board. | As before. A quick swipe over the king does nothing but what it did. |

The message without 3D ("3D не запустилось", "Попробовать ещё раз") cannot be called up on a healthy phone; the automatic tests check it.

## F. iPad Pro (M5), Safari

| # | Step | Expected |
| --- | --- | --- |
| F1 | A1 to A8, B2 to B4, C1 to C4, D1. | As on the phone. There is no vibration on an iPad. |

## Not tested

- Safari and iPad: the tests run in Chromium only.
- A real phone: speed of the passage and of the haze, how the vibration feels.
