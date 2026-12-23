// StormTrack: three looks of the piece that counts. The owner picks one, the other two go.

import { shapeOf, type Piece } from '../pieces.ts';
import type { Dressed } from './base.ts';
import { boltLook } from './bolt.ts';
import { cycloneLook } from './cyclone.ts';
import { drumsLook } from './drums.ts';

export const STORMS = ['bolt', 'drums', 'cyclone'] as const;
export type Storm = (typeof STORMS)[number];

const MAKERS = { bolt: boltLook, drums: drumsLook, cyclone: cycloneLook };

/** The piece with its number, up to 9999. */
export const stormOf = async (piece: Piece, storm: Storm, number: number): Promise<Dressed> =>
  MAKERS[storm](await shapeOf(piece), String(Math.min(9999, number)), piece);
