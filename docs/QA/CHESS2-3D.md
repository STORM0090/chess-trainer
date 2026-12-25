# QA checklist: Chess 2, the showcase in 3D

Address: https://storm0090.github.io/chess-trainer/preview/chess2/#/chess2/3d

A piece of the sea map, 8×8, in 3D: shore, sea, two castles, mountains, two islands, ships, the six chess pieces of both sides,
clouds over what is hidden. Three looks to choose from. It is for looking at, not a game.

If the page says "Страница не найдена", an older preview is still on the phone: tap "Обновить" in the notice "Доступна новая
версия.", or close the tab and open the address again.

## Results

| Check | Status | Date | Notes |
| --- | --- | --- | --- |
| Automatic tests (CI, phone-sized screen) | see the runs of `chess2` on GitHub | | It opens, a look is chosen and kept, a piece moves and takes by touch |
| Looked at on the desktop, the screen size of the S24 | Done | 2026-12-25 | All three looks, near and far, the demonstration frame by frame; also the size of an iPad on its side |
| Samsung S24 Ultra, Chrome | Waiting | | |
| iPad Pro (M5), Safari | Waiting | | |

## Samsung S24 Ultra

| # | Step | Expected |
| --- | --- | --- |
| 1 | Open the address. | The board is there in a few seconds: waves, foam, rocking ships, trees in the wind, drifting clouds in the far right corner. |
| 2 | "Кабинет", "Лагуна", "Закат". | One look flows into the other in a second. **Which one? What of it would you change?** |
| 3 | "Показ". | Pieces jump, a blow, the taken piece falls and crumbles, clouds go away from the enemy castle, a ship rams another one. Then all go back, and it starts again. A tap on the picture stops it. |
| 4 | One finger across the picture, two fingers apart. | The board turns and comes closer, smoothly. "Камера" brings it back. |
| 5 | The numbers in the lower left corner, after half a minute of "Показ". | About 60 pictures in a second ("к/с"). **Which numbers do you see, in all three looks? Does the phone get warm?** |
| 6 | Tap a piece, then a cell with a dot or a red ring. | It jumps there; what stands there falls. |
| 7 | "Туман" twice. | The clouds go, the castle with king and queen comes out; the clouds come back. |
| 8 | Look at the pieces as at chess. | Every piece is known at once, also in front of the woods and the walls. **Are they big enough? Is there too much around them?** |
| 9 | "Вариации". | The six variations of the sea map stand beside the pieces they move like. Tap one: its name and what it does. The questions are in `CHESS2-4.md`, section D. |

## iPad Pro (M5), Safari

| # | Step | Expected |
| --- | --- | --- |
| 1 | Steps 1 to 4 above, upright and on its side. | The same picture, the buttons below it. |
