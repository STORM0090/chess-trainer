// Which cell a finger means. Pieces stand in front of the cells behind them, so a touch can mean both.

import { groundOf, type Ray } from '../../ui/board3d/camera.ts';
import { cellAt, middleOf, type Camera } from './camera.ts';

/** Something that stands on a cell and can be touched. */
export interface Body {
  cell: number;
  x: number;
  z: number;
  /** Where it begins and how high it goes. */
  low: number;
  tall: number;
  /** How wide it is at its foot; it gets narrower towards the top. */
  wide: number;
}

export interface Pick {
  /** The cell that is meant. */
  cell: number;
  /** The cell on the ground behind it: a second touch of the same place goes there. */
  behind: number;
}

/** Where the cells of the map are. */
interface Cells {
  cellAt: Camera['cellAt'];
  middleOf: Camera['middleOf'];
}

/** So near to its middle a marked cell is hit, whoever stands before it: there the player sees the mark. */
const NEAR_MARK = 0.32;

/** So much less central than the middle of a cell on the ground a touch of a body may be and still means the body. */
const FAVOUR = 0.3;

/** The body that is touched nearest to its middle: 0 for the very middle, 1 for its edge. */
function bodyAt({ from, way }: Ray, bodies: readonly Body[]): { body: Body; off: number } | undefined {
  const long = Math.hypot(...way);
  let best: { body: Body; off: number } | undefined;
  for (const body of bodies) {
    for (let i = 0; i <= 6; i++) {
      const off = [body.x - from[0], body.low + (body.tall * i) / 6 - from[1], body.z - from[2]] as const;
      const far = (off[0] * way[0] + off[1] * way[1] + off[2] * way[2]) / long;
      const beside = Math.sqrt(Math.max(0, off[0] ** 2 + off[1] ** 2 + off[2] ** 2 - far * far));
      const share = beside / (body.wide * (1 - (0.37 * i) / 6));
      if (share < 1 && (!best || share < best.off)) best = { body, off: share };
    }
  }
  return best;
}

/** `targets` are the cells the chosen piece can do something with; the camera is that over the big map, when nothing else is said. */
export function pick(ray: Ray, bodies: readonly Body[], targets: ReadonlySet<number>, camera: Cells = { cellAt, middleOf }): Pick {
  const ground = groundOf(ray);
  const behind = ground ? camera.cellAt(...ground) : -1;
  const { body, off } = bodyAt(ray, bodies) ?? { off: 0 };
  if (!body || body.cell === behind) return { cell: behind, behind };
  if (ground && behind >= 0) {
    const [x, z] = camera.middleOf(behind);
    const beside = Math.hypot(ground[0] - x, ground[1] - z);
    if (!targets.has(body.cell) && targets.has(behind) && beside < NEAR_MARK) return { cell: behind, behind };
    // The very middle of a cell, and only the edge of somebody before it: the cell is meant.
    if (targets.has(body.cell) === targets.has(behind) && off > beside * 2 + FAVOUR) return { cell: behind, behind };
  }
  return { cell: body.cell, behind };
}
