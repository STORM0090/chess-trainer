# QA checklist: Chess 2, the campaign and level 1

Address: https://storm0090.github.io/chess-trainer/preview/chess2/#/chess2/campaign

This is the trainer of the preview, with a database of its own: the real progress is not touched. If "Обновить" is offered, tap it first.
The campaign is also the first card of the first page of Chess 2 and the first word in its header: "Поход".

## Results

| Check | Status | Date | Notes |
| --- | --- | --- | --- |
| Automatic tests (CI, phone-sized screen) | see the runs of `chess2` on GitHub | | |
| Looked at on the desktop: 412×915, 360×740, sideways 915×412 | Done | 2026-12-27 | List, card, battle, the kraken's card, victory, defeat, "Полегче", choice of a variation |
| Samsung S24 Ultra, Chrome: level 1 played to the end, the pictures a second | Passed | 2026-12-28 | Build 8862317. The owner: fun, it ran smoothly, never below 30. One battle: won by the castle in round 15, spoils 25:21, 8 minutes, classic army, no medal. Two things to correct, both done in the next stage: the notice of a held castle read like a number of pieces, and White was hard to tell apart from above |
| Samsung S24 Ultra, Chrome: the other steps of A to D | Not reported one by one | | |
| iPad Pro (M5), Safari (E) | Waiting | | |

## A. Samsung S24 Ultra: the way to the battle

| # | Step | Expected |
| --- | --- | --- |
| A1 | Open Chess 2, tap the card "Поход". | Seven levels. The first one is open and shows its card, the others say "Ещё строится". |
| A2 | Read the card of level 1. | Goal, what the bot is dangerous with, how to beat it, medal, reward. **Is anything unclear or too long?** |
| A3 | "В бой". | A smaller map. The own army and the ship at its dock (on the left or on the right, by lot) are in the first picture, the other shore is in the haze. |
| A4 | "Вся карта", "Вид сверху", "К королю", the small map. | Everything fits the small map, no cell is out of reach. |

## B. Samsung S24 Ultra: pictures a second

The counter is at the bottom left of the board. It says "покой" when nothing moves. Please send the four numbers.

| # | Step | Expected |
| --- | --- | --- |
| B1 | Move the map with a finger for some seconds, close to the pieces. | About 60. |
| B2 | "Вся карта", then turn the map with two fingers. | Not below 30. |
| B3 | The turn of the bot. | Smooth, no pause that disturbs. |
| B4 | The kraken comes up and strikes. | Not below 30. |

## C. Samsung S24 Ultra: level 1 from the first order to the last

| # | Step | Expected |
| --- | --- | --- |
| C1 | Take two pieces on board, sail around and land them behind the castle of the bot. | It works, and it helps. **Is the way by sea worth it?** |
| C2 | From round 4 on the kraken may come. | A card for the whole screen one turn before the blow. Whoever leaves the marked cells is safe. |
| C3 | Strike the head of the kraken. | It is gone for good. |
| C4 | Close the app in the middle of the battle and come back. | The battle goes on at the same place. |
| C5 | Win. | "Победа!", the medal if the kraken was driven away, "Открыта вариация «Буревестник»". |
| C6 | "Сыграть ещё раз" or the card of the level. | One knight can be changed for "Буревестник", a second one cannot. |
| C7 | Lose or give up twice in a row. | "Полегче" appears, in the result and on the card. |
| C8 | "Копировать" in the journal, paste it into the chat. | Lines with level, end, round and minutes. They say how high the level stands for you. |

**The main questions: is the small map fun? Is the bot too weak, just right, too strong? Is it too much at once, or does it feel like chess?**

## D. Samsung S24 Ultra: what must be as before

| # | Step | Expected |
| --- | --- | --- |
| D1 | "Море": a battle on the big map; if one was going on, it goes on. | As before. The battle of the campaign and this one do not disturb each other, the journals are apart. |
| D2 | "Дуэль". | As before. |
| D3 | The phone sideways in level 1. | Map on the left, buttons on the right, nothing is cut off. |
| D4 | "Сегодня" in the trainer: streak, exercises, level of the bot. | Nothing has changed. |

## E. iPad Pro (M5), Safari

| # | Step | Expected |
| --- | --- | --- |
| E1 | A1 to A4 and the first rounds, upright and sideways. | The same. |
