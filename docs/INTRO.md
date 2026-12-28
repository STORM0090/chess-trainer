# The launch intro

An intro of 15 seconds for Chess Trainer: one flight without a cut through chess memes to the sea, then the small logo of
Storm Games. The owner's model is the Rockstar logo intro of GTA 6.

**Second direction.** The first one (plan of 2026-12-27, stage 1 built on 2026-12-28, `docs/QA/INTRO-1.md`) was turned down
by the owner on 2026-12-28: weak, the idea is not carried out the way the model does it. Its stage 2 is not to be started.
This file describes the new direction. It is **a preparation**: storyboard, one picture and one passage in full quality, the
rest as sketches. Nothing of it is in the app; `src/intro/` still holds the first direction.

## What the owner asked for (2026-12-28)

1. Structure, rhythm and smoothness of the passages as in the model, literally. Pictures, colours, logo and sound our own.
2. The beginning: six chess pieces in the format of the six stars, then they become a king.
3. One single picture: the camera flies into a point, and the next picture is already there.
4. No big titles over the pictures, least of all CHESS 2: it gives the second game away. Words only inside a picture. No
   references to other games, so the sign GRAND THEFT ROOK is out. The sea with the kraken was liked.
5. Themes: chess memes ("I hate chess", the Genghis Khan opening, THE ROOOOK) and the sea.
6. The logo at the end small, minimal, modern, without quick animation.

## The model, measured

The video lies in `reference/` on the owner's machine only (1280×720, 30 pictures a second, 17.03 s). The folder is listed in
`.git/info/exclude`: **neither the video nor a picture of it goes into git.** Every picture was looked at; the owner's numbers
are right. What was found beyond them:

- The row is 25 % of the width and 5.6 % of the height; it glows most at 0.40 to 0.47 s, is white from 0.93 s and stands until
  1.17 s. The one star rests from 1.43 to 1.50 s, has rays from 1.53 s and fills the picture at 1.73 s. The first picture is
  seen inside it from then on, blurred towards the middle, and is sharp at 2.0 s.
- The camera flies exactly into the middle at one speed. The next picture is seen 1 to 2.3 s before one is in it, small and in
  the colour of the haze of the present one. Things pass the lens every 0.4 to 0.6 s. 15 to 20 things are in every picture.
- It slows down from 7.65 s, stands from 9.4 to 9.6 s, then takes a slow start backwards; the quick part is 10.2 to 10.83 s. Then
  the window closes, quick at first, slow at the end: a white line runs around it, and at 11.17 s one small white star is left.
- The logo is drawn from above from 11.33 to 11.77 s, glows most at 11.9 s, is 10.9 % wide and 17.8 % high; nothing changes
  after 12.97 s.
- The sound has -30 LUFS, most of it below 150 Hz, a shimmer with the row and a soft wave at every passage; silence from 13.5 s.

## The storyboard

`docs/mockups/intro-storyboard-2.jpg`. The camera stands on one line and everything on it at the same time; there is no cut.

| Seconds | Picture | Where the camera enters |
| --- | --- | --- |
| 0.20 to 0.93 | six pieces: pawn, knight, bishop, rook, queen, king; the glow cools down from ice and violet to white | |
| 0.93 to 1.50 | they stand, then slide together into the king | |
| 1.50 to 1.86 | the king grows and is a window | **1: his outline** |
| 1.86 to 2.7 | a grumpy king hides from chess behind THE MORNING BLUNDER with the headline I HATE CHESS; a chess clock stopped at 2:13, darts in a chess board on the wall | |
| 2.7 to 3.64 | the photo of the front page, printed in dots, comes to life from the middle | **2: the middle of the photo** |
| 3.64 to 4.6 | THE GENGHIS KHAN OPENING (the caption stays in the newspaper): a horde of white knights against the sun | |
| 4.6 to 5.5 | they rush past the lens; out of the sun comes the next picture | **3: the gap where the sun is** |
| 5.5 to 6.9 | THE ROOOOK in bulbs on a castle wall; the sacrificed rook lies on its side, the whole board has come with candles; the sea is seen in the cup of its crown | |
| 6.9 to 7.74 | the edges of the crown pass by | **4: the cup of the rook** |
| 7.74 to 10.05 | the sea: the king flees from chess in a boat folded from his newspaper, behind him rises a kraken with a crown; from 8.2 s almost still | |
| 10.05 to 10.82 | back through everything, in about a third of the light: bright, it made five flashes within a second | |
| 10.82 to 11.17 | the window closes to one white king | |
| 11.32 to 11.9 | the logo is drawn from above, a bolt of lightning goes through the king | |
| 12.9 to 15.23 | rest and silence | |

Nothing here gives Chess 2 away: no name, no board that turns, no screws. Whether the sea alone is too much of a hint before
the find is the owner's to say.

Five ways to join the pictures were compared: a living newspaper (chosen), one endless board, pupils of eyes, a row of castle
halls, a wall of posters. The living newspaper wins because each of its four passages is a different one, all words belong
to the pictures, and it has a hero. One board would be the easiest to draw, but it has no picture within a picture, and a
board that ends in a sea gives the door of Chess 2 away.

## How a picture is made

The scenes are modelled in code and drawn once by a path tracer of our own (WebGPU, on the graphics card of the PC) as layers
with depth: the room 12 layers, the horde 26, the rook 25, the sea 18. The film flies a camera through the layers; every point
of a frame takes 48 looks at different moments and through different places of a lens, which gives the blur of motion and of
depth. A layer that comes near is drawn a second or third time from nearer by.

The workshop is not in the repository yet. It lies in `.cache/intro/art/` on the owner's machine and comes in when the
direction is approved. Its letters use fonts of Windows (Georgia, Old English Text, Segoe Print): fine for a trial, for the
app they have to be replaced by free ones or drawn, which needs the owner's ok.

## Rules that stay

- Everything is a function of the time; any picture can be drawn alone.
- **At most three flashes within a second** (WCAG 2.3.1).
- No photos, videos, faces or voices of real people, no advertising.
- The intro is loaded only when it is opened and is not in the offline cache; the size limits stay as they are.
- It obeys the sound switch, can be skipped, and with "reduce motion" there is only the logo.

## Open

- **The form in the app**: a ready video (about 8 to 20 MB in good quality) or the layers flown through on the phone (a few
  MB, but softer, and the S24 has to hold 45 pictures a second). To be decided after the look is approved.
- When it is shown was decided for the first direction (short at the first start, long once after the find of Chess 2). With
  one intro of 15 s this has to be decided again.
- The code of the first direction in `src/intro/` goes when the new one takes its place.

## Stages

1. Preparation: this storyboard, one picture and one passage in full quality. **Built on 2026-12-28, waits for the owner.**
2. All pictures in full quality, the way back, the logo, the sound. Needs an ok.
3. Into the app, MP4 in 1080p (16:9 and 9:16), the checklist for the phone. Needs an ok.
