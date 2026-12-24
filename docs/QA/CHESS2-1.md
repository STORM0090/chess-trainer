# QA checklist: Chess 2, stage 1, the prototype of the duel

Address: https://storm0090.github.io/chess-trainer/preview/chess2/#/chess2

A duel on 8×8 with three new pieces, bushes and no draws. A flat board and simple signs on purpose: the question of this
stage is **whether it is fun**, not whether it is beautiful. Nothing in the menus leads here.

If the page says "Страница не найдена", an older preview is still on the phone: tap "Обновить" in the notice "Доступна новая
версия.", or close the tab and open the address again.

**The preview has databases of its own**: the trainer's progress of the site root is neither seen nor touched, and the duel is
not in the progress file.

## Results

| Check | Status | Date | Notes |
| --- | --- | --- | --- |
| Automatic tests (CI, phone-sized screen, one offline run) | see the runs of `chess2` on GitHub | | They know the rules, not whether it is fun |
| Looked at on the desktop, the screen size of the S24, light and dark theme | Done | 2026-12-24 | Pictures of the setup, a game from both sides, banners, the end |
| Bots against each other, 300 games for each kind of banners | Done | 2026-12-24 | `docs/CHESS2.md`, section 8 |
| Samsung S24 Ultra, Chrome (sections A, B, C) | Waiting | | |
| iPad Pro (M5), Safari (section D) | Waiting | | |

## A. Samsung S24 Ultra: ten games

| # | Step | Expected |
| --- | --- | --- |
| A1 | Open the address. | "Прототип дуэли": the bot, your colour, the banners, "Начать партию". |
| A2 | "Как играть", read it once. | The three new pieces are clear from it. **What was not clear?** |
| A3 | Five games with banners from round 30, five with banners from round 20, bots of your choice. | Every game ends with a winner. The bot answers in about a second. |
| A4 | Under the journal: "Копировать", paste it into the chat. | One line for each game: the end, the round, who won, your colour. |
| A5 | Answer in your own words. | **Is it fun? Which piece is the best, which one is useless? 30 or 20? Would you play an eleventh game?** |

## B. Samsung S24 Ultra: the board

| # | Step | Expected |
| --- | --- | --- |
| B1 | Tap an own piece. | Dots where it can go, also on bushes. Below the board: what it does and its price. |
| B2 | Tap a piece of the bot. | Its card, and in red the squares it reaches. For a joker also the pieces it copies now. |
| B3 | Drag a piece, and tap it and then a square. | Both work. The page does not scroll under the finger. |
| B4 | A rook or the queen along a line with a bush. | It can enter the bush and goes no further. The eagle jumps over everything. |
| B5 | Take a hedgehog with any piece but the king. | Both are gone. The king takes it without harm. |
| B6 | Five rounds before the banners. | Both squares get a dashed frame, yours blue, the bot's red. |
| B7 | Put a piece, not the king, on your square after that. | A number from 1 to 5 grows with every turn of yours. On 5 you have won. |
| B8 | A pawn on the last rank. | A choice of five pieces and "Отмена". |
| B9 | Are the pieces known at a glance, also on a bush and in the dark theme? | **Which two are mixed up?** |

## C. Samsung S24 Ultra: saving, and the trainer

| # | Step | Expected |
| --- | --- | --- |
| C1 | In the middle of a game close Chrome from the list of apps and open the address again. | The same position, the same round, the bot goes on. |
| C2 | "Сдаться", "Играть дальше", then "Сдаться", "Да, сдаюсь". | The first time nothing happens. The second time the game is in the journal as "сдача". |
| C3 | Open the address a second time, then airplane mode, open it once more. | It opens and the bot plays. |
| C4 | "Сегодня", "Ловушки", "Задачи", "Ещё". | The trainer is as before. "Диагностика": the build is `chess2 @`. |

## D. iPad Pro (M5), Safari

| # | Step | Expected |
| --- | --- | --- |
| D1 | A game, upright and on its side. | The board is seen whole, nothing is cut off. |
| D2 | Drag pieces, "Копировать". | As on the phone. |

## Not tested

- The strength of the bots against a person: only bots have played so far.
- The time of an order on a phone. On the desktop it is 4 ms on average and 0.13 s at most; the limit is one second.
