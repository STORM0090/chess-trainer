import type { Color } from '../core/chess-helpers';
import { kindAt, placeFor, type Start } from '../core/storm';
import { fmt, t } from '../i18n';

/** "Конь g1", for Black "Конь g8". */
export const stormName = (start: Start, side: Color = 'white'): string =>
  fmt(t.storm.name, { piece: t.pieces.names[kindAt(start)], square: placeFor(start, side) });

/** The same inside a sentence: "конь g1". */
export const stormNameInside = (start: Start, side?: Color): string => {
  const name = stormName(start, side);
  return name.charAt(0).toLocaleLowerCase('ru') + name.slice(1);
};
