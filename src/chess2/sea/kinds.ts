// The pieces of the big map: what each one costs, carries, sees and may do. How they move is in moves.ts.

export const KING = 1;
export const SOLDIER = 2;
export const KNIGHT = 3;
export const BISHOP = 4;
export const ROOK = 5;
export const QUEEN = 6;
export const JOKER = 7;
export const EAGLE = 8;
export const HEDGEHOG = 9;
export const SCOUT = 10;
export const FRIGATE = 11;
export const TURTLE = 12;
export const DIVER = 13;
export const FIRESHIP = 14;
export const MORTAR = 15;
export const SHIELD = 16;
export const BLIZZARD = 17;
export const RHINO = 18;
export const MAGNET = 19;
export const CONJURER = 20;
export const DRUMMER = 21;
export const BEAVER = 22;
export const CATAPULT = 23;
export const MINER = 24;
export const LAMPLIGHTER = 25;
/** Nobody's: they belong to the pirates. */
export const PIRATE = 26;
export const PIRATE_SHIP = 27;
/** The trump of the bot on the level with the kraken. It cannot be hired. */
export const KRAKEN = 28;

/** Where a piece can stand: on land, on water, or on both. */
export type Home = 'land' | 'water' | 'both';

export interface Kind {
  price: number;
  home: Home;
  /** Its blow does not notice a shield; magnets do not move it, it takes both places on a ship. */
  heavy: boolean;
  /** It takes by coming to a cell. */
  bites: boolean;
  /** Slow pieces walk three cells when nobody is in sight. */
  marches: boolean;
  /** How far it sees. */
  sight: number;
  /** Places for passengers. */
  room: number;
  /** Light blows its shield holds when it is new. */
  shield: number;
  /** Turns until the ability can be used again. */
  rest: number;
  /** How many of them an army may have; 0 for what cannot be chosen. */
  most: number;
}

const kind = (price: number, more: Partial<Kind> = {}): Kind => ({
  price,
  home: 'land',
  heavy: false,
  bites: true,
  marches: false,
  sight: 2,
  room: 0,
  shield: 0,
  rest: 0,
  most: 2,
  ...more,
});

const slow = (price: number, more: Partial<Kind> = {}): Kind => kind(price, { marches: true, ...more });

/** By number. The first one is nobody. */
export const KINDS: readonly Kind[] = [
  kind(0, { most: 0 }),
  /* king */ kind(0, { most: 0 }),
  /* soldier */ slow(1, { sight: 1, most: 8 }),
  /* knight */ kind(3),
  /* bishop */ kind(3),
  /* rook */ kind(5, { heavy: true }),
  /* queen */ kind(9, { heavy: true, most: 1 }),
  /* joker */ slow(4),
  /* eagle */ kind(3),
  /* hedgehog */ slow(2),
  /* scout */ kind(2, { bites: false, sight: 3 }),
  /* frigate */ kind(3, { home: 'water', heavy: true, sight: 3, room: 2 }),
  /* turtle */ kind(3, { home: 'both', bites: false, room: 1, shield: 1 }),
  /* diver */ kind(3, { home: 'both' }),
  /* fire ship */ kind(2, { home: 'water', heavy: true, bites: false }),
  /* mortar */ slow(5, { bites: false, most: 1 }),
  /* shield bearer */ slow(5, { shield: 2 }),
  /* blizzard */ slow(3, { rest: 4, most: 1 }),
  /* rhino */ kind(4, { heavy: true }),
  /* magnet */ slow(3),
  /* conjurer */ kind(4, { rest: 3, most: 1 }),
  /* drummer */ slow(2, { bites: false, most: 1 }),
  /* beaver */ slow(2, { bites: false }),
  /* catapult */ slow(4, { bites: false, most: 1 }),
  /* miner */ slow(3),
  /* lamplighter */ slow(2),
  /* pirate */ kind(2, { most: 0 }),
  /* pirate ship */ kind(4, { home: 'water', heavy: true, most: 0 }),
  /* kraken */ kind(12, { home: 'water', heavy: true, most: 0, bites: false, sight: 4, shield: 3 }),
];

export const kindOf = (number: number): Kind => KINDS[number] as Kind;
export const priceOf = (number: number): number => kindOf(number).price;

/** What every blow on the head of the kraken brings. */
export const HEAD_PRICE = 2;

/** Everything that can be chosen for an army and hired, in the order of the shop. */
export const FOR_HIRE: readonly number[] = KINDS.flatMap(({ most }, number) => (most > 0 ? [number] : []));

/** Without any of these a side cannot win any more: nobody left to take the castle. */
export const isFighter = (number: number): boolean =>
  number !== KING && kindOf(number).home !== 'water' && (kindOf(number).bites || number === MORTAR);

/** Mines and lamps a side may have at a time. */
export const MOST_MINES = 3;
export const MOST_LAMPS = 2;
/** How far a lamp shines. */
export const LAMP_SIGHT = 3;
/** Long moves and pulls end here, as on a board of eight. */
export const REACH = 7;
