# QA checklist: Chess 2, the whole sea map in 3D

Address: https://storm0090.github.io/chess-trainer/preview/chess2/#/chess2/sea

**Passed: on 2026-12-26 the owner accepted the 3D map. The flat map is gone, so D1 and the last words of G5 no longer apply; the fog is in `CHESS2-6.md`.**

The sea map in the look "Кабинет". The rules are those of `CHESS2-4.md`, except for sight and long moves: section G.
If the map is still flat, an older preview is on the phone: tap "Обновить" in the notice, or close the tab and open the address again.
An unfinished battle goes on in 3D.

## Results

| Check | Status | Date | Notes |
| --- | --- | --- | --- |
| Automatic tests (CI, phone-sized screen) | see the runs of `chess2` on GitHub | | |
| Looked at on the desktop, the screen size of the S24 | Done | 2026-12-25 | Start, whole map, from above, on its side, a tablet; every animation picture by picture |
| Speed on the desktop (GTX 1660 SUPER) | Done | 2026-12-25 | 60 frames with the whole map open; `docs/CHESS2.md`, section 13 |
| The haze and the first camera, looked at on the desktop | Done | 2026-12-25 | Start, round 9, whole map; enemies that go into the haze and come out of it, picture by picture |
| Samsung S24 Ultra, Chrome (A to D, F) | Done | 2026-12-26 | The owner: "Тесты на телефоне прошли, всё работает". No numbers of B1, B2, B4 were given |
| Samsung S24 Ultra, Chrome (G) | Done | 2026-12-26 | The owner: "Туман проверил, результат стал лучше", "3D принимаю". The questions of G3 and G6 were not answered |
| iPad Pro (M5), Safari (E) | Waiting | | |

## A. Samsung S24 Ultra: the map and the camera

| # | Step | Expected |
| --- | --- | --- |
| A1 | Open the address, "В бой". | Your army in the lower half, eight files wide, haze ahead. **How long until the map is there?** |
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

## F. Samsung S24 Ultra: the haze and the first camera

| # | Step | Expected |
| --- | --- | --- |
| F1 | A new battle. | A knight and a bishop are told apart at once. The frigate is out of the picture; the small map shows it. |
| F2 | "Вся карта". | Coasts, mountains, both castles and the bridges show through the haze, with a few wisps on top. No enemy, no ship, no chest there. |
| F3 | Send a rook or a knight ahead, then go back. | The haze goes where it arrives. Behind it a weaker haze comes back. |
| F4 | Touch a rook, a bishop or a queen with ways into the haze. | The rings in the haze are easy to see. Since 2026-12-26 there is none on a mountain or behind it. |
| F5 | Wait until an enemy goes into the haze or strikes out of it. | It dissolves at the border. A knight goes up and is gone, or comes down from above. No shadow and no foam stays in the haze. |
| F6 | Your word. | **Is the haze too thick, too thin, or right? Is the camera near enough?** |

## G. Samsung S24 Ultra: sight and long moves

An older battle that was not finished is given up with a notice: the rules have changed. Begin a new one.

| # | Step | Expected |
| --- | --- | --- |
| G1 | A new battle. Send a rook, a bishop or the queen ahead. | It sees three cells around it. A pawn still sees one. |
| G2 | Send the queen or a rook far into the haze, several times. | When an enemy comes into sight on the way, the piece stops there. Under the map: "Ход оборван на …: показался враг…" and who it is; that enemy has a frame. One order is spent. |
| G3 | Strike with a rook or a queen from afar while the haze is near. | If somebody unknown comes into sight on the way, the blow does not happen. **Is that fair, or should a blow go through?** |
| G4 | Leap with a knight next to the haze. | It arrives, whoever comes into sight. |
| G5 | Touch a rook, a bishop or the queen near a mountain in the haze. | No rings on the mountain or behind it. The same on the flat map. |
| G6 | A whole battle against "Капитан". | **How often did you lose a piece to somebody you could not see? Was it clear why a move was cut short?** |

## E. iPad Pro (M5), Safari

| # | Step | Expected |
| --- | --- | --- |
| E1 | A1 to B3, F1 to F4 and G2, upright and on its side. | As on the phone. |

## Not tested

- Speed, heat and battery of a real phone in numbers: the owner said that all works, without figures.
- Safari: the tests run in Chromium only.
