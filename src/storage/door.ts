// Whether the way to the hidden mode was found, and what it looked like then. It is no progress: it is
// kept apart from the database of the trainer and never gets into the progress file.

import { DATABASE_NAME } from '../build-info';

const [FOUND, PHOTO] = [`${DATABASE_NAME}#door`, `${DATABASE_NAME}#door-photo`];

const read = (key: string): string | null => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
const write = (key: string, value: string): void => {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Then it has to be found again, or the card has no picture.
  }
};

export const doorFound = (): boolean => read(FOUND) !== null;
export const keepDoor = (): void => write(FOUND, '1');

/** The sea on the back of the board, as the player has seen it: a picture as an address. */
export const doorPhoto = (): string | undefined => read(PHOTO) ?? undefined;
export const keepDoorPhoto = (photo: string): void => write(PHOTO, photo);

/** For trying it out: the screws come again after the next lost game. */
export function forgetDoor(): void {
  try {
    localStorage.removeItem(FOUND);
    localStorage.removeItem(PHOTO);
  } catch {
    // Nothing was kept.
  }
}
