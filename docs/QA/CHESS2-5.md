# QA checklist: Chess 2, the whole sea map in 3D

Address: https://storm0090.github.io/chess-trainer/preview/chess2/#/chess2/sea

The sea map in the look "Кабинет". The rules are those of `CHESS2-4.md`, except that the knight, the petrel and the siren see three cells.
If the map is still flat, an older preview is on the phone: tap "Обновить" in the notice, or close the tab and open the address again.
An unfinished battle goes on in 3D.

## Results

| Check | Status | Date | Notes |
| --- | --- | --- | --- |
| Automatic tests (CI, phone-sized screen) | see the runs of `chess2` on GitHub | | |
| Looked at on the desktop, the screen size of the S24 | Done | 2026-12-25 | Start, whole map, from above, on its side, a tablet; every animation picture by picture |
| Speed on the desktop (GTX 1660 SUPER) | Done | 2026-12-25 | 60 frames with the whole map open; `docs/CHESS2.md`, section 13 |
| Samsung S24 Ultra, Chrome (A to D) | Waiting | | |
| iPad Pro (M5), Safari (E) | Waiting | | |

## A. Samsung S24 Ultra: the map and the camera

| # | Step | Expected |
| --- | --- | --- |
| A1 | Open the address, "В бой". | Your army in the lower half, clouds ahead. **How long until the map is there?** |
| A2 | One finger, then two. | One moves the map. Two bring it closer, turn it and lean it. |
| A3 | "Вся карта", "Вид сверху" (twice), "К королю", the small map. | Each one does what it says, nothing lies over the map. |
| A4 | Touch cells at the edges and in the corners, from afar and from near. | The touched cell has a frame. A cell behind a tall piece: touch the same place again, or look from above. |
| A5 | Turn the phone on its side. | The buttons are at the left, the map fills the height. |

## B. Samsung S24 Ultra: speed

| # | Step | Expected |
| --- | --- | --- |
| B1 | The number in the lower left corner while you move the map. | About 60. **Write down the lowest number.** |
| B2 | The same with "Вся карта", best after round 40, when the fog is gone. | Not below 30. |
| B3 | Touch nothing for ten seconds. | "покой": the water stands still, the phone does not work. A touch wakes it. |
| B4 | A whole battle. | **How warm is the phone, how much battery did it take?** |

## C. Samsung S24 Ultra: what moves

| # | Step | Expected |
| --- | --- | --- |
| C1 | A move, a blow, a pawn at the walls of the castle. | A jump; the taken piece falls and falls apart; the pawn becomes gold sparks, then the new piece. |
| C2 | Two pieces on board, sail, land on an island. | They stand on the deck. The chest opens, coins fly, a lost piece is back in the castle. |
| C3 | The six variations, two battles with three each. | Bastion: gold shields, the enemy is thrown back. Thunderer: the shell hangs over the cell, then the blast. Petrel: a high flight. Siren: rings. Mockingbird: a gold ring from its neighbour. Frost: ice. |
| C4 | Pirates (rounds 10 to 18), a battle with "Кракен". | A black flag, then the ship. The kraken comes up, strikes a turn later, goes down after a blow on its head. |
| C5 | Your word. | **Is it as good as the showcase? What is too slow, too fast, hard to see?** |

## D. Samsung S24 Ultra: flat map, trainer

| # | Step | Expected |
| --- | --- | --- |
| D1 | "Плоская карта", reload, then the round button "3D". | The same battle on the flat map, it stays flat after the reload, and comes back in 3D. |
| D2 | "Сегодня", "Ловушки", "Задачи", "Ещё". | The trainer is as before. |

## E. iPad Pro (M5), Safari

| # | Step | Expected |
| --- | --- | --- |
| E1 | A1 to B3, upright and on its side. | As on the phone. |

## Not tested

- Speed, heat and battery on a real phone.
- Safari: the tests run in Chromium only.
