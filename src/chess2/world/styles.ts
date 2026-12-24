// The looks of the 3D sea map. A look is nothing but numbers for the shaders, so one can flow into another.
// Colours are linear: 0.2 is a middle grey.

type Colour = [number, number, number];

export interface Style {
  /** Where the sun stands, seen from the middle of the map. */
  sun: Colour;
  sunlight: Colour;
  /** The light from above and from below. */
  sky: Colour;
  floor: Colour;
  /** A light from the side that draws the edges of the pieces. */
  rim: Colour;
  exposure: number;
  /** How fast water swallows red, green and blue, and the colour that is left in the deep. */
  swallow: Colour;
  deep: Colour;
  /** What the water mirrors: near the horizon and above. */
  mirror: Colour;
  foam: Colour;
  /** How high the swell goes, how rough the water is, how much it glitters, how much foam there is. */
  swell: number;
  rough: number;
  glitter: number;
  lace: number;
  grass: Colour;
  grass2: Colour;
  sand: Colour;
  rock: Colour;
  snow: Colour;
  /** The floor of a castle, and the walls. */
  floorStone: Colour;
  stone: Colour;
  leaf: Colour;
  darkLeaf: Colour;
  timber: Colour;
  /** How much the two colours of the squares differ. */
  squares: number;
  /** The wood of White and of Black: light and dark veins. */
  white: Colour;
  white2: Colour;
  black: Colour;
  black2: Colour;
  /** Sails, flags and roofs of both sides. */
  whiteCloth: Colour;
  blackCloth: Colour;
  whiteRoof: Colour;
  blackRoof: Colour;
  frame: Colour;
  frame2: Colour;
  inlay: Colour;
  table: Colour;
  table2: Colour;
  cloud: Colour;
  cloudShade: Colour;
  /** How bright the lanterns are. */
  lamps: number;
}

export const STYLE_NAMES = ['study', 'lagoon', 'dusk'] as const;
export type StyleName = (typeof STYLE_NAMES)[number];

export const STYLES: Record<StyleName, Style> = {
  // A costly board on a table in a study: walnut, brass, water like dark resin.
  study: {
    sun: [-0.5185, 0.7259, 0.4518],
    sunlight: [3.3, 3, 2.6],
    sky: [0.5, 0.52, 0.56],
    floor: [0.19, 0.155, 0.13],
    rim: [0.5, 0.52, 0.58],
    exposure: 1,
    swallow: [7.5, 2.3, 1.7],
    deep: [0.004, 0.05, 0.068],
    mirror: [0.62, 0.68, 0.74],
    foam: [0.74, 0.79, 0.8],
    swell: 0.011,
    rough: 0.5,
    glitter: 0.8,
    lace: 0.75,
    grass: [0.112, 0.136, 0.047],
    grass2: [0.05, 0.073, 0.027],
    sand: [0.44, 0.32, 0.18],
    rock: [0.2, 0.185, 0.17],
    snow: [0.72, 0.73, 0.74],
    floorStone: [0.225, 0.195, 0.16],
    stone: [0.4, 0.365, 0.31],
    leaf: [0.06, 0.105, 0.028],
    darkLeaf: [0.027, 0.06, 0.022],
    timber: [0.26, 0.13, 0.058],
    squares: 1,
    white: [0.78, 0.54, 0.3],
    white2: [0.5, 0.28, 0.115],
    black: [0.024, 0.011, 0.0068],
    black2: [0.0072, 0.0044, 0.0035],
    whiteCloth: [0.72, 0.65, 0.52],
    blackCloth: [0.05, 0.043, 0.046],
    whiteRoof: [0.055, 0.12, 0.26],
    blackRoof: [0.25, 0.025, 0.018],
    frame: [0.05, 0.022, 0.0115],
    frame2: [0.018, 0.0085, 0.0055],
    inlay: [0.62, 0.42, 0.16],
    table: [0.034, 0.042, 0.04],
    table2: [0.009, 0.012, 0.012],
    cloud: [0.78, 0.77, 0.75],
    cloudShade: [0.27, 0.29, 0.33],
    lamps: 0,
  },
  // Noon in the south: bright shallows, white sand, a frame of pale oak.
  lagoon: {
    sun: [-0.42, 0.82, 0.39],
    sunlight: [3.5, 3.25, 2.8],
    sky: [0.42, 0.56, 0.74],
    floor: [0.24, 0.225, 0.19],
    rim: [0.4, 0.5, 0.62],
    exposure: 0.74,
    swallow: [5.2, 0.75, 0.42],
    deep: [0.002, 0.15, 0.24],
    mirror: [0.6, 0.82, 1],
    foam: [0.95, 0.98, 1],
    swell: 0.014,
    rough: 0.62,
    glitter: 1.2,
    lace: 1,
    grass: [0.165, 0.265, 0.045],
    grass2: [0.078, 0.162, 0.027],
    sand: [0.66, 0.5, 0.29],
    rock: [0.36, 0.33, 0.3],
    snow: [0.86, 0.89, 0.92],
    floorStone: [0.4, 0.335, 0.26],
    stone: [0.66, 0.6, 0.5],
    leaf: [0.11, 0.27, 0.035],
    darkLeaf: [0.05, 0.16, 0.035],
    timber: [0.42, 0.22, 0.095],
    squares: 1.05,
    white: [0.88, 0.68, 0.43],
    white2: [0.62, 0.41, 0.21],
    black: [0.07, 0.022, 0.01],
    black2: [0.024, 0.008, 0.005],
    whiteCloth: [0.9, 0.87, 0.8],
    blackCloth: [0.26, 0.022, 0.02],
    whiteRoof: [0.05, 0.22, 0.42],
    blackRoof: [0.42, 0.05, 0.025],
    frame: [0.4, 0.23, 0.105],
    frame2: [0.24, 0.12, 0.05],
    inlay: [0.95, 0.88, 0.72],
    table: [0.21, 0.3, 0.33],
    table2: [0.075, 0.15, 0.19],
    cloud: [1, 1, 1],
    cloudShade: [0.42, 0.55, 0.68],
    lamps: 0,
  },
  // The sun goes down: long shadows, gold on dark water, light in the towers.
  dusk: {
    sun: [-0.76, 0.44, -0.34],
    sunlight: [4.6, 2.35, 0.95],
    sky: [0.21, 0.24, 0.45],
    floor: [0.12, 0.08, 0.1],
    rim: [0.22, 0.3, 0.62],
    exposure: 1.05,
    swallow: [6, 2.6, 1.3],
    deep: [0.008, 0.022, 0.07],
    mirror: [0.95, 0.42, 0.26],
    foam: [0.78, 0.66, 0.68],
    swell: 0.017,
    rough: 0.8,
    glitter: 2,
    lace: 0.85,
    grass: [0.105, 0.12, 0.055],
    grass2: [0.055, 0.069, 0.042],
    sand: [0.41, 0.27, 0.17],
    rock: [0.19, 0.155, 0.17],
    snow: [0.66, 0.6, 0.66],
    floorStone: [0.27, 0.225, 0.21],
    stone: [0.36, 0.295, 0.28],
    leaf: [0.085, 0.11, 0.035],
    darkLeaf: [0.035, 0.06, 0.035],
    timber: [0.23, 0.108, 0.055],
    squares: 1.1,
    white: [0.83, 0.72, 0.56],
    white2: [0.68, 0.54, 0.38],
    black: [0.012, 0.011, 0.017],
    black2: [0.0045, 0.0042, 0.0075],
    whiteCloth: [0.8, 0.7, 0.56],
    blackCloth: [0.085, 0.02, 0.05],
    whiteRoof: [0.07, 0.08, 0.27],
    blackRoof: [0.26, 0.03, 0.05],
    frame: [0.026, 0.018, 0.02],
    frame2: [0.01, 0.0072, 0.0095],
    inlay: [0.85, 0.52, 0.17],
    table: [0.026, 0.0165, 0.034],
    table2: [0.0055, 0.0055, 0.014],
    cloud: [1, 0.66, 0.5],
    cloudShade: [0.17, 0.155, 0.29],
    lamps: 1,
  },
};

/** Between two looks, `share` from 0 to 1. */
export function mixed(a: Style, b: Style, share: number): Style {
  const part = (from: number, to: number): number => from + (to - from) * share;
  return Object.fromEntries(
    (Object.keys(a) as (keyof Style)[]).map((name) => {
      const [from, to] = [a[name], b[name]];
      return [name, typeof from === 'number' ? part(from, to as number) : from.map((value, i) => part(value, (to as Colour)[i] ?? 0))];
    }),
  ) as unknown as Style;
}
