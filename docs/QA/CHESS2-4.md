# QA checklist: Chess 2, the sea map with a chess army

Address: https://storm0090.github.io/chess-trainer/preview/chess2/#/chess2/sea

Part 2 of the new direction. The big sea map as before (20×25, sea around it, fog), but the army is the chess set and a frigate:
pawns instead of soldiers, up to three officers changed for variations, no coins, no shop. This list takes the place of
`CHESS2-2.md`. The map itself is in 3D since later the same day: `CHESS2-5.md` has the steps for how it looks and moves, this list stays
for the rules.

If the page still shows coins, an older preview is on the phone: tap "Обновить" in the notice "Доступна новая версия.", or close
the tab and open the address again. A battle of the older rules cannot be played on, the page says so. The old journal stays.

**The preview has databases of its own**: the trainer's progress of the site root is neither seen nor touched.

## Results

| Check | Status | Date | Notes |
| --- | --- | --- | --- |
| Automatic tests (CI, phone-sized screen, one offline run) | see the runs of `chess2` on GitHub | | They know the rules, not whether it is fun |
| Looked at on the desktop, the screen size of the S24 | Done | 2026-12-25 | The army, the map, a chosen pawn and a variation, the rules; the six models in all three looks |
| Bots against each other | Done | 2026-12-25 | `docs/CHESS2.md`, section 11.9 |
| Samsung S24 Ultra, Chrome (sections A to D) | Waiting | | |
| iPad Pro (M5), Safari (section E) | Waiting | | |

## A. Samsung S24 Ultra: the army

| # | Step | Expected |
| --- | --- | --- |
| A1 | Open the address. | "Ваша армия" is a row of a chess board: rook, knight, bishop, queen, king, bishop, knight, rook. Queen and king are pale, they do not change. |
| A2 | Tap a rook, a knight, a bishop. | Under the row: the piece itself and its two variations, each with one sentence. **Is it clear what each one does?** |
| A3 | Take three variations, then try a fourth. | The fourth is grey, with a word why. Another place can still be changed back. |
| A4 | Look at the signs of the six variations. | The chess piece is seen, and a bright mark on it. **Do you know at once how each one goes?** |

## B. Samsung S24 Ultra: the battle

| # | Step | Expected |
| --- | --- | --- |
| B1 | "Боцман", "Без козыря", "Классика", "В бой". | Your pieces stand as at chess, a frigate at the left or right shore. |
| B2 | Tap a pawn. | One or two cells ahead are marked. Far away, the walls of the enemy castle have a dashed frame: there it becomes an officer. |
| B3 | Bring a pawn to a mountain or to water. | It can step to the left or to the right. **Is that natural, or strange?** |
| B4 | Bring a pawn to the enemy castle. | A choice of four: queen, rook, bishop, knight. |
| B5 | Use every variation once. | Bastion: "Щит поднят" while it stands, "Щит опущен" after it has moved. Thunderer: "Выстрелить", the shell comes down before your next turn. Petrel: cells twice as far. Siren: "Притянуть". Mockingbird: goes like its neighbour. Frost: "Заморозить". |
| B6 | Sail to an island. | The chest brings your dearest lost piece back to the castle (not a queen), or a pawn. |
| B7 | Play to the end, two battles or more. | A winner by round 60 at the latest, half of the battles between bots end by round 43. |
| B8 | Your word. | **Is it chess again? What is too much, what is missing? Too long?** |

## C. Samsung S24 Ultra: pirates, kraken, journal

| # | Step | Expected |
| --- | --- | --- |
| C1 | Rounds 10 to 18. | Drums two rounds before the ship. Two pirates land and go to whoever is nearest. No ransom. |
| C2 | A battle with "Кракен". | The card before the strike, as before. A blow on the head sends it away. |
| C3 | "Копировать" under the journal, paste it into the chat. | One line for each battle with your variations and those of the bot. Battles of the older rules are marked "старые правила". |

## D. Samsung S24 Ultra: the variations in 3D, and the trainer

| # | Step | Expected |
| --- | --- | --- |
| D1 | `#/chess2/3d`, "Вариации". | Three rows on each side: bishop, knight, rook, each with its two variations to the right. Tap one: its name and what it does. |
| D2 | Turn and come closer, in all three looks. | **Does every one still look like the piece it goes like? Does it look expensive? Which one is the weakest?** |
| D3 | "Сегодня", "Ловушки", "Задачи", "Ещё". | The trainer is as before. |

## E. iPad Pro (M5), Safari

| # | Step | Expected |
| --- | --- | --- |
| E1 | A1 to B4, upright and on its side. | The map fills the screen, the buttons are below it or beside it, nothing is cut off. |

## Not tested

- Any battle of a person with the new rules: only bots have played.
- The time of a turn on a real phone. On the desktop a turn of the bot takes 7 to 10 ms on average.
