# QA checklist: the launch intro, stage 1

**Turned down by the owner on 2026-12-28.** The intro goes another way (`docs/INTRO.md`, `docs/QA/INTRO-2.md`); the open checks
below are not needed any more.

Address: https://storm0090.github.io/chess-trainer/preview/intro/#/intro

This is a preview with a database of its own: the real progress is not touched. The page belongs to the trial only; later the
intro opens by itself.

**What is finished in this stage:** the six pieces, the king on the lathe, the window, CHESS TRAINER, I HATE CHESS and the
pawns before the lens. **What is a first version:** everything after them (horde, table, sea, logo) and the whole sound.
Its rhythm counts, not its details.

## Results

| Check | Status | Date | Notes |
| --- | --- | --- | --- |
| Automatic tests (CI, phone-sized screen) | see the runs of `intro` on GitHub | | |
| Looked at picture by picture: phone 9:19, tablet 3:4, monitor 16:9 | Done | 2026-12-28 | a picture every 0.25 s, the joints every 0.02 to 0.05 s |
| Flashes within a second, a quarter of the picture | Done | 2026-12-28 | at most 3 whole ones, 3 are allowed; the count takes fast movement for a flash too |
| Pictures a second on the owner's PC: 384×824 at 3, 1920×1080, 1032×1376 at 2 | Done | 2026-12-28 | 60, the slowest half second 60 |
| Samsung S24 Ultra, Chrome (A to C) | Waiting | | |
| Windows, Chrome or Edge (D) | Waiting | | |
| iPad Pro (M5), Safari (E) | Waiting | | |

## A. Samsung S24 Ultra: the first look

| # | Step | Expected |
| --- | --- | --- |
| A1 | Open the address, sound on. | "Готовлю сцену…" for a few seconds, then "Начать". Nothing plays by itself. |
| A2 | "Начать" (version "Длинная", motif "Светлый"). | 13 seconds without a pause, then the panel with "Ещё раз". |
| A3 | Read the line under the buttons: "… к/с, самое медленное место …, чёткость … %". | Mean about 60, the slowest place **not below 45**. Please send all three numbers. |
| A4 | "Ещё раз" three times in a row. | The numbers stay about the same; the phone gets warm at most. |
| A5 | Look at the cut at 3.6 s: pawns before the lens, then the steppe. | No jump is seen, the flight goes on. |
| A6 | Is every caption read in time: CHESS TRAINER, I HATE CHESS, 2.13, GENGHIS KHAN OPENING, THE ROOOOK!, CHESS 2? | Yes, without an effort. **Which one is too short?** |

## B. Samsung S24 Ultra: the sound

First through the speaker of the phone, then with headphones. The trial page plays even if the sound is switched off in the
settings of the app; from stage 3 on the intro obeys that switch.

| # | Step | Expected |
| --- | --- | --- |
| B1 | The big changes: window, pawns, heart, table, sea, lightning. | The blow comes in the same moment as the picture. |
| B2 | The jokes: the muted horn under I HATE CHESS, the scratch at 2.13, the hooves, the voice in THE ROOOOK!. | Funny, not annoying. **Which one is not?** |
| B3 | Motif "Светлый", then "Тёмный". | Two endings. **Which one is Storm Games?** |
| B4 | The rewind and the chord after the thunder. | The rewind sounds backwards, the chord is clean. |

## C. Samsung S24 Ultra: buttons and habits

| # | Step | Expected |
| --- | --- | --- |
| C1 | Version "Короткая". | The sea is only a glimpse, no CHESS 2; 12 seconds. |
| C2 | "Пропустить" in the middle. | The app at once, the sound is gone. |
| C3 | Lock the phone in the middle, unlock it. | Silence at once; "Ещё раз" plays it from the start. |
| C4 | Settings of Android, Accessibility, "Remove animations", then open the page again and "Начать". | Only the logo with its notes, no lightning. |
| C5 | The logo STORM GAMES. | The lower part of the king is read as an A. |

## D. Windows

| # | Step | Expected |
| --- | --- | --- |
| D1 | The whole window, sideways. | Everything has its place, nothing is cut off; about 60 pictures a second. |

## E. iPad Pro (M5), Safari

| # | Step | Expected |
| --- | --- | --- |
| E1 | A2 and A3, upright and sideways. | As on the phone. |
| E2 | Turn it before "Начать", and once more while it plays. | The picture takes the new shape at once, nothing is squeezed. |
