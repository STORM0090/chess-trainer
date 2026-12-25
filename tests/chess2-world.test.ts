import { describe, expect, it } from 'vitest';
import { baseOf, cellOf, decorOf, FOG, LAND, movesOf, nameOf, SCRIPT, TROOPS, type Man } from '../src/chess2/world/diorama.ts';
import { loadProps } from '../src/chess2/world/props.ts';
import * as shaders from '../src/chess2/world/shaders.ts';
import { STUFF } from '../src/chess2/world/stuff.ts';
import { mixed, STYLE_NAMES, STYLES } from '../src/chess2/world/styles.ts';
import { BASE, VARIATIONS, variationShape } from '../src/chess2/world/variations.ts';
import { shapeOf } from '../src/ui/piece3d/pieces.ts';
import { world } from '../src/i18n/chess2-world.ru.ts';
import { cellAt, FINE, GROUND, heightsOf, isWet, landOf, middleOf, mountainsOf, WATER } from '../src/chess2/world/terrain.ts';

const MEN = TROOPS.chess;

describe('the piece of the sea map', () => {
  it('has shore, sea, castles, mountains, an island, a bridge and woods', () => {
    expect(LAND).toMatchObject({ width: 8, height: 8 });
    expect(LAND.kinds).toHaveLength(64);
    expect(new Set(LAND.kinds)).toEqual(new Set(Object.values(GROUND)));
    expect(nameOf(cellOf('c6'))).toBe('c6');
    expect(cellOf('a1')).toBe(56);
  });

  it('shows all six pieces and a ship of both sides, each on ground of its own', () => {
    for (const white of [true, false]) {
      const own = MEN.filter((man) => man.white === white);
      expect(new Set(own.map(({ sort }) => sort))).toEqual(new Set(['k', 'q', 'r', 'b', 'n', 'p', 'ship']));
    }
    for (const men of Object.values(TROOPS)) {
      expect(new Set(men.map(({ cell }) => cell)).size).toBe(men.length);
      expect(new Set(men.map(({ id }) => id)).size).toBe(men.length);
      for (const { sort, cell } of men) {
        const kind = LAND.kinds[cell];
        if (sort === 'ship') expect(kind).toBe(GROUND.sea);
        else expect([GROUND.sea, GROUND.mountain]).not.toContain(kind);
      }
    }
  });

  it('shows every variation of both sides beside its officer, out of the fog, and moves it like that one', () => {
    for (const white of [true, false]) {
      const own = TROOPS.variations.filter((man) => man.white === white);
      for (const name of VARIATIONS) {
        const man = own.find(({ sort }) => sort === name) as Man;
        const officer = own.find(({ sort }) => sort === BASE[name]) as Man;
        expect(Math.floor(man.cell / LAND.width)).toBe(Math.floor(officer.cell / LAND.width));
        expect(FOG).not.toContain(nameOf(man.cell));
        expect(baseOf(name)).toBe(officer.sort);
        expect(movesOf(TROOPS.variations, man)).toEqual(movesOf(TROOPS.variations, { ...man, sort: officer.sort }));
        expect(world.about[name]).toBeTruthy();
      }
    }
  });

  it('plays only legal moves in the demonstration, one side after the other in the fight', () => {
    let men: Man[] = MEN.map((man) => ({ ...man }));
    const hidden = new Set(FOG);
    const taken: Man[] = [];
    for (const step of SCRIPT) {
      if ('clear' in step) for (const name of step.clear) expect(hidden.delete(name)).toBe(true);
      if (!('move' in step)) continue;
      const man = men.find(({ cell }) => cell === cellOf(step.move));
      expect(man, `somebody on ${step.move}`).toBeDefined();
      if (!man) continue;
      const to = cellOf(step.to);
      expect(movesOf(men, man).map(nameOf), `${step.move} to ${step.to}`).toContain(step.to);
      expect(hidden.has(step.to)).toBe(false);
      taken.push(...men.filter(({ cell }) => cell === to));
      men = men.filter(({ cell }) => cell !== to);
      man.cell = to;
    }
    expect(taken.some(({ sort }) => sort === 'ship')).toBe(true);
    expect(taken.filter(({ sort }) => sort !== 'ship').length).toBeGreaterThanOrEqual(4);
    expect(taken.every(({ sort }) => sort !== 'k')).toBe(true);
  });

  it('keeps pieces on land and ships at sea', () => {
    for (const man of MEN) {
      for (const cell of movesOf(MEN, man)) {
        if (man.sort === 'ship') expect(LAND.kinds[cell]).toBe(GROUND.sea);
        else expect([GROUND.sea, GROUND.mountain]).not.toContain(LAND.kinds[cell]);
      }
    }
  });
});

describe('the land', () => {
  const { width, data } = heightsOf(LAND, []);
  const at = (cell: number, k: number): number => {
    const [column, row] = [cell % LAND.width, Math.floor(cell / LAND.width)];
    return data[((row + 0.5) * FINE * width + (column + 0.5) * FINE) * 4 + k] ?? NaN;
  };

  it('is flat where a piece stands, and deep where a ship floats', () => {
    LAND.kinds.forEach((kind, cell) => {
      const [height, coast] = [at(cell, 0), at(cell, 2)];
      if (isWet(kind)) {
        expect(height, nameOf(cell)).toBeLessThan(WATER);
        expect(coast).toBeLessThan(0);
      } else {
        expect(Math.abs(height), nameOf(cell)).toBeLessThan(0.02);
        expect(coast).toBeGreaterThan(0.2);
      }
    });
  });

  it('is darker beside what stands there, and has foam around rocks', () => {
    const one = landOf(['~~', '~~']);
    const plain = heightsOf(one, []);
    const rock = heightsOf(one, [{ x: 0.5, z: 0.5, radius: 0.1, shade: 0.5, foam: true }]);
    const place = ((1.5 * FINE) * plain.width + 1.5 * FINE) * 4;
    expect(rock.data[place + 1]).toBeLessThan(plain.data[place + 1] ?? 0);
    expect(rock.data[place + 3]).toBeLessThan(0.1);
    expect(plain.data[place + 3]).toBeGreaterThan(0.5);
  });

  it('knows the cell under a place', () => {
    for (const cell of [0, 7, 27, 63]) expect(cellAt(LAND, ...middleOf(LAND, cell))).toBe(cell);
    expect(cellAt(LAND, 4.1, 0)).toBe(-1);
  });

  it('has mountains on their cells only, with directions of length 1', () => {
    const { vertices, triangles } = mountainsOf(LAND);
    expect(triangles.length).toBeGreaterThan(300);
    for (const { at: place, up, light } of vertices) {
      // The points of the net are shaken a little, so the foot may cross the line by less than a tenth.
      const near = [-0.1, 0, 0.1].flatMap((dx) => [-0.1, 0, 0.1].map((dz) => LAND.kinds[cellAt(LAND, place[0] + dx, place[2] + dz)]));
      expect(near).toContain(GROUND.mountain);
      expect(Math.hypot(...up)).toBeCloseTo(1, 5);
      expect(light).toBeGreaterThan(0);
      expect(light).toBeLessThanOrEqual(1);
    }
  });
});

describe('the models', () => {
  it('unpack, are made of known stuff, and are light enough for a phone', async () => {
    const props = await loadProps();
    const known = new Set<number>(Object.values(STUFF));
    for (const [name, { vertices, triangles }] of props) {
      expect(triangles.length / 3, name).toBeLessThan(1600);
      for (const { at, stuff = -1, light } of vertices) {
        expect(known.has(stuff), `${name}: ${stuff}`).toBe(true);
        expect(light).toBeGreaterThanOrEqual(0);
        expect(light).toBeLessThanOrEqual(1.01);
        expect(Math.max(...at.map(Math.abs)), name).toBeLessThan(1.4);
      }
    }
    const { things } = decorOf();
    const all = things.reduce((sum, { shape }) => {
      const model = props.get(shape as never);
      expect(model, shape).toBeDefined();
      return sum + (model?.triangles.length ?? 0) / 3;
    }, 0);
    expect(all).toBeLessThan(60_000);
  });
});

describe('the variations', () => {
  it('are their officer with something added: the outline is there, and there is a little more to draw', async () => {
    const known = new Set<number>(Object.values(STUFF));
    for (const name of VARIATIONS) {
      const [base, { vertices, triangles }] = await Promise.all([shapeOf(BASE[name], 'board'), variationShape(name)]);
      // Every point of the officer is still where it was.
      base.vertices.forEach(({ at }, i) => expect(vertices[i]?.at).toEqual(at));
      expect(triangles.length, name).toBeGreaterThan(base.triangles.length);
      expect((triangles.length - base.triangles.length) / 3, name).toBeLessThan(3600);
      const added = vertices.slice(base.vertices.length);
      expect(added.some(({ stuff }) => stuff === STUFF.gold || stuff === STUFF.ice), name).toBe(true);
      for (const { at, up, light, stuff = 0 } of added) {
        expect(known.has(stuff)).toBe(true);
        expect(Math.hypot(...up), name).toBeCloseTo(1, 4);
        expect(light).toBeGreaterThan(0);
        expect(light).toBeLessThanOrEqual(1);
        // It stays over its own cell: the board shows a piece at 0.7 of its size.
        expect(Math.hypot(at[0], at[2]), name).toBeLessThan(0.9);
        expect(at[1], name).toBeLessThan(2.05);
      }
    }
  });

  it('have one stuff in every triangle, or the light would go wrong', async () => {
    for (const name of VARIATIONS) {
      const { vertices, triangles } = await variationShape(name);
      for (let i = 0; i < triangles.length; i += 3) expect(new Set(triangles.slice(i, i + 3).map((index) => vertices[index]?.stuff ?? 0)).size).toBe(1);
    }
  });
});

describe('the looks', () => {
  it('flow into one another', () => {
    const { study, dusk } = STYLES;
    expect(mixed(study, dusk, 0)).toEqual(study);
    const half = mixed(study, dusk, 0.5);
    expect(half.lamps).toBeCloseTo((study.lamps + dusk.lamps) / 2);
    expect(half.deep[2]).toBeCloseTo((study.deep[2] + dusk.deep[2]) / 2);
    expect(STYLE_NAMES).toHaveLength(3);
    for (const name of STYLE_NAMES) expect(STYLES[name].sun[1], 'the sun is up').toBeGreaterThan(0.2);
  });
});

describe('the shaders', () => {
  /** Words that GLSL ES 3.00 keeps for itself. A program with one as a name does not compile, on any phone. */
  const RESERVED =
    'attribute varying coherent volatile restrict readonly writeonly resource atomic_uint noperspective patch sample subroutine common partition active asm class union enum typedef template this goto inline noinline volatile public static extern external interface long short double half fixed unsigned superp input output hvec2 hvec3 hvec4 dvec2 dvec3 dvec4 fvec2 fvec3 fvec4 sampler3DRect filter image1D image2D image3D imageCube iimage1D sizeof cast namespace using'.split(' ');

  it('use none of the reserved words', () => {
    for (const [name, code] of Object.entries(shaders)) {
      if (typeof code !== 'string') continue;
      const words = new Set(code.replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, '').match(/[A-Za-z_]\w*/g));
      expect(RESERVED.filter((word) => words.has(word)), name).toEqual([]);
    }
  });
});
