import { describe, expect, it } from 'vitest';
import { BISHOP, KING, PAWN, QUEEN, ROOK } from '../src/chess2/sea/kinds.ts';
import { LEVELS } from '../src/chess2/sea/levels/index.ts';
import { CELLS, HEIGHT, WIDTH, cellNamed, cellsOf, isOn, kingCell, seaMap } from '../src/chess2/sea/map.ts';
import { beginning, between, cameraFor, cellUnder, fitted, isInSight, kept, leaned, middleOf, outlineOf, pinched, placeOf, pushed, SLANT, towards, viewOf, whole, type Eye } from '../src/chess2/sea3d/camera.ts';
import { tallOf } from '../src/chess2/sea3d/board.ts';
import { pick, type Body } from '../src/chess2/sea3d/pick.ts';
import { project, rayAt } from '../src/ui/board3d/camera.ts';

describe('the eye over the maps of the campaign', () => {
  it.each(LEVELS.map(({ number, maps }) => [number, maps[0]] as const))('brings each cell of level %i to a finger, and nothing beside the map', (_, map) => {
    const eyes = cameraFor(map);
    for (const aspect of SHAPES) {
      const all = eyes.whole(aspect);
      for (const cell of cellsOf(map)) {
        // Also from where the whole map is seen, every cell is in the picture.
        expect(inside(eyes.placeOf(all, aspect, cell))).toBe(true);
        for (const far of [1, 18, 99]) {
          const eye = eyes.towards({ ...all, far }, aspect, cell);
          const place = eyes.placeOf(eye, aspect, cell);
          expect(inside(place)).toBe(true);
          expect(eyes.cellUnder(eye, aspect, ...place)).toBe(cell);
        }
      }
      for (let i = 0; i <= 20; i++) {
        for (let k = 0; k <= 20; k++) {
          const cell = eyes.cellUnder(all, aspect, i / 20, k / 20);
          expect(cell === -1 || isOn(map, cell)).toBe(true);
        }
      }
    }
  });

  it('shows the whole army and its ship at first', () => {
    const [level] = LEVELS;
    if (!level) throw new Error('No level');
    const own = level.men([[5, 3, 4, 4, 3, 5], level.foe]).filter(({ owner }) => owner === 0).map(({ at }) => at);
    expect(own).toHaveLength(17);
    const eyes = cameraFor(level.maps[0]);
    const eye = eyes.beginning(own, kingCell(level.maps[0], 0), 412 / 504, 1.3);
    for (const cell of own) expect(inside(eyes.placeOf(eye, 412 / 504, cell))).toBe(true);
    expect(eye.far).toBeLessThan(eyes.whole(412 / 504).far);
  });
});

/** The picture on a phone held upright, on one held sideways, and on a tablet. */
const SHAPES = [412 / 504, 780 / 290, 1.1];
const CELL_LIST = Array.from({ length: CELLS }, (_, cell) => cell);
const inside = ([across, down]: readonly number[]): boolean => (across ?? -1) > 0 && (across ?? 2) < 1 && (down ?? -1) > 0 && (down ?? 2) < 1;

/** The nearest, a middling and the farthest place of the eye, each with this cell as near to the middle as it gets. */
const looks = (cell: number, aspect: number, pitch: number, yaw: number): Eye[] => {
  const all = whole(aspect, yaw, pitch);
  return [1, 14, 22, 32, 99].map((far) => towards({ ...all, far }, aspect, cell));
};

describe('the eye over the big map', () => {
  it('can bring each of the 500 cells to a place where a finger reaches it, at every distance and from every side', { timeout: 30_000 }, () => {
    expect(CELLS).toBe(500);
    for (const aspect of SHAPES) {
      for (const [pitch, yaw] of [[SLANT, 0], [Math.PI / 2, 0], [0.7, 2.4], [1.2, -1]] as const) {
        for (const cell of CELL_LIST) {
          for (const eye of looks(cell, aspect, pitch, yaw)) {
            const place = placeOf(eye, aspect, cell);
            expect(inside(place)).toBe(true);
            expect(cellUnder(eye, aspect, ...place)).toBe(cell);
          }
        }
      }
    }
  });

  it('shows the whole map with its frame from far away, and does not go farther', () => {
    for (const aspect of SHAPES) {
      for (const yaw of [0, 0.7, 2]) {
        const all = whole(aspect, yaw);
        for (const cell of [0, WIDTH - 1, CELLS - WIDTH, CELLS - 1]) expect(inside(placeOf(all, aspect, cell))).toBe(true);
        expect(kept({ ...all, far: 500 }, aspect).far).toBeCloseTo(all.far, 1);
        // It cannot be pushed away either.
        const moved = pushed(all, aspect, [0.2, 0.2], [0.9, 0.9]);
        expect(placeOf(moved, aspect, 210)[0]).toBeCloseTo(placeOf(all, aspect, 210)[0], 2);
      }
    }
  });

  it('begins with the own army, near enough to tell its pieces apart', () => {
    const own = ['g7', 'n7', 'g6', 'n6', 'k6'].map(cellNamed);
    const king = cellNamed('k6');
    for (const aspect of SHAPES) {
      const eye = beginning(own, king, aspect);
      for (const cell of own) expect(inside(placeOf(eye, aspect, cell))).toBe(true);
      expect(eye.far).toBeLessThan(whole(aspect).far);
      // Whoever has gone far away does not draw the eye away from the others.
      const later = beginning([...own, cellNamed('d19')], king, aspect);
      expect(later.far).toBeCloseTo(eye.far, 5);
      expect(inside(placeOf(later, aspect, king))).toBe(true);
      // And with the king alone it does not come too near.
      const alone = beginning([king], king, aspect);
      expect(alone.far).toBeGreaterThan(eye.far * 0.7);
      expect(inside(placeOf(alone, aspect, king))).toBe(true);
    }
    // On a phone eight files fill the width.
    const phone = SHAPES[0] as number;
    const [left, right] = ['g6', 'n6'].map((name) => placeOf(beginning(own, king, phone), phone, cellNamed(name))[0]) as [number, number];
    expect(right - left).toBeGreaterThan(0.8);
  });

  it('goes with one finger, and comes closer and turns with two', () => {
    const aspect = SHAPES[0] as number;
    const start = towards({ x: 0, z: 0, yaw: 0, pitch: SLANT, far: 20 }, aspect, cellNamed('j12'));
    const [from, to] = [[0.4, 0.5], [0.7, 0.6]] as const;
    const under = cellUnder(start, aspect, ...from);
    expect(cellUnder(pushed(start, aspect, from, to), aspect, ...to)).toBe(under);
    const closer = pinched(start, aspect, 1.3, 0.5, from, to);
    expect(closer.far).toBeCloseTo(20 / 1.3, 5);
    expect(closer.yaw).toBeCloseTo(0.5, 5);
    expect(cellUnder(closer, aspect, ...to)).toBe(under);
    // Turned clockwise on the screen: what was above the middle is now to the right of it.
    const turned = pinched(start, aspect, 1, Math.PI / 2, [0.5, 0.5], [0.5, 0.5]);
    const above = placeOf(turned, aspect, cellNamed('j15'));
    expect(above[0]).toBeGreaterThan(0.55);
    expect(leaned(start, aspect, 0.1).pitch).toBeGreaterThan(start.pitch);
    expect(leaned(start, aspect, 9).pitch).toBeCloseTo(Math.PI / 2, 5);
  });

  it('glides the shorter way round, and knows what is in sight', () => {
    const [a, b] = [{ x: 0, z: 0, yaw: 3, pitch: 1, far: 20 }, { x: 4, z: 2, yaw: -3, pitch: 1.4, far: 30 }];
    const half = between(a, b, 0.5);
    expect(Math.abs(Math.cos(half.yaw))).toBeCloseTo(1, 1);
    expect(between(a, b, 1).far).toBeCloseTo(30);
    const aspect = SHAPES[0] as number;
    const near = towards({ ...a, yaw: 0, far: 14 }, aspect, cellNamed('j6'));
    expect(isInSight(near, aspect, cellNamed('j6'))).toBe(true);
    expect(isInSight(near, aspect, cellNamed('j20'))).toBe(false);
    const corners = outlineOf({ ...near, pitch: Math.PI / 2 }, aspect);
    expect(corners).toHaveLength(4);
    expect(corners[0]?.[1]).toBeLessThan(HEIGHT - 6);
    expect(fitted([[1, 0, 1], [2, 0, 3]], 0, 1, 1).x).toBeCloseTo(1.5, 0);
  });
});

const aspect = SHAPES[0] as number;
const bodyOf = (cell: number, kind: number): Body => ({ cell, x: middleOf(cell)[0], z: middleOf(cell)[1], low: 0, tall: tallOf(kind), wide: 0.29 });
/** The place where the ray goes that looks at a point so high over a cell. */
const touch = (eye: Eye, cell: number, bodies: Body[], targets: number[] = []) => pick(rayAt(viewOf(eye, aspect), ...placeOf(eye, aspect, cell)), bodies, new Set(targets));

describe('a touch', () => {
  it('means every cell of the map, though kings stand on all the others', () => {
    for (const yaw of [0, 0.8, Math.PI]) {
      for (const pitch of [SLANT, Math.PI / 2, 0.6]) {
        for (const cell of CELL_LIST.filter((one) => one % 7 === 0)) {
          const crowd = CELL_LIST.filter((one) => one !== cell).map((one) => bodyOf(one, KING));
          for (const eye of looks(cell, aspect, pitch, yaw)) {
            const { cell: first, behind } = touch(eye, cell, crowd);
            // Whoever stands before it takes the first touch, the second one goes to the cell.
            expect([first, behind]).toContain(cell);
            expect(behind).toBe(cell);
            // A cell with a mark is hit at once.
            if (pitch >= SLANT) expect(touch(eye, cell, crowd, [cell]).cell).toBe(cell);
          }
        }
      }
    }
  });

  it('means at once every cell when it is touched in its middle, from above and as the map stands at first', () => {
    const home = kingCell(seaMap(false), 0);
    const army = [[0, KING], [-1, QUEEN], [1, BISHOP], [-WIDTH, PAWN], [1 - WIDTH, PAWN], [2, ROOK]].map(([off = 0, kind = 0]) => bodyOf(home + off, kind));
    for (const eye of looks(home, aspect, Math.PI / 2 - 0.02, 0)) for (const { cell } of army) expect(touch(eye, cell, army).cell).toBe(cell);
    for (const eye of looks(home, aspect, SLANT, 0)) {
      for (const { cell } of army) expect(touch(eye, cell, army).cell).toBe(cell);
      for (const cell of [home - 2 * WIDTH, home + WIDTH, home - 3]) expect(touch(eye, cell, army).cell).toBe(cell);
    }
    for (const cell of CELL_LIST) {
      const crowd = CELL_LIST.filter((one) => one !== cell).map((one) => bodyOf(one, KING));
      // From far away the last rows are seen at a flat angle: there a king does hide the cell behind it, see above.
      for (const eye of looks(cell, aspect, SLANT, 0).slice(0, 3)) expect(touch(eye, cell, crowd).cell).toBe(cell);
    }
  });

  it('means the piece when its head is touched', () => {
    const cell = cellNamed('j6');
    const eye = towards({ x: 0, z: 0, yaw: 0, pitch: SLANT, far: 16 }, aspect, cell);
    const [x, z] = middleOf(cell);
    const view = viewOf(eye, aspect);
    const head = rayAt(view, ...(project(view, [x, 1.1, z]) as [number, number]));
    expect(pick(head, [bodyOf(cell, KING)], new Set()).cell).toBe(cell);
    expect(pick(head, [], new Set()).cell).toBe(cellNamed('j7'));
  });
});
