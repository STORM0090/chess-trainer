# QA checklist: Chess 2, the turned board in the game

Address: https://storm0090.github.io/chess-trainer/preview/chess2/

This is the trainer of the preview, with a database of its own: the real progress is not touched. If "Обновить" is offered, tap it first.
The screws need the network the first time.

The quickest way to lose: "Ещё", "Игра с ботом", "Начать партию", "Сдаться". To see everything once more: open Chess 2, "Для проверки: забыть вход" at the end of its first page.

## Results

| Check | Status | Date | Notes |
| --- | --- | --- | --- |
| Automatic tests (CI, phone-sized screen) | see the runs of `chess2` on GitHub | | |
| Looked at on the desktop: the S24, sideways, a tablet; White and Black, both boards, with clocks, in winter | Done | 2026-12-26 | Picture by picture; the sounds were measured, not heard by a person |
| Samsung S24 Ultra, Chrome (A to D) | Waiting | | |
| iPad Pro (M5), Safari (E) | Waiting | | |

## A. Samsung S24 Ultra: the flat board

| # | Step | Expected |
| --- | --- | --- |
| A1 | A game with the bot, the "3D" button off. Play some moves: castle, hold a finger on the king for two seconds first. | Everything as usual, nothing of the secret is there. |
| A2 | Lose: by mate, or "Сдаться". Do not touch anything. | The result is there at once. After about two seconds the board gets wood and leans back smoothly, four screws come up in its corners. **Is it smooth? Too early, too late?** |
| A3 | Do not touch the screws. Scroll, look at the clocks, the moves, "Ещё партия", "На главную", "Разобрать". | The board moves with the page, nothing is covered. |
| A4 | "Разобрать", then "Ещё партия" after another loss. | The review opens; a new game begins as usual. |
| A5 | Lose again and turn the screws, pull the king out, wait for the sea. | As in the prototype. At the end: "Теперь вход всегда в разделе «Ещё»", the buttons "В Chess 2" and "К партии". |
| A6 | "К партии". | The result of the same game. "Разобрать" works. |
| A7 | Lose another game. | No screws any more. |

## B. Samsung S24 Ultra: the card

| # | Step | Expected |
| --- | --- | --- |
| B1 | "Ещё". | At the top a card "Chess 2" with a picture of the sea you have seen. |
| B2 | Wait a second and tap it. | The board turns over once, the pieces fly off, and the first page of Chess 2 is there. **Too fast, too slow, smooth?** |
| B3 | The same, but tap the card the moment "Ещё" opens. | At worst a short pause and then Chess 2 without the turn. |
| B4 | "Назад в тренер". | "Сегодня", in the colours of the trainer. |

## C. Samsung S24 Ultra: the 3D board and Black

First "Для проверки: забыть вход".

| # | Step | Expected |
| --- | --- | --- |
| C1 | The "3D" button on, turn the board a little, lose as Black. | The board stays as you have turned it, the screws come up. The letters are those of Black, your king is the black one. |
| C2 | Turn the board with a finger in its middle before you touch a screw. | It turns, and the screws go with it. |
| C3 | Take one screw out, then the cross. | The result of the game. After a moment the screws are there again. |
| C4 | The button "back" of the phone in the middle of the scene. | The page before; everything there can be tapped. |

## D. Samsung S24 Ultra: around it

| # | Step | Expected |
| --- | --- | --- |
| D1 | "Пуля" until your time is over. | Screws after "Ваше время вышло". |
| D2 | Win a game, or make a draw. Lose in the practice of a trap. | No screws. |
| D3 | Flight mode after everything was seen once: forget the way in, lose. | The screws come, the card works. |
| D4 | "Уменьшить движение" in the settings of the phone. | The sea is there at once after the king; the card opens Chess 2 without the turn. |
| D5 | "Сегодня": streak, exercises of the day, level of the bot. | A lost game counts as before, the scene changes nothing. |

## E. iPad Pro (M5), Safari

| # | Step | Expected |
| --- | --- | --- |
| E1 | A2 to A6 and B2, upright and sideways. | The same. |
