# The launch intro

The owner's order of 2026-12-27: an intro of about 13 seconds for Chess Trainer and Chess 2, one flight without a cut
through chess memes and both worlds, with the logo of Storm Games at the end. The owner's model is the Rockstar logo intro
of GTA 6: **its techniques only**, never its logo, letters, pictures or music. The plan and the storyboard
(`docs/mockups/intro-storyboard.png`) were approved on 2026-12-27 with five corrections; they are worked in below, the
storyboard itself still shows the older king of the horde and the older sign.

## Every technique has its chess twin

| There | Here |
| --- | --- |
| Six stars become one | Six pieces light up like the hours of a clock and are turned into one king |
| The star opens as a window | His crown flashes and his outline becomes the window |
| An arch, flamingos and oranges hide the cuts | Two rooks as towers, two knights whose heads make a heart, pawns right before the lens |
| Fast rewind | The moves are taken back: the pieces fly their ways backwards, the clicks sound in the opposite order |
| One star, then the logo in neon | One king, lightning strikes him, the logo stands in its light: black and white, no neon, no gradient |

## The times

`src/intro/score.ts` is the only place with times: picture and sound read the same numbers.

| Seconds | Picture | Sound |
| --- | --- | --- |
| 0.12 to 1.08 | six pieces, one every 0.17 s | six knocks of wood, higher and higher |
| 1.08 to 1.50 | they fly together, the king is turned on the lathe, he looks at us | whirl, rise, silence |
| **1.50** | his outline opens, behind it stands CHESS TRAINER | bass blow |
| 2.30, 2.47, 2.66 | through the title to the grumpy king: I HATE CHESS, word by word; the double bongcloud on the board | rush, three notes of a muted horn |
| 3.21 | the stopwatch stops at 2.13 | scratch of a record |
| **3.63** | pawns cover the lens; GENGHIS KHAN OPENING, white horses run at the same king | blow, hooves |
| **5.55** | two horses, a heart, in it the night: THE ROOOOK!, the sign GRAND THEFT ROOK | blow, a voice made of tones |
| **6.50** | he slams the table, the pieces fly at the lens | blow on the table |
| 7.60 | the board turns over | rise |
| **8.10** | into the sea: kraken, ships, castle; CHESS 2 rises (only after the find) | blow, splash |
| 10.00 to 10.90 | everything is taken back | the same recording backwards |
| **11.15** | lightning, STORM GAMES | thunder, one clear chord |
| 11.90 | the king of the logo knocks on the board | knock |
| 12.02 to 12.82 | the logo stands | the five notes of Storm Games |
| 13.30 | the picture has gone dark, the app | the chord rings for 0.9 s more |

Before Chess 2 is found (`doorFound()`), its scene is a glimpse of 0.7 s without a title, and the whole lasts 12.0 s.

## Rules

- **Everything is a function of the time** (`frameAt` in `film.ts`): any picture can be drawn alone, forwards and backwards.
- The camera always flies on, also through the joints; only the rewind goes back. `tests/intro.test.ts` checks it.
- A blow is heard within 50 ms of its picture, and 0.1 s before every blow it is quiet.
- **At most three flashes within a second** (WCAG 2.3.1, a quarter of the picture turning brighter and darker together), and
  one white flash, that of the lightning. The rewind gets dark for this reason: bright, the scenes would flicker.
- The king is the same white grump in every scene. The sign GRAND THEFT ROOK goes with one line: `THEFT_SIGN` in `scenes/slam.ts`.
- No photos, videos, faces or voices of real people, no advertising. The letters are drawn for this intro (`letters.ts`).
- The intro is loaded only when it is opened, and it is not in the offline cache; `npm run check:size` guards both.

## When it is shown (stage 3)

The short version at the first start, with "Начать" and "Пропустить"; the long one once, after Chess 2 has been found; again
from "Ещё", the long one only after the find. With "reduce motion" there is only the logo.

It obeys the sound switch and the volume of the settings: switched off, it is silent. The trial page does not ask them yet,
because it is there to be listened to.

## Files and tools

`src/intro/`: `score.ts` times, `film.ts` which scene when, `scenes/` what is in them, `stage.ts` and `shaders.ts` the
renderer (WebGL 2, own code), `props.ts` the shapes, `sound/` the instruments and the recording, made in a worker, `player.ts`
picture and sound together, `Intro.tsx` the page. The page `#/intro` exists in previews and test builds only.

`npm run intro:wav` writes the sound as WAV files. The tools for looking (sheets of pictures, the count of flashes, the cost of
a picture) need a graphics card and are not in the repository yet; stage 3 brings them together with the MP4 export.

## Stages

0. Plan, storyboard, three logos: approved on 2026-12-27.
1. The beginning, one scene with its way out in full quality, the whole rhythm with simple versions of the other scenes and a
   draft of the sound: `docs/QA/INTRO-1.md`.
2. All scenes in full quality, the turn of the board, the finale and the sound.
3. Into the app, MP4 in 1080p at 60 pictures a second (16:9 and 9:16), the checklist for the phone.
