// The pieces of the big map: a chess set, six variations of its officers, a ship, and those who are in
// nobody's army. How they move is in moves.ts.
//
// A number is never given twice: the journal still holds battles with the pieces of the older rules
// (2, 7 to 10 and 12 to 25), and their names are in the texts.

export const KING = 1;
export const KNIGHT = 3;
export const BISHOP = 4;
export const ROOK = 5;
export const QUEEN = 6;
export const FRIGATE = 11;
/** Nobody's: they belong to the pirates. */
export const PIRATE = 26;
export const PIRATE_SHIP = 27;
/** The trump of the bot on the level with the kraken. */
export const KRAKEN = 28;
export const PAWN = 29;
/** A rook whose shield holds a blow. */
export const BASTION = 30;
/** A rook that also shoots over everything; the shell comes down a turn later. */
export const THUNDERER = 31;
/** A knight that sometimes leaps twice as far. */
export const PETREL = 32;
/** A knight that draws an enemy to itself. */
export const SIREN = 33;
/** A bishop that can also do what a piece next to it can. */
export const MOCKINGBIRD = 34;
/** A bishop that freezes an enemy for a turn. */
export const FROST = 35;

/** Where a piece can stand: on land or on water. */
export type Home = 'land' | 'water';

export interface Kind {
  /** As at chess; a variation counts as much as the officer it stands for. */
  price: number;
  home: Home;
  /** It takes by coming to a cell. */
  bites: boolean;
  /** How far it sees. */
  sight: number;
  /** Places for passengers. */
  room: number;
  /** Own turns until the ability can be used again, the one in which it was used among them. */
  rest: number;
  /** The officer it stands for and moves like; itself for everybody else. */
  base: number;
}

const kind = (base: number, price: number, more: Partial<Kind> = {}): Kind => ({
  price,
  home: 'land',
  bites: true,
  sight: 2,
  room: 0,
  rest: 0,
  base,
  ...more,
});

const NOBODY = kind(0, 0, { bites: false });

const KINDS: Readonly<Record<number, Kind>> = {
  [KING]: kind(KING, 0),
  [PAWN]: kind(PAWN, 1, { sight: 1 }),
  [KNIGHT]: kind(KNIGHT, 3, { sight: 3 }),
  [BISHOP]: kind(BISHOP, 3),
  [ROOK]: kind(ROOK, 5),
  [QUEEN]: kind(QUEEN, 9),
  [FRIGATE]: kind(FRIGATE, 3, { home: 'water', sight: 3, room: 2 }),
  [BASTION]: kind(ROOK, 5, { rest: 4 }),
  [THUNDERER]: kind(ROOK, 5, { rest: 4 }),
  [PETREL]: kind(KNIGHT, 3, { rest: 4, sight: 3 }),
  [SIREN]: kind(KNIGHT, 3, { rest: 4, sight: 3 }),
  [MOCKINGBIRD]: kind(BISHOP, 3),
  [FROST]: kind(BISHOP, 3, { rest: 4 }),
  [PIRATE]: kind(PIRATE, 2),
  [PIRATE_SHIP]: kind(PIRATE_SHIP, 4, { home: 'water' }),
  [KRAKEN]: kind(KRAKEN, 12, { home: 'water', bites: false, sight: 4 }),
};

export const kindOf = (number: number): Kind => KINDS[number] ?? NOBODY;
export const priceOf = (number: number): number => kindOf(number).price;
/** The officer a piece moves like. */
export const baseOf = (number: number): number => kindOf(number).base;

/** What can stand in for an officer. */
export const VARIATIONS: Readonly<Record<number, readonly [number, number]>> = {
  [ROOK]: [BASTION, THUNDERER],
  [KNIGHT]: [PETREL, SIREN],
  [BISHOP]: [MOCKINGBIRD, FROST],
};
export const ALL_VARIATIONS: readonly number[] = [BASTION, THUNDERER, PETREL, SIREN, MOCKINGBIRD, FROST];
export const isVariation = (number: number): boolean => ALL_VARIATIONS.includes(number);

/** What a pawn can become, the usual choice first. */
export const PROMOTIONS: readonly number[] = [QUEEN, ROOK, BISHOP, KNIGHT];

/** Blows on its head that kill the kraken. */
export const KRAKEN_LIVES = 3;
/** What every blow on the head of the kraken brings. */
export const HEAD_PRICE = 2;

/** Without any of these a side cannot win any more: nobody left to take the castle. */
export const isFighter = (number: number): boolean => number !== KING && kindOf(number).home === 'land' && kindOf(number).bites;

/** Long moves end here, as on a board of eight. */
export const REACH = 7;
