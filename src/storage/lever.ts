// Whether the lever of the hidden mode was found. It is no progress: it is kept apart from the database
// of the trainer and never gets into the progress file.

import { DATABASE_NAME } from '../build-info';

const KEY = `${DATABASE_NAME}#lever`;

export function leverFound(): boolean {
  try {
    return localStorage.getItem(KEY) !== null;
  } catch {
    return false;
  }
}

export function keepLever(): void {
  try {
    localStorage.setItem(KEY, '1');
  } catch {
    // Then it has to be found again.
  }
}
