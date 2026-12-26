// The picture on the card in «Ещё»: the sea as the player has found it, with their own pieces on it.

import { keepDoorPhoto } from '../../storage/door';

const [WIDE, HIGH] = [720, 300];

/** Takes the board out of the canvas while it is still drawn: its middle and its width, in points of the canvas. */
export function takePhoto(canvas: HTMLCanvasElement, [x, y]: readonly [number, number], size: number): void {
  const photo = document.createElement('canvas');
  [photo.width, photo.height] = [WIDE, HIGH];
  const context = photo.getContext('2d');
  if (!context) return;
  const high = (size * HIGH) / WIDE;
  context.drawImage(canvas, x - size / 2, y - high / 2, size, high, 0, 0, WIDE, HIGH);
  photo.toBlob(
    (blob) => {
      if (!blob) return;
      const reader = new FileReader();
      reader.onload = () => keepDoorPhoto(String(reader.result));
      reader.readAsDataURL(blob);
    },
    'image/jpeg',
    0.84,
  );
}
