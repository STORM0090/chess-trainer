// Draws the 3D sea map: shadows first, then what stands, the land, the water, the frame and the
// clouds. It knows nothing of the game: it is told what stands where.

import { EDGE, rayAt, THICK, type View } from '../../ui/board3d/camera.ts';
import { greyPicture, makeDepth, makeProgram, setValue, smoothPicture, type Program } from '../../ui/piece3d/gl.ts';
import { lookAlong } from '../../ui/piece3d/renderer.ts';
import { join, loft, type Shape, type Vec } from '../../ui/piece3d/shape.ts';
import { billows, CLOUDS, RIPPLES, ripples } from './noise.ts';
import * as code from './shaders.ts';
import type { Style } from './styles.ts';
import { heightsOf, middleOf, WATER, type Land, type Post } from './terrain.ts';

/** One copy of a shape. */
export interface Thing {
  shape: string;
  x: number;
  y: number;
  z: number;
  size: number;
  turn: number;
  /** The side it belongs to. */
  white: boolean;
  /** A number from 0 to 1 that makes copies differ. */
  seed: number;
  /** How strongly its edge glows; less than 0 in red. */
  glow?: number;
  /** Tipped over along x and z, in radians. */
  tip?: [number, number];
  /** How much of it is dissolved, 0 to 1. */
  gone?: number;
  /** How much it bends in the wind. */
  bend?: number;
}

export interface Puff {
  at: Vec;
  size: number;
  colour: Vec;
  /** How much it hides. */
  strength: number;
}

/** What changes from frame to frame, apart from the things. */
export interface Moment {
  view: View;
  style: Style;
  /** In seconds. */
  time: number;
  /** For every cell: how wide the foot is that stands there, and its marks. */
  feet: Float32Array;
  marks: Uint8Array;
  /** Up to three pieces on their way: x, z, width of the foot. */
  walking: number[];
  /** Up to four ships: x, z, and the direction they look, longer than 1 while they sail. */
  hulls: number[];
  puffs: readonly Puff[];
}

export interface Picture {
  /** Whether the chip has made everything. Throws when it refuses something. */
  ready(): boolean;
  shape(name: string, shape: Shape): void;
  /** Things that never change their place. */
  settle(things: readonly Thing[], posts: readonly Post[]): void;
  /** How much fog lies on every cell, 0 to 1. */
  fog(cells: Float32Array): void;
  draw(things: readonly Thing[], moment: Moment): void;
  free(): void;
}

const DEPTH_SIZE = 2048;
const POINT = 7;
const COPY = 12;
/** Cells of the nets of land and water along one cell of the map. */
const NET = { land: 16, water: 12 };
/** Points of the picture of the fog along one cell. */
const VEIL = 8;
/** The places of the pictures. */
const PLACE = { depth: 0, ground: 1, cells: 2, ripple: 3, billow: 4, veil: 5, letters: 6 };

/** The frame around the map: a ring with a bevel, open in the middle. */
function frameOf(half: number): Shape {
  const line = (reach: number, corner: number, y: number): Vec[] =>
    [0, 1, 2, 3].flatMap((quarter) =>
      Array.from({ length: 6 }, (_, i): Vec => {
        const angle = ((quarter + i / 5) * Math.PI) / 2;
        const [mx, mz] = [quarter === 0 || quarter === 3 ? 1 : -1, quarter < 2 ? 1 : -1];
        return [mx * (reach - corner) + corner * Math.cos(angle), y, mz * (reach - corner) + corner * Math.sin(angle)];
      }),
    );
  const top = 0.035;
  const outer = [line(EDGE, 0.12, -THICK), line(EDGE, 0.12, top - 0.05), line(EDGE - 0.05, 0.07, top)];
  const inner = [line(half + 0.03, 1e-3, top), line(half, 1e-3, top - 0.03), line(half, 1e-3, WATER - 0.12)];
  const rings = (loops: Vec[][]): Shape => loft(loops.map((points) => ({ points: points.slice().reverse(), light: 1 })));
  const lid: Shape = { vertices: [], triangles: [] };
  const [far, near] = [outer[2] ?? [], inner[0] ?? []];
  for (const at of [...far, ...near]) lid.vertices.push({ at, up: [0, 1, 0], light: 1 });
  far.forEach((_, i) => {
    const [next, count] = [(i + 1) % far.length, far.length];
    lid.triangles.push(i, count + i, next, next, count + i, count + next);
  });
  return join(rings(outer), rings(inner), lid);
}

/** a to h, then 1 to 8, side by side. */
function drawLetters(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 16 * 64;
  canvas.height = 64;
  const context = canvas.getContext('2d');
  if (!context) return canvas;
  context.fillStyle = '#fff';
  context.font = '600 56px Georgia, "Noto Serif", serif';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  [...'abcdefgh12345678'].forEach((letter, i) => context.fillText(letter, i * 64 + 32, 34));
  return canvas;
}

/** The sun looks at the map from far away: no perspective. */
function lampOf(sun: readonly number[], half: number): number[] {
  const columns = lookAlong(sun);
  const corners = [-1, 1].flatMap((x) => [-1, 1].flatMap((z) => [-0.2, 1.5].map((y) => [x * half, y, z * half])));
  const matrix = new Array<number>(16).fill(0);
  [0, 1, 2].forEach((row) => {
    const axis = columns.map((column) => column[row] ?? 0);
    const places = corners.map((corner) => corner.reduce((sum, value, k) => sum + value * (axis[k] ?? 0), 0));
    const [low, high] = [Math.min(...places), Math.max(...places)];
    const scale = (row === 2 ? -2 : 2) / (high - low);
    axis.forEach((value, k) => (matrix[k * 4 + row] = value * scale));
    matrix[12 + row] = (-(low + high) / 2) * scale;
  });
  matrix[15] = 1;
  return matrix;
}

/** The line of sight in the middle of the picture, and how it changes to the right and upwards. */
function sightsOf(view: View): number[] {
  const at = (across: number, down: number): Vec => rayAt(view, across, down).way;
  const [middle, right, top] = [at(0.5, 0.5), at(1, 0.5), at(0.5, 0)];
  return [...middle, ...right.map((value, k) => value - (middle[k] ?? 0)), ...top.map((value, k) => value - (middle[k] ?? 0))];
}

export function createPicture(canvas: HTMLCanvasElement, land: Land): Picture | undefined {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' });
  if (!gl) return undefined;
  const { width, height } = land;
  const half = width / 2;

  const THING = ['at', 'up', 'light', 'spot', 'state', 'lean'];
  const make = (points: string, colours: string, names: string[]): Program => makeProgram(gl, points, colours, names);
  const programs = {
    thing: make(code.THING_POINTS, code.THING_COLOURS, THING),
    shadow: make(code.THING_POINTS, code.THING_SHADOW, THING),
    land: make(code.LAND_POINTS, code.LAND_COLOURS, ['corner']),
    water: make(code.WATER_POINTS, code.WATER_COLOURS, ['corner']),
    frame: make(code.FRAME_POINTS, code.FRAME_COLOURS, ['at', 'up']),
    table: make(code.TABLE_POINTS, code.TABLE_COLOURS, ['corner']),
    cloud: make(code.CLOUD_POINTS, code.CLOUD_COLOURS, ['at', 'cell']),
    puff: make(code.PUFF_POINTS, code.PUFF_COLOURS, ['corner', 'spot', 'tone']),
  };
  const asked = Object.values(programs);

  /* Pictures */

  const texture = (place: number, kind: number = gl.TEXTURE_2D): void => {
    gl.activeTexture(gl.TEXTURE0 + place);
    gl.bindTexture(kind, gl.createTexture());
  };
  gl.activeTexture(gl.TEXTURE0);
  const depthFrame = makeDepth(gl, DEPTH_SIZE);
  const repeat = (kind: number, small: number): void => {
    gl.texParameteri(kind, gl.TEXTURE_MIN_FILTER, small);
    gl.texParameteri(kind, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    for (const name of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) gl.texParameteri(kind, name, gl.REPEAT);
  };
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  texture(PLACE.ripple);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, RIPPLES, RIPPLES, 0, gl.RGBA, gl.UNSIGNED_BYTE, ripples());
  gl.generateMipmap(gl.TEXTURE_2D);
  repeat(gl.TEXTURE_2D, gl.LINEAR_MIPMAP_LINEAR);
  texture(PLACE.billow, gl.TEXTURE_3D);
  gl.texImage3D(gl.TEXTURE_3D, 0, gl.R8, CLOUDS, CLOUDS, CLOUDS, 0, gl.RED, gl.UNSIGNED_BYTE, billows());
  repeat(gl.TEXTURE_3D, gl.LINEAR);
  gl.activeTexture(gl.TEXTURE0 + PLACE.veil);
  const veil = new Uint8Array(width * height * VEIL * VEIL);
  greyPicture(gl, { size: [width * VEIL, height * VEIL], data: veil });
  texture(PLACE.letters);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, drawLetters());
  smoothPicture(gl);
  texture(PLACE.ground);
  smoothPicture(gl);
  texture(PLACE.cells);
  const cells = new Float32Array(width * height * 4);
  land.kinds.forEach((kind, i) => (cells[i * 4] = kind));
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, width, height, 0, gl.RGBA, gl.FLOAT, cells);
  for (const name of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, name, gl.NEAREST);

  /* Shapes */

  /** Points in a buffer of their own, with the corners of the triangles. `sizes` says what a point has. */
  const load = (data: Float32Array, sizes: number[], triangles?: ArrayLike<number>): WebGLVertexArrayObject => {
    const array = gl.createVertexArray();
    gl.bindVertexArray(array);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    const stride = sizes.reduce((sum, size) => sum + size, 0) * 4;
    let before = 0;
    sizes.forEach((size, i) => {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, size, gl.FLOAT, false, stride, before * 4);
      before += size;
    });
    if (triangles) {
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(triangles), gl.STATIC_DRAW);
    }
    return array;
  };
  /** Attributes that belong to a copy, not to a point. */
  const perCopy = (first: number, count: number): void => {
    for (let place = first; place < first + count; place++) {
      gl.enableVertexAttribArray(place);
      gl.vertexAttribDivisor(place, 1);
    }
  };
  const net = (steps: number): { array: WebGLVertexArrayObject; count: number } => {
    const [wide, deep] = [width * steps, height * steps];
    const points = new Float32Array(2 * (wide + 1) * (deep + 1));
    const corners = new Uint32Array(6 * wide * deep);
    for (let y = 0; y <= deep; y++) {
      for (let x = 0; x <= wide; x++) {
        const at = y * (wide + 1) + x;
        points.set([x / steps - width / 2, y / steps - height / 2], 2 * at);
        if (x < wide && y < deep) corners.set([at, at + wide + 1, at + 1, at + 1, at + wide + 1, at + wide + 2], 6 * (y * wide + x));
      }
    }
    return { array: load(points, [2], corners), count: corners.length };
  };
  const [ground, sea] = [net(NET.land), net(NET.water)];
  const ring = frameOf(half);
  const frame = load(new Float32Array(ring.vertices.flatMap(({ at, up }) => [...at, ...up])), [3, 3], ring.triangles);
  const plate = new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]);
  const table = load(plate, [2]);
  const copies = gl.createBuffer();
  const cube = load(
    new Float32Array([-1, 1].flatMap((x) => [0, 1].flatMap((y) => [-1, 1].flatMap((z) => [x, y, z])))),
    [3],
    // Seen from outside: right, left, top, near, far.
    [4, 6, 5, 5, 6, 7, 0, 1, 2, 2, 1, 3, 2, 3, 6, 6, 3, 7, 1, 5, 3, 3, 5, 7, 0, 2, 4, 4, 2, 6],
  );
  perCopy(1, 1);
  const puffs = load(plate, [2]);
  perCopy(1, 2);

  interface Stock {
    array: WebGLVertexArrayObject;
    count: number;
    /** Copies that stay, and those of this frame: the first one and how many. */
    settled: [number, number];
    moving: [number, number];
  }
  const stock = new Map<string, Stock>();
  let settled: readonly Thing[] = [];
  let settledNumbers = 0;
  const numbersOf = ({ x, y, z, size, turn, white, seed, glow = 0, tip = [0, 0], gone = 0, bend = 0 }: Thing): number[] =>
    [x, y, z, size, turn, white ? 1 : 0, seed, glow, tip[0], tip[1], gone, bend];
  const settledCopies = gl.createBuffer();

  let fogged: { cell: number; x: number; z: number }[] = [];
  let lampKey = '';
  let lamp: number[] = [];

  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.CULL_FACE);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  /** What every program of the picture needs to know. */
  const begin = (program: Program, { view, style, time, walking, hulls }: Moment): void => {
    program.use();
    const { place } = program;
    gl.uniformMatrix4fv(place('camera'), false, view.matrix);
    gl.uniformMatrix4fv(place('lamp'), false, lamp);
    gl.uniform3fv(place('eye'), view.eye);
    gl.uniform1f(place('time'), time);
    gl.uniform2f(place('size'), width, height);
    gl.uniform3fv(place('walking'), walking);
    gl.uniform4fv(place('hulls'), hulls);
    for (const [name, number] of Object.entries(PLACE)) gl.uniform1i(place(name), number);
    for (const [name, value] of Object.entries(style) as [string, number | number[]][]) {
      // `floor` is a function of the language of the shaders.
      const where = place(name === 'floor' ? 'floor_' : name);
      if (where) setValue(gl, where, typeof value === 'number' ? [value] : value);
    }
  };

  const drawThings = (which: 'settled' | 'moving'): void => {
    for (const one of stock.values()) {
      const [first, count] = one[which];
      if (count === 0) continue;
      gl.bindVertexArray(one.array);
      gl.bindBuffer(gl.ARRAY_BUFFER, which === 'settled' ? settledCopies : copies);
      for (const i of [0, 1, 2]) gl.vertexAttribPointer(3 + i, 4, gl.FLOAT, false, COPY * 4, (first * COPY + i * 4) * 4);
      gl.drawElementsInstanced(gl.TRIANGLES, one.count, gl.UNSIGNED_INT, 0, count);
    }
  };
  /** Sorts the copies by their shapes and hands them over. */
  const hand = (things: readonly Thing[], which: 'settled' | 'moving'): void => {
    const byShape = new Map<string, Thing[]>();
    for (const thing of things) {
      const list = byShape.get(thing.shape);
      if (list) list.push(thing);
      else byShape.set(thing.shape, [thing]);
    }
    const all: number[] = [];
    for (const [name, one] of stock) {
      const own = byShape.get(name) ?? [];
      one[which] = [all.length / COPY, own.length];
      for (const thing of own) all.push(...numbersOf(thing));
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, which === 'settled' ? settledCopies : copies);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(all), which === 'settled' ? gl.STATIC_DRAW : gl.DYNAMIC_DRAW);
  };

  return {
    ready() {
      // A chip that has lost everything has nothing ready, although it says so.
      if (gl.isContextLost()) return false;
      while (asked[0]?.ready()) {
        asked[0].check();
        asked.shift();
      }
      return asked.length === 0;
    },

    shape(name, { vertices, triangles }) {
      const data = new Float32Array(vertices.length * POINT);
      vertices.forEach(({ at, up, light, stuff = 0 }, i) => data.set([...at, ...up, light + 2 * stuff], i * POINT));
      const array = load(data, [3, 3, 1], triangles);
      perCopy(3, 3);
      stock.set(name, { array, count: triangles.length, settled: [0, 0], moving: [0, 0] });
      settledNumbers = -1;
    },

    settle(things, posts) {
      settled = things;
      settledNumbers = -1;
      const map = heightsOf(land, posts);
      gl.activeTexture(gl.TEXTURE0 + PLACE.ground);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, map.width, map.height, 0, gl.RGBA, gl.FLOAT, map.data);
    },

    fog(strength) {
      const at = (column: number, row: number): number =>
        column < 0 || row < 0 || column >= width || row >= height ? 0.35 : (strength[row * width + column] ?? 0);
      for (let y = 0; y < height * VEIL; y++) {
        for (let x = 0; x < width * VEIL; x++) {
          const [px, py] = [(x + 0.5) / VEIL, (y + 0.5) / VEIL];
          const [column, row] = [Math.floor(px), Math.floor(py)];
          let least = at(column, row);
          if (least > 0) {
            for (let dy = -1; dy <= 1; dy++) {
              for (let dx = -1; dx <= 1; dx++) {
                const away = Math.hypot(Math.max(column + dx - px, 0, px - column - dx - 1), Math.max(row + dy - py, 0, py - row - dy - 1));
                least = Math.min(least, at(column + dx, row + dy) + away * 2.1);
              }
            }
          }
          veil[y * width * VEIL + x] = Math.round(255 * Math.min(1, least));
        }
      }
      gl.activeTexture(gl.TEXTURE0 + PLACE.veil);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, width * VEIL, height * VEIL, gl.RED, gl.UNSIGNED_BYTE, veil);
      fogged = [...strength].flatMap((value, cell) => {
        const [x, z] = middleOf(land, cell);
        return value > 0.01 ? [{ cell, x, z }] : [];
      });
    },

    draw(things, moment) {
      if (gl.isContextLost()) return;
      const { view, style, feet, marks } = moment;
      if (settledNumbers < 0) {
        settledNumbers = settled.length;
        hand(settled, 'settled');
      }
      hand(things, 'moving');
      for (let i = 0; i < width * height; i++) {
        cells[i * 4 + 1] = feet[i] ?? 0;
        cells[i * 4 + 2] = marks[i] ?? 0;
      }
      gl.activeTexture(gl.TEXTURE0 + PLACE.cells);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, width, height, gl.RGBA, gl.FLOAT, cells);
      const key = style.sun.join();
      if (key !== lampKey) {
        lampKey = key;
        const long = Math.hypot(...style.sun);
        style.sun = style.sun.map((value) => value / long) as Vec;
        lamp = lampOf(style.sun, half + 0.15);
      }

      gl.bindVertexArray(null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, depthFrame);
      gl.viewport(0, 0, DEPTH_SIZE, DEPTH_SIZE);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      begin(programs.shadow, moment);
      gl.uniformMatrix4fv(programs.shadow.place('camera'), false, lamp);
      gl.enable(gl.POLYGON_OFFSET_FILL);
      gl.polygonOffset(1.5, 3);
      drawThings('moving');
      drawThings('settled');
      gl.disable(gl.POLYGON_OFFSET_FILL);

      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      // From near to far, so that little is painted twice.
      begin(programs.thing, moment);
      drawThings('moving');
      drawThings('settled');
      begin(programs.frame, moment);
      gl.bindVertexArray(frame);
      gl.drawElements(gl.TRIANGLES, ring.triangles.length, gl.UNSIGNED_INT, 0);
      begin(programs.land, moment);
      gl.bindVertexArray(ground.array);
      gl.drawElements(gl.TRIANGLES, ground.count, gl.UNSIGNED_INT, 0);
      begin(programs.water, moment);
      gl.bindVertexArray(sea.array);
      gl.drawElements(gl.TRIANGLES, sea.count, gl.UNSIGNED_INT, 0);
      begin(programs.table, moment);
      gl.uniform1f(programs.table.place('below'), -THICK);
      gl.uniform1f(programs.table.place('edge'), EDGE);
      gl.uniform3fv(programs.table.place('corners'), sightsOf(view));
      gl.bindVertexArray(table);
      gl.depthFunc(gl.LEQUAL);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.depthFunc(gl.LESS);

      gl.enable(gl.BLEND);
      gl.depthMask(false);
      if (fogged.length > 0) {
        // What is far away first.
        const far = ({ x, z }: { x: number; z: number }): number => (x - view.eye[0]) ** 2 + (z - view.eye[2]) ** 2;
        const boxes = fogged.slice().sort((a, b) => far(b) - far(a));
        begin(programs.cloud, moment);
        gl.bindVertexArray(cube);
        gl.bindBuffer(gl.ARRAY_BUFFER, copies);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(boxes.flatMap(({ x, z }) => [x, z])), gl.DYNAMIC_DRAW);
        gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 8, 0);
        gl.drawElementsInstanced(gl.TRIANGLES, 30, gl.UNSIGNED_INT, 0, boxes.length);
      }
      if (moment.puffs.length > 0) {
        begin(programs.puff, moment);
        gl.uniform3fv(programs.puff.place('across'), view.right);
        gl.uniform3fv(programs.puff.place('over'), view.up);
        gl.bindVertexArray(puffs);
        gl.bindBuffer(gl.ARRAY_BUFFER, copies);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(moment.puffs.flatMap(({ at, size, colour, strength }) => [...at, size, ...colour, strength])), gl.DYNAMIC_DRAW);
        for (const i of [0, 1]) gl.vertexAttribPointer(1 + i, 4, gl.FLOAT, false, 32, i * 16);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, moment.puffs.length);
      }
      gl.depthMask(true);
      gl.disable(gl.BLEND);
    },

    free() {
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}
