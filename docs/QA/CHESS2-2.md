# QA checklist: Chess 2, stage 2, the big sea map

**Out of date since 2026-12-25:** the rules have changed, use `CHESS2-4.md`. Kept as the record of stage 2.

Address: https://storm0090.github.io/chess-trainer/preview/chess2/#/chess2/sea

A map of 20×25 with sea around it, fog, a fleet, pirates, an army of one's own and the kraken. The duel of stage 1 is still at
`#/chess2`, with a button from one to the other. Nothing in the menus leads here.

If the page says "Страница не найдена", an older preview is still on the phone: tap "Обновить" in the notice "Доступна новая
версия.", or close the tab and open the address again.

**The preview has databases of its own**: the trainer's progress of the site root is neither seen nor touched.

## Results

| Check | Status | Date | Notes |
| --- | --- | --- | --- |
| Automatic tests (CI, phone-sized screen, one offline run) | see the runs of `chess2` on GitHub | | They know the rules, not whether it is fun |
| Looked at on the desktop, the screen size of the S24 | Done | 2026-12-24 | Pictures of the setup, the map, the shop, the pirates, the kraken; the setup and the map also in the dark theme and sideways |
| Bots against each other | Done | 2026-12-24 | `docs/CHESS2.md`, section 11.10 |
| Samsung S24 Ultra, Chrome (sections A to E) | Waiting | | |
| iPad Pro (M5), Safari (section F) | Waiting | | |

## A. Samsung S24 Ultra: the battles

| # | Step | Expected |
| --- | --- | --- |
| A1 | Open the address, "Боцман", "Без козыря", the army "Ровная", "В бой". | The map from below, your castle in a blue dashed frame, fog above. |
| A2 | "Как играть" below the map, read it once. | The rules are clear from it. **What was not clear?** |
| A3 | Two battles without a trump, two with "Кракен". | Every battle ends with a winner, in about 40 rounds, never later than round 60. The bot answers in about a second. |
| A4 | Under the journal: "Копировать", paste it into the chat. | One line for each battle: the end, the round, the spoils, both armies. |
| A5 | Answer in your own words. | **Is it fun? Too long? Which piece is the best, which one is useless? Is it clear where to go in the fog?** |

## B. Samsung S24 Ultra: the map and the fog

| # | Step | Expected |
| --- | --- | --- |
| B1 | One finger across the map; two fingers apart and together. | The map moves and comes closer, the page stays where it is. |
| B2 | Tap the small map; tap the button with the king. | The view jumps there; back to your king. |
| B2a | Push the map to the left as far as it goes, up and down there; the same one and four steps farther ("−"). | A dark strip opens on the right, the last column comes out from under the small map and the buttons, every cell can be pressed. |
| B3 | Tap the scout, then a far cell. | Three cells at most, and three cells around him open. The land stays on the map when he leaves, the enemies do not. |
| B3a | Go with the scout until he sees a piece of the bot, tap him again. | "Видит врага, поэтому враг сейчас видит его." Leave him there: the bot strikes him, or comes closer to do it. |
| B3b | Rounds 4 to 10. | Most of the bot's army is hidden, you know only those near your pieces. **Enough fog now, or too much?** |
| B4 | Tap a rook in front of the fog, then a soldier. | Dashed circles are moves into the fog. Soldiers do not go where nobody has been yet. If somebody is there, the rook stops and strikes. |
| B5 | Turn the phone on its side. | The words and buttons stand to the right of the map. |
| B6 | Leave the phone with the map open for five minutes. | It stays cool; the sea stops after 45 seconds. **Does it get warm in a battle?** |

## C. Samsung S24 Ultra: ships, coins, pirates

| # | Step | Expected |
| --- | --- | --- |
| C1 | A piece next to a frigate: tap the piece, then the frigate. | It goes on board, a small sign on the ship shows who. |
| C2 | Sail to an island or to the other shore, "Высадить". | Orange cells, then the piece stands there. On an island the chest gives 5 to 9 coins. |
| C3 | "Нанять". | Those you can pay come first. After the choice the cells in the castle or at the dock are orange. |
| C4 | Round 6. | Drums, a sign at the edge of the map, and the words say whom the pirates go to. |
| C5 | If they come to you: "Откупиться" once, and in another battle let them land. | Paid, they sail away. Landed, they strike whoever is near, also the bot's pieces. |
| C6 | Listen: sailing, ramming, coins, the pirates. | Calm, not louder than the trainer. **Too loud, too many?** With the sounds off in the settings all is silent. |

## D. Samsung S24 Ultra: the army and the kraken

| # | Step | Expected |
| --- | --- | --- |
| D1 | "Собрать самому": take pieces away and add others. | The points and "В бой" stay at the bottom. "+" goes grey when a kind is full or the points are used up. |
| D2 | Tap the picture of a piece in that list. | What it can do. |
| D3 | "Кракен", a battle with ships. | Before it strikes, a big card: where, when, who is in danger, the weak spot. Then the map shows the head and nine cells. |
| D4 | Strike the head with a ship or from the shore. | "Удар в голову!", it is gone for some rounds, and you have two coins more. |
| D5 | Another time do nothing. | Whoever is on the nine cells at the end of the bot's turn goes down, not earlier. |
| D6 | Your word about the trump. | **Is it a nice fright or a nuisance? Was there time to answer? Which of the other six (section 11.9) do you want next, and which not at all?** |

## E. Samsung S24 Ultra: saving, and the trainer

| # | Step | Expected |
| --- | --- | --- |
| E1 | In the middle of a battle close Chrome from the list of apps and open the address again. | The same battle, the same round. If the kraken was up, its card comes again. |
| E2 | Open the address a second time, then airplane mode, open it once more. | It opens and the bot plays. |
| E3 | The duel at `#/chess2`. | As before, with its journal. |
| E4 | "Сегодня", "Ловушки", "Задачи", "Ещё". | The trainer is as before. "Диагностика": the build is `chess2 @`. |

## F. iPad Pro (M5), Safari

| # | Step | Expected |
| --- | --- | --- |
| F1 | A battle, upright and on its side. | The map fills the screen, the buttons are below it, nothing is cut off. |
| F2 | Two fingers, "Копировать". | As on the phone. |

## Not tested

- Any battle of a person: only bots have played so far.
- The time of a turn and the warmth of a real phone. On the desktop a turn of the bot takes 20 to 30 ms on average.
- The sounds with ears: only their loudness and length are checked by numbers.
- A screen reader: the map is a picture, its cells are not read out.
