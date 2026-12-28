# QA checklist: Chess 2, music and cartoon sounds

Address: https://storm0090.github.io/chess-trainer/preview/chess2/#/chess2/campaign

This is the trainer of the preview, with a database of its own: the real progress is not touched. If "Обновить" is offered, tap it first.
Turn the media volume of the phone to what you usually have. Start level 1 again, or go on with a battle.

## Results

| Check | Status | Date | Notes |
| --- | --- | --- | --- |
| Automatic tests (CI, phone-sized screen) | see the runs of `chess2` on GitHub | | |
| Loudness, pitch range and memory of the music, measured in the tests | Done | 2026-12-28 | Nobody has listened to it yet: the first ears are yours |
| Looked at on the desktop: 384×824 and sideways 824×384 | Done | 2026-12-28 | White pieces before and after, the button with the note |
| Samsung S24 Ultra, Chrome (A to D) | Waiting | | |
| iPad Pro (M5), Safari (E) | Waiting | | |

## A. Samsung S24 Ultra: the two corrections

| # | Step | Expected |
| --- | --- | --- |
| A1 | The first picture of level 1, do not come closer. | Pawn, bishop, king, queen, rook and knight are told apart at once. Also with "Вся карта". |
| A2 | Stand in the castle of the bot at the end of your turn. | "Вы держите замок врага уже 1 ход. Продержитесь ещё 2 хода подряд, и победа." Nobody would take that for pieces. |
| A3 | Come close when the kraken is up. | Its arms are red and smooth like its head, not dark and hollow. |

## B. Samsung S24 Ultra: the music

| # | Step | Expected |
| --- | --- | --- |
| B1 | "В бой", listen for a minute without an enemy in sight. | A plucked bass and brushes, now and then somebody whistles. **Does the mood fit? Is it too loud, too quiet?** |
| B2 | An enemy comes into sight. | A marimba joins in, the bass goes on without a break. |
| B3 | The kraken comes up, or your king is in check. | Near silence: a low reed and a drum like a heart. With the kraken five creeping notes of its own. |
| B4 | The danger is over. | The walk begins again. |
| B5 | The button with the note under the map. | Music off and on. After the app was closed and opened again it is as you left it. The sounds of the moves stay. |
| B6 | Go to another app, come back. | Silence at once; on coming back it goes on, at the latest with the first touch. |
| B7 | Win, lose or give up. | The music ends with the battle. |
| B8 | Play a whole battle with it. | **The main question: does it stay, is it changed, or does it go? Does it get on your nerves after ten minutes?** |

## C. Samsung S24 Ultra: the cartoon sounds

| # | Step | Expected |
| --- | --- | --- |
| C1 | Take a piece, or lose one. | A knock, then a whistle on the way down. **Is it funny or too much, when it comes with every piece?** |
| C2 | The kraken comes up beside your pieces. | After its roar teeth chatter softly. Again whenever you touch a piece in its arms. |
| C3 | A pawn reaches the castle of the bot. | A toy trumpet, a little beside the notes. |

## D. Samsung S24 Ultra: what must be as before

| # | Step | Expected |
| --- | --- | --- |
| D1 | The counter of pictures a second with the music on, "Вся карта". | Not below 30, about as before. |
| D2 | Settings of the trainer: "Звуки ходов" off. Then a battle. | No sound and no music; the button with the note is grey. |
| D3 | A lesson and a game in the trainer. | Pieces and sounds as before, no music. |
| D4 | "Дуэль". | As before, no music. |

## E. iPad Pro (M5), Safari

| # | Step | Expected |
| --- | --- | --- |
| E1 | A1, B1, B2, B5, B6. | The same. After B6 it may need one touch. |
