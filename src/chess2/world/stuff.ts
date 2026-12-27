// What the things of the 3D sea map are made of. The number travels with every point of a model,
// and the shader paints by it, so models of different authors look like one set.

export const STUFF = {
  /** The varnished wood of the chess pieces. */
  piece: 0,
  lightWood: 1,
  wood: 2,
  darkWood: 3,
  /** Sails and flags, in the colour of their side. */
  cloth: 4,
  stone: 5,
  rock: 6,
  iron: 7,
  leaf: 8,
  darkLeaf: 9,
  /** Roofs, in the colour of their side. */
  roof: 10,
  bark: 11,
  flower: 12,
  blackCloth: 13,
  gold: 14,
  /** The mountains, which are not models but made with the land. */
  mountain: 15,
  ice: 16,
  /** The kraken: its skin, and the suckers of its arms. */
  flesh: 17,
  pale: 18,
  /** What a shell has left of a tree. */
  coal: 19,
  /** Dark wood let into a white piece, so it is known from above. On a black one it is the wood of the piece. */
  inlay: 20,
  /** The head of a bishop: the wood of the piece with a dark band along the cleft. */
  mitre: 21,
} as const;
