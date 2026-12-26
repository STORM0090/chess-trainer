# QA checklist: Chess 2, the lever and the look

Address: https://storm0090.github.io/chess-trainer/preview/chess2/

This is the trainer of the preview, with a database of its own: the real progress is not touched. If "Обновить" is offered, tap it first.
Chess 2 needs the network the first time.

## Results

| Check | Status | Date | Notes |
| --- | --- | --- | --- |
| Automatic tests (CI, phone-sized screen) | see the runs of `chess2` on GitHub | | |
| Looked at on the desktop, the screen size of the S24 | Done | 2026-12-26 | Both boards, light and dark, winter; the fall and the passage picture by picture |
| Samsung S24 Ultra, Chrome (A to E) | Waiting | | |
| iPad Pro (M5), Safari (F) | Waiting | | |

## A. Samsung S24 Ultra: the fallen king

Before A1: if no game with the bot was ever finished in this preview, begin one and tap "Сдаться".
The lever is there only while your king has no legal move. At the start of a game that is always so.

| # | Step | Expected |
| --- | --- | --- |
| A1 | "Игра с ботом", begin a new game. Put a finger on your king and keep it still. | After a third of a second he trembles, after about a second he sways, with a short vibration. |
| A2 | Lift the finger. | He stands as before. The game goes on. |
| A3 | Hold him again until he sways, then swipe to the side. | He falls, his neighbour hops aside, the square opens, a lever with a violet ball comes up. **Is it easy to do, and hard to do by accident?** |
| A4 | Touch nothing for ten seconds. | The lever goes down, the hatch closes, the king stands up. Make a move: the game goes on. |
| A5 | The same, but tap another place of the board while the lever is up. | It closes at once. |
| A6 | Again, and pull the lever down slowly. Let it go halfway. | It follows the finger, resists, and goes back. |
| A7 | Pull it all the way. | A click and a vibration, dark for a moment, a circle spreads from the lever with the new colours, the pieces hop, then the page "Chess 2". **Smooth? Too fast, too slow?** |
| A8 | Another game with the "3D" button on: A3 to A7. | The same with a real hatch and lever. Turn the board first: it works from every side. |
| A9 | A game as Black. | The same. |
| A10 | Usual board, White: e4, Nf3, Bc4. Hold the king for two seconds, then drag him to g1. | He does not tremble. He castles, no lever comes. |
| A11 | The same position in a new game. Hold the king for two seconds, lift the finger, tap g1. | He stays chosen, the squares he can go to are shown, he castles. |
| A12 | A11 with the "3D" button on. Then, in another game, hold him for two seconds and swipe. | He castles. The swipe turns the board, as from any other place; no lever comes. |

## B. Samsung S24 Ultra: the shield in "Ещё"

The shield is there only until the lever is found. **Do this part in an incognito tab**: everything starts from nothing there, and nothing has to be deleted.

| # | Step | Expected |
| --- | --- | --- |
| B1 | "Ещё" before the first finished game. | No shield. |
| B2 | Finish a game (resign), open "Ещё", scroll to the end. | A metal cover with four screws; the one at the lower left sticks out a little. |
| B3 | Turn the screws with a finger, against the clock. | Small ticks; the loose one falls out after half a turn, the others after a little more than one. **Is it easy to turn them?** |
| B4 | After the fourth. | The cover falls, behind it wires and the lever. Pull it: Chess 2. |

## C. Samsung S24 Ultra: Chess 2 itself

| # | Step | Expected |
| --- | --- | --- |
| C1 | The first page. | "Chess 2", cards of the sea map and of the duel, a lever that stands down. Everything can be read. |
| C2 | "Море", "Дуэль" in the header, the name "Chess 2" at the left. | Each opens its page. The battle and the duel are where you left them. |
| C3 | Push the lever up. | The same circle, and the trainer is back in its own colours. |
| C4 | "Ещё". | The lever stands at the top with the name "Chess 2". |
| C5 | Close the app or the tab while Chess 2 is open, then start it from the icon. | The trainer opens. (A tab that Chrome restores by itself keeps its address.) |
| C6 | Dark and light theme of the phone. | Both look right. **Your word on the colours.** |
| C7 | Flight mode, after everything was opened once. | The lever, Chess 2 and the sea map work. |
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
