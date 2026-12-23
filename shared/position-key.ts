// A short number for a chess position, for the opening book of the game review. Shared by the
// script that writes the book and by the app that asks it.

/** FNV-1a, 32 bits. */
export function fnv1a(text: string): number {
  let value = 0x811c9dc5;
  for (let index = 0; index < text.length; index++) {
    value ^= text.charCodeAt(index);
    value = Math.imul(value, 0x01000193) >>> 0;
  }
  return value;
}

/** Pieces, side to move, castling and en passant: the move counters do not make another position. */
export function positionKey(fen: string): number {
  return fnv1a(fen.split(' ', 4).join(' '));
}

export interface OpeningBook {
  /** Where the positions come from. */
  source: string;
  positions: number;
  /** Sorted 32-bit keys, little endian, as base64. */
  keys: string;
}

export function readBook(book: OpeningBook): Set<number> {
  const bytes = Uint8Array.from(atob(book.keys), (char) => char.charCodeAt(0));
  const view = new DataView(bytes.buffer);
  const keys = new Set<number>();
  for (let offset = 0; offset < bytes.length; offset += 4) keys.add(view.getUint32(offset, true));
  return keys;
}
