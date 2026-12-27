// Colours. In the texts they are written as on a page, the light is computed with linear numbers.

import type { Vec } from '../ui/piece3d/shape.ts';

export const tone = (hex: string, strength = 1): Vec =>
  [1, 3, 5].map((k) => (parseInt(hex.slice(k, k + 2), 16) / 255) ** 2.2 * strength) as Vec;
export const blend = (a: Readonly<Vec>, b: Readonly<Vec>, share: number): Vec => [a[0] + (b[0] - a[0]) * share, a[1] + (b[1] - a[1]) * share, a[2] + (b[2] - a[2]) * share];
export const dimmed = (a: Readonly<Vec>, share: number): Vec => [a[0] * share, a[1] * share, a[2] * share];
