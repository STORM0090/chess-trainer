# Explanations, batch 8: the eight traps of T1 and new lines of Scholar's Mate (10 files, 74 lines)

Status: **written on 2026-12-23, waiting for the owner to read them.** The texts are in the trap
files on the branch `traps-1` only. Numbers 6 and 7 stay reserved for the deferred batches.

The rules are those of [batch 1](batch-1.md): one or two sentences for the main line, a phrase
for the others; "по доске" checked with chess.js, "по оценке движка" from the stored verify
result; no numbers; "большой перевес" from +2.0, "лучше" from +0.5, "примерно равно" between
-0.5 and +0.5, "у вас хуже" down to -2.0. The facts are in [batch-8-facts.txt](batch-8-facts.txt).

## 1. Ранний ферзь на f3: конь на d4 (`early-queen-nd4`), вы играете чёрными

| # | Line | Text | Source | Checked |
| --- | --- | --- | --- | --- |
| 1 | Main: 1.e4 e5 2.Bc4 Nc6 3.Qf3 Nf6 4.g4? Nd4 5.Qe3?? Nxc2+ 6.Kd1 Nxe3+ | Конь прыгает на d4 и нападает сразу на ферзя f3 и на пешку c2. Ферзь ушёл на e3 и бросил c2: конь берёт пешку с шахом, нападает на короля и ферзя и следующим ходом забирает ферзя. | по доске | 4...Nd4 attacks f3 and c2. 5...Nxc2+ is check and attacks e3. 6...Nxe3+ captures the queen. Engine: +10.04. |
| 2 | 1.e4 e5 2.Bc4 Nc6 3.Qf3 Nf6 4.g4? Nd4 5.Qd3 d5 6.exd5 Bxg4 | Ферзь с d3 защищает c2. Тогда ход d5 открывает дорогу вашему слону, и он забирает пешку g4: материал равный, но по оценке у вас большой перевес. | по доске; по оценке движка | c2 is defended by d3. 5...d5 opens c8-g4. Material at the end: 0. Engine: +6.34. |
| 3 | 1.e4 e5 2.Bc4 Nc6 3.Qf3 Nf6 4.g4? Nd4 5.Qd1 d5 6.exd5 Bxg4 | Ферзь вернулся на d1 и защитил c2. План тот же: ход d5 открывает слона, он берёт g4 и нападает на ферзя. По оценке у вас большой перевес. | по доске; по оценке движка | 6...Bxg4 captures a pawn and attacks d1. Engine: +6.73. |
| 4 | 1.e4 e5 2.Bc4 Nc6 3.Qf3 Nf6 4.Nh3? Nd4 5.Qd3 d5 6.exd5 Bf5 | Белые вывели коня на h3, а поле d4 не прикрыли: конь прыгает туда же. После d5 слон с f5 нападает на ферзя, который защищает c2, и по оценке у вас большой перевес. | по доске; по оценке движка | 6...Bf5 attacks d3, the only defender of c2. Engine: +7.80. |
| 5 | 1.e4 e5 2.Bc4 Nc6 3.Qf3 Nf6 4.d3 Nd4 5.Qg3? Nxc2+ 6.Kd1 Nxa1 | Против спокойного d3 конь тоже прыгает на d4. Ферзь ушёл на g3 и не защитил c2: конь берёт там с шахом и забирает ладью a1. | по доске | 5...Nxc2+ is check and attacks a1; 6...Nxa1 captures the rook. Engine: +7.26. |
| 6 | 1.e4 e5 2.Qh5 Nc6 3.Bc4 g6 4.Qf3 Nf6 5.g4? Nd4 6.Qe3 Nxc2+ | Ферзь пришёл на f3 через h5. На ход g4 конь так же прыгает на d4, и на c2 получается та же вилка: король и ферзь. | по доске | 6...Nxc2+ is check and attacks e3. Engine: +9.81. |
| 7 | 1.e4 e5 2.Bc4 Nc6 3.Qf3 Nf6 4.d3 Nd4 5.Qd1 d5 | Ферзь вернулся на d1 и держит c2: вилки нет. Но ход d5 нападает на слона c4, и по оценке у вас лучше. | по доске; по оценке движка | c2 is defended by d1; 5...d5 attacks c4. Engine: +1.29. |
| 8 | 1.e4 e5 2.Bc4 Nc6 3.Qf3 Nf6 4.Ne2 Bc5 | Конь с e2 держит поле d4: прыжок туда теперь даёт только размен коней, а не вилку. Вы выводите слона на c5, позиция примерно равна. | по доске; по оценке движка | d4 is attacked by the knight e2. Engine: -0.01. |
| 9 | 1.e4 e5 2.Bc4 Nc6 3.Qf3 Nf6 4.c3 Bc5 | Пешка c3 держит поле d4: конь туда не прыгнет. Вы выводите слона на c5, позиция примерно равна. | по доске; по оценке движка | d4 is attacked by the pawn c3. Engine: +0.32. |
| 10 | 1.e4 e5 2.Bc4 Nc6 3.Qf3 Nd4?? 4.Qxf7# | Так нельзя: прыгать на d4 рано, пока f7 открыт. Сначала конь g8 идёт на f6 и закрывает ферзю дорогу, иначе ферзь берёт на f7 с матом. | по доске | 4.Qxf7 is checkmate. After 3...Nf6 the queen f3 no longer attacks f7. |

## 2. Центральный дебют: конь без отступления (`center-game-nd4`), вы играете белыми

| # | Line | Text | Source | Checked |
| --- | --- | --- | --- | --- |
| 11 | Main: 1.e4 e5 2.d4 Nc6 3.d5 Nd4? 4.c3 Nb5 5.Bxb5 | Пешка c3 нападает на коня, а отступить ему некуда: все поля для него под ударом белых. С b5 его забирает слон. | по доске | Checked with chess.js directly: all 8 squares of the knight d4 are attacked by White. 5.Bxb5 captures an undefended knight. Engine: +7.03. |
| 12 | 1.e4 e5 2.d4 Nc6 3.d5 Nd4? 4.c3 Bc5 5.cxd4 Bxd4 6.Nf3 | Чёрные защищают коня слоном: пешка всё равно берёт коня. Слон отыгрывает пешку и сразу попадает под удар вашего коня с f3: вы выиграли коня за пешку. | по доске | 6.Nf3 attacks the bishop d4. Material at the end: +2. Engine: +7.18. |
| 13 | 1.e4 e5 2.d4 Nc6 3.d5 Nd4? 4.c3 Nf6 5.cxd4 | Чёрные бросают коня d4 и нападают на e4: пешка c3 забирает коня. | по доске | 5.cxd4 captures the knight; f6 attacks e4. Material at the end: +3. Engine: +6.59. |
| 14 | 1.e4 e5 2.d4 Nc6 3.d5 Nd4? 4.c3 Qh4 5.Nd2 | Ферзь с h4 напал на пешку e4. Сначала защитите её конём с d2: коню d4 всё равно некуда уйти, и по оценке у вас большой перевес. | по доске; по оценке движка | e4 is defended by d2. Checked with chess.js directly: every square of the knight d4 is still attacked by White. Engine: +6.86. |
| 15 | 1.e4 e5 2.d4 Nc6 3.d5 Bb4+? 4.c3 Bc5 5.dxc6 | Шах слоном не спасает коня c6: ход c3 закрывает короля и нападает на слона. Слон уходит, а пешка d5 берёт коня. | по доске | 4.c3 attacks b4. 5.dxc6 captures the knight. Material at the end: +3. Engine: +5.10. |
| 16 | 1.e4 e5 2.d4 Nc6 3.d5 Nce7 4.Nf3 | Конь отступает на e7: ловушки нет. Ваш конь выходит на f3 и нападает на пешку e5, по оценке у вас лучше. | по доске; по оценке движка | 4.Nf3 attacks e5. Engine: +0.79. |
| 17 | 1.e4 e5 2.d4 Nc6 3.d5 Nb4 4.a3 Na6 5.Nc3 | Конь прыгает на b4, но пешка a3 гонит его на край доски: по оценке у вас лучше. | по доске; по оценке движка | 4.a3 attacks b4. Engine: +1.03. |
| 18 | 1.e4 e5 2.d4 exd4 3.Nf3 | Чёрные берут на d4, и гнать пешкой d5 некого: ловушки нет. Конь с f3 нападает на пешку d4, позиция примерно равна. | по доске; по оценке движка | 3.Nf3 attacks d4. Engine: -0.08. |
| 19 | 1.e4 e5 2.d4 Nc6 3.d5 Na5 4.b4? Bxb4+ | Так нельзя: пешка b4 напала на коня a5, но сама стоит без защиты. Слон берёт её с шахом, по оценке у вас хуже. | по доске; по оценке движка | b4 is defended by nobody; 4...Bxb4+ is check. Engine: -1.19. |

## 3. Итальянская партия: конь под боем ферзя (`italian-ng5`), вы играете чёрными

| # | Line | Text | Source | Checked |
| --- | --- | --- | --- | --- |
| 20 | Main: 1.e4 e5 2.Nf3 Nc6 3.Bc4 Bc5 4.Ng5? Qxg5 5.d4 Qxg2 6.Rf1 Qxe4+ | Конь на g5 целит в f7, но поле g5 простреливает ваш ферзь: он просто забирает коня. Потом ферзь берёт пешку g2 с нападением на ладью и пешку e4 с шахом. | по доске | 4...Qxg5 captures an undefended knight. 5...Qxg2 attacks h1. 6...Qxe4+ is check. Material at the end: +5. Engine: +9.31. |
| 21 | 1.e4 e5 2.Nf3 Nc6 3.Bc4 Bc5 4.Ng5? Qxg5 5.d3 Qxg2 | Ход d3 открыл слона c1, и он нападает на вашего ферзя. Ферзь уходит с пользой: берёт пешку g2 и нападает на ладью h1. | по доске | After 5.d3 the bishop c1 attacks g5. 5...Qxg2 attacks h1. Engine: +8.41. |
| 22 | 1.e4 e5 2.Nf3 Nc6 3.Bc4 Bc5 4.Ng5? Qxg5 5.O-O Qd8 | Белые рокировались, и король защищает g2. Ферзь возвращается домой: у вас лишний конь. | по доске | g2 is defended by the king. Material at the end: +3. Engine: +6.16. |
| 23 | 1.e4 e5 2.Nf3 Nc6 3.Bc4 Bc5 4.Ng5? Qxg5 5.Bxf7+ Kxf7 6.Qf3+ Qf6 | Белые отдают ещё и слона ради шахов: король берёт его, а от шаха с f3 закрывается ферзь. У вас две лишние фигуры за пешку. | по доске | 6...Qf6 blocks the check. Material at the end: +5. Engine: +9.47. |
| 24 | 1.e4 e5 2.Nf3 Nc6 3.Bc4 d6 4.Ng5? Qxg5 5.d4 Qxg2 | С пешкой на d6 всё так же: ферзь забирает коня g5, а потом пешку g2 с нападением на ладью. | по доске | 4...Qxg5 captures an undefended knight; 5...Qxg2 attacks h1. Engine: +9.57. |
| 25 | 1.e4 e5 2.Nf3 Nc6 3.Bc4 Bc5 4.O-O Nf6 | Белые рокируют, и брать пока нечего. Вы выводите коня на f6, позиция примерно равна. | по доске; по оценке движка | No white piece is attacked and undefended before 4...Nf6. Engine: -0.24. |
| 26 | 1.e4 e5 2.Nf3 Nc6 3.Bc4 Bc5 4.d3 Nf6 | Белые играют d3, вы выводите коня. Запомните: теперь конь на f6 стоит между вашим ферзём и полем g5, и белого коня на g5 ферзь уже не заберёт. Позиция примерно равна. | по доске; по оценке движка | Checked with chess.js directly: f6 is between d8 and g5; with a knight there no black piece attacks g5. Engine: -0.27. |
| 27 | 1.e4 e5 2.Nf3 Nc6 3.Bc4 Bc5 4.Ng5? Qxg5 5.d4 exd4?? 6.Bxg5 | Так нельзя: ход d4 открыл слона c1, и ваш ферзь g5 под ударом. Сначала уведите ферзя, например на g2. | по доске | 6.Bxg5 captures the queen, defended by nobody. Engine: -7.57. |

## 4. Гамбит Теннисона: пешка f6 и шах с h5 (`tennison-ne5-f6`), вы играете белыми

| # | Line | Text | Source | Checked |
| --- | --- | --- | --- | --- |
| 28 | Main: 1.e4 d5 2.Nf3 dxe4 3.Ne5 f6? 4.Qh5+ g6 5.Nxg6 hxg6 6.Qxh8 | Ход f6 напал на коня, но открыл короля: на шах с h5 у чёрных один ответ, g6. Конь берёт эту пешку, и если пешка h7 берёт коня, ваш ферзь забирает ладью h8. | по доске | 4.Qh5+ leaves 1 legal move (g6). 6.Qxh8 captures an undefended rook. Engine: +3.83. |
| 29 | 1.e4 d5 2.Nf3 dxe4 3.Ne5 f6? 4.Qh5+ g6 5.Nxg6 Kd7 6.Nxh8 | Король уходит на d7 и не трогает коня: конь забирает ладью h8. | по доске | 6.Nxh8 captures an undefended rook. Material at the end: +5. Engine: +9.29. |
| 30 | 1.e4 d5 2.Nf3 dxe4 3.Ne5 f6? 4.Qh5+ g6 5.Nxg6 h6?? 6.Ne5# | Чёрные не берут коня: он уходит на e5 и открывает шах от ферзя. Поля d7 и f7 бьёт конь, остальные заняты: это мат. Шах даёт ферзь, поэтому взять коня пешкой f6 не помогает. | по доске | 6.Ne5 is checkmate: d7 and f7 covered by the knight, d8, e7, f8 blocked. |
| 31 | 1.e4 d5 2.Nf3 dxe4 3.Ne5 Nf6 4.d4 | Чёрный конь выходит на f6 и держит поле h5: шаха не будет. Лишняя пешка у чёрных, по оценке у вас хуже. | по доске; по оценке движка | f6 attacks h5. Material at the end: -1. Engine: -1.21. |
| 32 | 1.e4 d5 2.Nf3 dxe4 3.Ne5 Qd5 4.d4 | Ферзь нападает на коня e5, вы защищаете его пешкой d4. Лишняя пешка у чёрных, по оценке у вас хуже. | по доске; по оценке движка | 3...Qd5 attacks e5, defended by d4. Material at the end: -1. Engine: -0.53. |
| 33 | 1.e4 d5 2.Nf3 dxe4 3.Ne5 Nd7 4.Nc4 | Чёрные предлагают размен коней, вы отходите на c4. Лишняя пешка у чёрных, по оценке у вас хуже. | по доске; по оценке движка | d7 attacks e5. Material at the end: -1. Engine: -1.30. |
| 34 | 1.e4 d5 2.Nf3 dxe4 3.Ne5 f6? 4.Qh5+ g6 5.Nxg6 hxg6 6.Qxg6+? Kd7 | Так нельзя: шах на g6 выглядит сильно, но король уйдёт на d7, а ладью h8 ферзь уже не достаёт. Берите ладью сразу. | по доске | Checked with chess.js directly: after 6...Kd7 no white piece attacks h8. Engine: -1.64. |

## 5. Центральный дебют: пешка f6 открыла короля (`center-game-f6`), вы играете белыми

| # | Line | Text | Source | Checked |
| --- | --- | --- | --- | --- |
| 35 | Main: 1.e4 e5 2.d4 f6 3.dxe5 fxe5? 4.Qh5+ g6 5.Qxe5+ Qe7 6.Qxh8 | Ход f6 открыл короля: когда чёрные взяли на e5, ферзь даёт шах с h5. Если чёрные закроются пешкой g6, ферзь возьмёт на e5 с шахом, нападёт на ладью h8 и следующим ходом заберёт её. | по доске | 5.Qxe5+ is check and attacks h8. 6.Qxh8 captures an undefended rook. Engine: +7.87. |
| 36 | 1.e4 e5 2.d4 f6 3.dxe5 fxe5? 4.Qh5+ Ke7 5.Qxe5+ Kf7 6.Bc4+ Kg6 7.Qf5# | Король выходит на e7. Два шаха, ферзём на e5 и слоном с c4, гонят его на g6, и ферзь ставит мат с f5 под защитой пешки e4. | по доске | 5.Qxe5+ and 6.Bc4+ are checks. 7.Qf5 is checkmate, defended by e4. |
| 37 | 1.e4 e5 2.d4 f6 3.dxe5 fxe5? 4.Qh5+ Ke7 5.Qxe5+ Kf7 6.Bc4+ d5 7.Bxd5+ | Чёрные закрылись от слона пешкой d5: слон берёт её с шахом, и по оценке у вас большой перевес. | по доске; по оценке движка | 7.Bxd5+ is check. Engine: +10.01. |
| 38 | 1.e4 e5 2.d4 f6 3.dxe5 fxe5? 4.Qh5+ g6 5.Qxe5+ Be7 6.Qxh8 | Чёрные закрылись слоном: ладья h8 всё равно без защиты, и ферзь её забирает. | по доске | 6.Qxh8 captures an undefended rook. Engine: +10.18. |
| 39 | 1.e4 e5 2.d4 f6 3.dxe5 Nc6 4.Nf3 | Чёрные не берут на e5 сразу, а нападают на эту пешку ещё и конём. Вы защищаете её своим конём, по оценке у вас лучше. | по доске; по оценке движка | c6 and f6 attack e5, f3 defends it. Engine: +1.74. |
| 40 | 1.e4 e5 2.d4 f6 3.dxe5 Bb4+ 4.c3 Bc5 | Чёрные дают шах слоном: пешка c3 закрывает короля и прогоняет слона. У вас лишняя пешка и по оценке большой перевес. | по доске; по оценке движка | 4.c3 attacks b4. Material at the end: +1. Engine: +2.05. |
| 41 | 1.e4 e5 2.d4 exd4 3.Nf3 | Чёрные берут на d4, а не защищают e5: ловушки нет. Конь с f3 нападает на пешку d4, позиция примерно равна. | по доске; по оценке движка | 3.Nf3 attacks d4. Engine: -0.08. |

## 6. Защита Алехина: конь ушёл на e4 (`alekhine-ne4`), вы играете белыми

| # | Line | Text | Source | Checked |
| --- | --- | --- | --- | --- |
| 42 | Main: 1.e4 Nf6 2.e5 Ne4?! 3.d3 Nc5 4.d4 Ne4? 5.f3 Ng5 6.Bxg5 | Пешка d4 гонит коня с c5, и он возвращается на e4. Теперь на него нападает пешка f3, а все поля для отхода под ударом белых: с g5 коня забирает слон. | по доске | Checked with chess.js directly: after 5.f3 all 8 squares of the knight e4 are attacked by White. 6.Bxg5 captures an undefended knight. Engine: +7.69. |
| 43 | 1.e4 Nf6 2.e5 Ne4?! 3.d3 Nc5 4.d4 Ne4? 5.f3 e6 6.fxe4 Qh4+ 7.Ke2 Qxe4+ 8.Be3 | Чёрные отдают коня ради шахов ферзём: король отходит на e2, от второго шаха закрывается слон. По оценке у вас большой перевес. | по доске; по оценке движка | 6.fxe4 captures the knight. 8.Be3 blocks the check. Material at the end: +2. Engine: +6.17. |
| 44 | 1.e4 Nf6 2.e5 Ne4?! 3.d3 Ng5? 4.Bxg5 | Ход d3 открыл дорогу слону c1: он забирает коня g5. | по доске | 4.Bxg5 captures an undefended knight. Engine: +6.79. |
| 45 | 1.e4 Nf6 2.e5 Ne4?! 3.d3 Nxf2? 4.Kxf2 | Конь берёт на f2 и нападает на ферзя и ладью, но сам стоит без защиты: король его забирает. | по доске | f2 attacks d1 and h1; defended by nobody. Engine: +3.94. |
| 46 | 1.e4 Nf6 2.e5 Ne4?! 3.d3 Nc5 4.d4 d6? 5.dxc5 | Чёрные напали на e5 и забыли о коне c5: пешка d4 его забирает. | по доске | 4...d6 attacks e5. 5.dxc5 captures the knight. Engine: +6.73. |
| 47 | 1.e4 Nf6 2.e5 Ng4? 3.Qxg4 | Конь прыгает на g4 под удар ферзя d1: берите его. | по доске | g4 is defended by nobody. Engine: +6.52. |
| 48 | 1.e4 Nf6 2.e5 Ne4?! 3.d3 Nc5 4.d4 Ne6 5.d5 Nc5 6.Nf3 | Конь отходит на e6, и вы снова гоните его пешкой. Выиграть коня не получилось, но по оценке у вас лучше. | по доске; по оценке движка | 5.d5 attacks e6; c5 is not attacked by White. Engine: +1.51. |
| 49 | 1.e4 Nf6 2.e5 Nd5 3.d4 d6 4.Nf3 | Правильно отходить на d5: ловушки нет. Пешку e5 вы защищаете пешкой d4 и конём, по оценке у вас лучше. | по доске; по оценке движка | e5 is defended by d4 and f3. Engine: +0.58. |

## 7. Гамбит Теннисона: слон на g6 и ферзь (`tennison-bg6`), вы играете белыми

| # | Line | Text | Source | Checked |
| --- | --- | --- | --- | --- |
| 50 | Main: 1.e4 d5 2.Nf3 dxe4 3.Ng5 Nf6 4.d3 exd3 5.Bxd3 h6? 6.Nxf7 Kxf7 7.Bg6+ Kxg6 8.Qxd8 | Конь берёт на f7 и нападает на ферзя и ладью, король забирает коня. Тогда слон даёт шах с g6 и открывает линию d: куда бы ни пошёл король, ваш ферзь забирает ферзя d8. | по доске | 6.Nxf7 attacks d8 and h8. Checked with chess.js directly: after 7.Bg6+ Black has 3 legal moves (Kg8, Kxg6, Ke6), and 8.Qxd8 is legal after each; d8 is defended by nobody. Engine: +4.00. |
| 51 | 1.e4 d5 2.Nf3 dxe4 3.Ng5 Nf6 4.d3 exd3 5.Bxd3 h6? 6.Nxf7 Qd5 7.Nxh8 | Чёрные не берут коня, а уводят ферзя: конь забирает ладью h8. | по доске | 7.Nxh8 captures an undefended rook. Engine: +7.76. |
| 52 | 1.e4 d5 2.Nf3 dxe4 3.Ng5 Nf6 4.d3 exd3 5.Bxd3 g6 6.Nxf7 Kxf7? 7.Bxg6+ hxg6 8.Qxd8 | Ход g6 ловушку не снимает: если король берёт коня, слон бьёт на g6 с шахом, и ферзь d8 остаётся без защиты. | по доске | 7.Bxg6+ is check; 8.Qxd8 captures an undefended queen. Engine: +4.53. |
| 53 | 1.e4 d5 2.Nf3 dxe4 3.Ng5 Nf6 4.d3 exd3 5.Bxd3 Bg4 6.Nxf7 Bxd1 7.Nxd8 | Слон напал на вашего ферзя, но конь всё равно берёт на f7 и нападает на ферзя чёрных. Ферзи уходят с доски, позиция примерно равна. | по доске; по оценке движка | 5...Bg4 attacks d1; 6.Nxf7 attacks d8. Material at the end: 0. Engine: 0.00. |
| 54 | 1.e4 d5 2.Nf3 dxe4 3.Ng5 Nf6 4.d3 exd3 5.Bxd3 Nc6 6.O-O | Конь с c6 защищает ферзя d8, поэтому жертва не проходит. Лишняя пешка у чёрных, по оценке у вас хуже. | по доске; по оценке движка | c6 attacks d8. Material at the end: -1. Engine: -1.01. |
| 55 | 1.e4 d5 2.Nf3 dxe4 3.Ng5 e5 4.Nxe4 f5 | Чёрные играют e5: вы отыгрываете пешку, но ход f5 нападает на вашего коня, и по оценке у вас хуже. | по доске; по оценке движка | 4.Nxe4 captures a pawn; 4...f5 attacks e4. Engine: -0.86. |
| 56 | 1.e4 d5 2.Nf3 dxe4 3.Ng5 Nf6 4.d3 exd3 5.Bxd3 e5 6.Nxf7? Kxf7 7.Bg6+ hxg6 8.Qxd8 Bb4+ | Так нельзя, когда у чёрных пешка на e5: слон f8 выходит на b4 с шахом и открывает ладью h8. Она нападает на вашего ферзя, и спасти его нельзя. | по доске | 8...Bb4+ is check; h8 attacks d8. Checked with chess.js directly: after each of the 8 legal moves Black can take the queen. Engine: -6.32. |

## 8. Гамбит Фрома: мат слоном на g3 (`froms-gambit-mate`), вы играете чёрными

| # | Line | Text | Source | Checked |
| --- | --- | --- | --- | --- |
| 57 | Main: 1.f4 e5 2.fxe5 d6 3.exd6 Bxd6 4.Nc3?? Qh4+ 5.g3 Qxg3+ 6.hxg3 Bxg3# | На шах с h4 у белых один ответ, g3. Ферзь берёт эту пешку, и пешка h2 обязана взять ферзя. Слон ставит мат с g3: поле f2 бьёт он сам, остальные заняты белыми фигурами. | по доске | 4...Qh4+ and 5...Qxg3+ leave 1 legal move each. 6...Bxg3 is checkmate: f2 covered by the bishop, d1, d2, e2, f1 blocked. |
| 58 | 1.f4 e5 2.fxe5 d6 3.exd6 Bxd6 4.d4? Qh4+ 5.g3 Bxg3+ 6.hxg3 Qxh1 | После d4 жертва ферзя на g3 мата не даёт: король уйдёт на d2. Поэтому на g3 с шахом бьёт слон, и если пешка h2 возьмёт его, ферзь заберёт ладью h1. | по доске | Checked with chess.js directly: after 5...Qxg3+ 6.hxg3 Bxg3+ White has 1 legal move (Kd2). 5...Bxg3+ is check. 6...Qxh1 captures an undefended rook. Material at the end: +2. Engine: +3.54. |
| 59 | 1.f4 e5 2.fxe5 d6 3.exd6 Bxd6 4.d4? Qh4+ 5.g3 Bxg3+ 6.Kd2 Qxd4# | Белые не берут слона, а уводят короля на d2: ферзь берёт пешку d4 с матом. | по доске | 6...Qxd4 is checkmate. |
| 60 | 1.f4 e5 2.fxe5 d6 3.exd6 Bxd6 4.e4? Qh4+ 5.Ke2 Qxe4+ | После e4 король уходит от шаха на e2. Ферзь берёт пешку e4 с новым шахом, по оценке у вас большой перевес. | по доске; по оценке движка | 5...Qxe4+ is check. Engine: +9.46. |
| 61 | 1.f4 e5 2.fxe5 d6 3.exd6 Bxd6 4.Nf3 Nf6 | Белые отвечают правильно: их конь с f3 держит поле h4, и шаха нет. Лишняя пешка у белых, по оценке у вас хуже. | по доске; по оценке движка | f3 attacks h4. Material at the end: -1. Engine: -0.55. |
| 62 | 1.f4 e5 2.fxe5 d6 3.Nf3 dxe5 4.Nxe5 Bd6 | Белые не берут на d6, а выводят коня. Ваш слон нападает на коня e5: лишняя пешка у белых, но позиция примерно равна. | по доске; по оценке движка | 4...Bd6 attacks e5. Material at the end: -1. Engine: -0.44. |
| 63 | 1.f4 e5 2.fxe5 d6 3.exd6 Bxd6 4.Nf3 Qh4+?? 5.Nxh4 | Так нельзя: когда белый конь стоит на f3, он забирает ферзя h4. | по доске | 5.Nxh4 captures an undefended queen. Engine: -8.93. |

## 9. Детский мат: новые варианты (`scholars-mate`), вы играете белыми

| # | Line | Text | Source | Checked |
| --- | --- | --- | --- | --- |
| 64 | 1.e4 e5 2.Qh5 Bc5?? 3.Qxe5+ Ne7 4.Qxc5 | Чёрные вывели слона и не защитили e5: ферзь берёт пешку с шахом и нападает на слона c5. Чёрные закрылись от шаха конём, и ферзь забирает слона. | по доске | 3.Qxe5+ is check and attacks c5. 4.Qxc5 captures an undefended bishop. Engine: +7.34. |
| 65 | 1.e4 e5 2.Qh5 Bc5?? 3.Qxe5+ Qe7 4.Qxg7 | Чёрные закрылись ферзём, и он защищает слона c5. Берите пешку g7: ферзь нападает на ладью h8, и по оценке у вас большой перевес. | по доске; по оценке движка | c5 is defended by e7. 4.Qxg7 attacks h8. Engine: +4.95. |
| 66 | 1.e4 e5 2.Qh5 d6 3.Bc4 Nf6?? 4.Qxf7# | Пешка d6 защитила e5, но не f7. Конь напал на ферзя, а f7 по-прежнему защищает только король: ферзь ставит там мат. | по доске | 4.Qxf7 is checkmate. |
| 67 | 1.e4 e5 2.Bc4 Bc5 3.Qh5 g6?? 4.Qxe5+ Ne7 5.Qxh8+ | Ферзь нападает и на f7, и на e5. Ход g6 закрыл его от f7, но не от e5: ферзь берёт пешку с шахом и забирает ладью h8. | по доске | 3.Qh5 attacks f7 and e5. 4.Qxe5+ is check and attacks h8. Engine: mate in 10. |
| 68 | 1.e4 e5 2.Bc4 Bc5 3.Qh5 Nf6?? 4.Qxf7# | Слон чёрных стоит на c5, а удар по f7 тот же: конь напал на ферзя и не защитил f7, мат. | по доске | 4.Qxf7 is checkmate. |
| 69 | 1.e4 e5 2.Bc4 Bc5 3.Qh5 Qe7 4.Nf3 | Чёрный ферзь с e7 защищает сразу f7 и e5: мата нет, позиция примерно равна. | по доске; по оценке движка | e7 attacks f7 and e5. Engine: -0.22. |
| 70 | 1.e4 e5 2.Bc4 Bc5 3.Qh5 Nh6 4.d4 | Конь с h6 защитил f7: мата нет. Но ход d4 нападает на слона c5 и открывает вашего слона c1, который смотрит на коня h6. По оценке у вас большой перевес. | по доске; по оценке движка | h6 attacks f7. 4.d4 attacks c5; c1 attacks h6. Engine: +6.40. |

## 10. Защита от детского мата: новые варианты (`scholars-mate-defence`), вы играете чёрными

| # | Line | Text | Source | Checked |
| --- | --- | --- | --- | --- |
| 71 | 1.e4 e5 2.Qh5 Bc5?? 3.Qxe5+ | Так нельзя: пешка e5 осталась без защиты. Ферзь берёт её с шахом и нападает на слона c5. | по доске | 3.Qxe5+ is check and attacks c5. Engine: -3.44. |
| 72 | 1.e4 e5 2.Bc4 Bc5 3.Qh5 g6?? 4.Qxe5+ | Так нельзя: ферзь нападает не только на f7, но и на e5. Он берёт эту пешку с шахом и нападает на ладью h8. | по доске | 4.Qxe5+ is check and attacks h8. Engine: -8.73. |
| 73 | 1.e4 e5 2.Bc4 Bc5 3.Qh5 Nf6?? 4.Qxf7# | Так нельзя: конь напал на ферзя, но не защитил f7, и ферзь ставит там мат. | по доске | 4.Qxf7 is checkmate. |
| 74 | 1.e4 e5 2.Qh5 d6 3.Bc4 Nf6?? 4.Qxf7# | Так нельзя: пешка d6 защитила e5, но f7 защищает только король. Конь на f6 этого не меняет, и ферзь ставит на f7 мат. | по доске | 4.Qxf7 is checkmate. |

## The owner's changes (2026-12-23)

- Text 26 could be read in two ways ("закрывает ферзю поле g5"). The new wording is the owner's.

## Independent review (2026-12-23)

A fresh context replayed every line, tested every claim with chess.js and compared every evaluation word
with the stored number. Changed after it, each claim checked again:

- Text 58 said that there is no mate after 4.d4. There is one in the line itself: 5.g3 Bxg3+ 6.Kd2 Qxd4#. The text
  is new, and so is the line (text 59).
- Text 8: the jump to d4 is not impossible after 4.Ne2, it only trades knights.
- Text 52: 5...g6 does help Black; only taking the knight does not.
- Text 39: the extra pawn lasts one move, so it is not named any more.
- Texts 12, 30, 31, 35, 61, 63, 66 and 69 say whose piece it is, who takes, or why a capture does not help.
- The ideas of `italian-ng5` (the knight on g5 is free only while the bishop c1 is shut in) and of
  `froms-gambit-mate` (the h2-pawn leaves its post, it was never in the way).
