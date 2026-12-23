// Our own digits. Each is a line in a box 0.6 wide and 1 high; the picture made of them holds for
// every point how far the nearest line is, so the edges stay sharp at any size.

import { outline } from '../shape.ts';

export type Digits = Record<string, string>;

/** Round, as on an old instrument. */
export const ROUND: Digits = {
  0: 'M.3 .93C.49 .93 .53 .74 .53 .5C.53 .26 .49 .07 .3 .07C.11 .07 .07 .26 .07 .5C.07 .74 .11 .93 .3 .93',
  1: 'M.14 .75L.35 .93L.35 .07',
  2: 'M.08 .7C.08 .85 .17 .93 .3 .93C.44 .93 .52 .84 .52 .71C.52 .5 .3 .38 .08 .07L.54 .07',
  3: 'M.09 .79C.13 .88 .2 .93 .3 .93C.42 .93 .5 .85 .5 .73C.5 .61 .41 .53 .27 .53C.44 .53 .53 .43 .53 .3C.53 .16 .43 .07 .3 .07C.17 .07 .09 .14 .07 .26',
  4: 'M.42 .07L.42 .93L.05 .3L.57 .3',
  5: 'M.49 .93L.14 .93L.11 .54C.17 .59 .23 .61 .3 .61C.44 .61 .53 .5 .53 .34C.53 .17 .43 .07 .29 .07C.18 .07 .1 .13 .07 .23',
  6: 'M.48 .84C.44 .9 .39 .93 .32 .93C.15 .93 .07 .75 .07 .42C.07 .19 .15 .07 .3 .07C.44 .07 .53 .17 .53 .32C.53 .47 .44 .57 .31 .57C.2 .57 .11 .5 .07 .38',
  7: 'M.07 .93L.53 .93C.36 .66 .26 .4 .23 .07',
  8: 'M.3 .54C.41 .54 .49 .62 .49 .735C.49 .85 .41 .93 .3 .93C.19 .93 .11 .85 .11 .735C.11 .62 .19 .54 .3 .54C.44 .54 .53 .44 .53 .305C.53 .16 .43 .07 .3 .07C.17 .07 .07 .16 .07 .305C.07 .44 .16 .54 .3 .54',
  9: 'M.12 .16C.16 .1 .21 .07 .28 .07C.45 .07 .53 .25 .53 .58C.53 .81 .45 .93 .3 .93C.16 .93 .07 .83 .07 .68C.07 .53 .16 .43 .29 .43C.4 .43 .49 .5 .53 .62',
};

/** Struck by lightning: only straight cuts, and the seven is a bolt. */
export const STRUCK: Digits = {
  0: 'M.2 .93L.53 .93L.53 .22L.4 .07L.07 .07L.07 .78L.2 .93',
  1: 'M.12 .72L.33 .93L.33 .07',
  2: 'M.07 .8L.2 .93L.53 .93L.53 .62L.07 .28L.07 .07L.53 .07',
  3: 'M.07 .93L.53 .93L.26 .56L.53 .42L.53 .2L.4 .07L.07 .07',
  4: 'M.44 .07L.44 .5M.28 .93L.07 .3L.56 .3',
  5: 'M.53 .93L.09 .93L.07 .55L.4 .6L.53 .45L.53 .2L.4 .07L.07 .07',
  6: 'M.42 .93L.07 .46L.07 .2L.2 .07L.4 .07L.53 .2L.53 .4L.4 .52L.12 .52',
  7: 'M.07 .93L.53 .93L.27 .5L.44 .5L.17 .04',
  8: 'M.2 .93L.42 .93L.5 .82L.5 .66L.37 .53L.2 .53L.09 .66L.09 .82L.2 .93M.2 .53L.07 .38L.07 .2L.2 .07L.4 .07L.53 .2L.53 .38L.37 .53',
  9: 'M.18 .07L.53 .54L.53 .8L.4 .93L.2 .93L.07 .8L.07 .6L.2 .48L.48 .48',
};

/** Free room around the text, in heights of a digit. The light of the digits needs it. */
export const MARGIN = 0.3;
/** From one digit to the next. */
export const STEP = 0.74;
/** The picture knows distances up to this. */
export const FAR = 0.3;

export interface DigitPicture {
  width: number;
  height: number;
  /** 128 at the edge of a line, less inside. */
  data: Uint8Array;
  /** The size of the whole picture in heights of a digit. */
  wide: number;
  high: number;
}

/** The text as a picture. `half` is half the thickness of the lines. */
export function drawDigits(text: string, digits: Digits, half: number, height = 96): DigitPicture {
  const lines: number[][] = [];
  [...text].forEach((letter, i) => {
    let last: [number, number] | undefined;
    for (const { at, before } of outline(digits[letter] ?? '', 0.2)) {
      // Every M starts a new line.
      const start = before[0] === 0 && before[1] === 0;
      const here: [number, number] = [MARGIN + i * STEP + at[0], MARGIN + at[1]];
      if (!start && last) lines.push([...last, ...here]);
      last = here;
    }
  });
  const wide = 2 * MARGIN + (text.length - 1) * STEP + 0.6;
  const high = 2 * MARGIN + 1;
  const width = Math.round((height * wide) / high);
  const near = new Float32Array(width * height).fill(9);
  const [dense, reach] = [height / high, half + FAR];
  for (const [ax = 0, ay = 0, bx = 0, by = 0] of lines) {
    const [ex, ey] = [bx - ax, by - ay];
    const long = ex * ex + ey * ey || 1;
    const [top, right] = [Math.min(height, Math.ceil((Math.max(ay, by) + reach) * dense)), Math.min(width, Math.ceil((Math.max(ax, bx) + reach) * dense))];
    for (let row = Math.max(0, Math.floor((Math.min(ay, by) - reach) * dense)); row < top; row++) {
      for (let column = Math.max(0, Math.floor((Math.min(ax, bx) - reach) * dense)); column < right; column++) {
        const [qx, qy] = [(column + 0.5) / dense - ax, (row + 0.5) / dense - ay];
        const share = Math.min(1, Math.max(0, (qx * ex + qy * ey) / long));
        const far = Math.sqrt((qx - ex * share) ** 2 + (qy - ey * share) ** 2);
        const at = row * width + column;
        if (far < (near[at] ?? 0)) near[at] = far;
      }
    }
  }
  const data = Uint8Array.from(near, (far) => Math.round(128 + 127 * Math.min(1, Math.max(-1, (far - half) / FAR))));
  return { width, height, data, wide, high };
}
