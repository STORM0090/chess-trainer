// Draws a 3D sea map of any size: shadows first, then what stands, the land, the water, the frame and
// the clouds. It knows nothing of the game: it is told what stands where.

import { rayAt, THICK, type View } from '../../ui/board3d/camera.ts';
import { makeDepth, makeProgram, setValue, smoothPicture, type Program } from '../../ui/piece3d/gl.ts';
import { lookAlong } from '../../ui/piece3d/renderer.ts';
import { join, loft, type Shape, type Vec } from '../../ui/piece3d/shape.ts';
import { billows, CLOUDS, RIPPLES, ripples } from './noise.ts';
import * as code from './shaders.ts';
import type { Style } from './styles.ts';
import { FINE, heightsOf, isWet, WATER, type Land, type Post } from './terrain.ts';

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
  /** Neither: it is the pirates'. */
  nobody?: boolean;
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
  /** How pale it is, how much ice is on it, how much it shines by itself: all from 0 to 1. */
  tired?: number;
  ice?: number;
  shine?: number;
  /** Something to walk on: it carries the marks of its cell. */
  deck?: boolean;
  /** How far it reaches from its place, when that is more than a cell. */
  wide?: number;
}

export interface Puff {
  at: Vec;
  size: number;
  colour: Vec;
  /** How much it hides. */
  strength: number;
  /** It is higher than the clouds. */
  above?: boolean;
}

/** What changes from frame to frame, apart from the things. */
export interface Moment {
  view: View;
  style: Style;
  /** In seconds. */
  time: number;
  /** For every cell: how wide the foot is that stands there, its marks (code.MARK), and how burnt it is. */
  feet: Float32Array;
  marks: Uint16Array;
  burnt?: Float32Array;
  /** Pieces on their way, three numbers each: x, z, width of the foot. Up to code.MOST.walking. */
  walking: number[];
  /** Ships, four numbers each: x, z, and the direction they look, longer than 1 while they sail. Up to code.MOST.hulls. */
  hulls: number[];
  /** The kraken under water: x, z, how dark its shadow is, how it lies. */
  beast?: number[];
  /** A line around a castle: x, z, how far from there it runs. */
  walls?: number[];
  puffs: readonly Puff[];
  /** Where shadows have changed since the last picture: x and z of what has moved. Everywhere, when it is not said. */
  stirred?: readonly (readonly [number, number])[];
}

export interface Picture {
  /** Whether the chip has made everything. Throws when it refuses something. */
  ready(): boolean;
  shape(name: string, shape: Shape): void;
  /** Makes the land. The posts stand on it and never change their place. */
  ground(posts: readonly Post[]): void;
  /** How much cloud lies on every cell, and how much mist, 0 to 1. */
  fog(clouds: Float32Array, mists?: Float32Array): void;
  draw(things: readonly Thing[], moment: Moment): void;
  free(): void;
}

export interface PictureOptions {
  /** Points of the picture of the shadows from edge to edge. */
  shadow?: number;
  /** Points of the map of heights along a cell. */
  fine?: number;
  /** How far clouds reach over the edge of a hidden cell: nothing shows at the edge itself. */
  over?: boolean;
}

const POINT = 7;
const COPY = 16;
/** Triangles of the nets of land and water along one cell of the map. */
const NET = { land: 16, water: 8 };
/** Points of the picture of the fog along one cell. */
const VEIL = 8;
/** The clouds are drawn so many times smaller. */
const COARSE = 2;
/** The places of the pictures. */
const PLACE = { depth: 0, ground: 1, cells: 2, ripple: 3, billow: 4, veil: 5, letters: 6, colours: 7, depths: 8, clouds: 9 };
/** The frame is so much wider than the map. */
export const RIM = 0.44;
/** The highest thing that throws a shadow. */
const HIGHEST = 2.6;
/** Looks into the shadows spread so wide on a map of eight by eight cells; larger maps have to be as soft. */
const SOFT = [11.7, 9.7] as const;

/** The frame around the map: a ring with a bevel, open in the middle. */
function frameOf(wide: number, deep: number): Shape {
  const line = (reach: number, corner: number, y: number): Vec[] =>
    [0, 1, 2, 3].flatMap((quarter) =>
      Array.from({ length: 6 }, (_, i): Vec => {
        const angle = ((quarter + i / 5) * Math.PI) / 2;
        const [mx, mz] = [quarter === 0 || quarter === 3 ? 1 : -1, quarter < 2 ? 1 : -1];
        return [mx * (wide + reach - corner) + corner * Math.cos(angle), y, mz * (deep + reach - corner) + corner * Math.sin(angle)];
      }),
    );
  const top = 0.035;
  const outer = [line(RIM, 0.12, -THICK), line(RIM, 0.12, top - 0.05), line(RIM - 0.05, 0.07, top)];
  const inner = [line(0.03, 1e-3, top), line(0, 1e-3, top - 0.03), line(0, 1e-3, WATER - 0.12)];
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

/** The letters of the files, then the numbers of the ranks: eight in a row, eight rows. */
function drawLetters(files: number, ranks: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 8 * 64;
  canvas.height = 8 * 64;
  const context = canvas.getContext('2d');
  if (!context) return canvas;
  context.fillStyle = '#fff';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  const names = [...Array.from({ length: files }, (_, i) => String.fromCharCode(97 + i)), ...Array.from({ length: ranks }, (_, i) => `${i + 1}`)];
  names.forEach((name, i) => {
    context.font = `600 ${name.length > 1 ? 44 : 56}px Georgia, "Noto Serif", serif`;
    context.fillText(name, (i % 8) * 64 + 32, Math.floor(i / 8) * 64 + 34);
  });
  return canvas;
}

/** The sun looks at the map from far away: no perspective. Also how wide its picture is, to the right and up. */
function lampOf(sun: readonly number[], wide: number, deep: number): { matrix: number[]; spans: [number, number] } {
  const columns = lookAlong(sun);
  const corners = [-1, 1].flatMap((x) => [-1, 1].flatMap((z) => [-0.2, HIGHEST].map((y) => [x * wide, y, z * deep])));
  const matrix = new Array<number>(16).fill(0);
  const spans: [number, number] = [1, 1];
  [0, 1, 2].forEach((row) => {
    const axis = columns.map((column) => column[row] ?? 0);
    const places = corners.map((corner) => corner.reduce((sum, value, k) => sum + value * (axis[k] ?? 0), 0));
    const [low, high] = [Math.min(...places), Math.max(...places)];
    if (row < 2) spans[row] = high - low;
    const scale = (row === 2 ? -2 : 2) / (high - low);
    axis.forEach((value, k) => (matrix[k * 4 + row] = value * scale));
    matrix[12 + row] = (-(low + high) / 2) * scale;
  });
  matrix[15] = 1;
  return { matrix, spans };
}

/** The line of sight in the middle of the picture, and how it changes to the right and upwards. */
function sightsOf(view: View): number[] {
  const at = (across: number, down: number): Vec => rayAt(view, across, down).way;
  const [middle, right, top] = [at(0.5, 0.5), at(1, 0.5), at(0.5, 0)];
  return [...middle, ...right.map((value, k) => value - (middle[k] ?? 0)), ...top.map((value, k) => value - (middle[k] ?? 0))];
}

/** The nearest and the farthest distance that a camera draws. */
function rangeOf({ matrix, back }: View): [number, number] {
  // The matrix turns a distance `far` into (deep * far + start) / far, see viewOf of the camera.
  const k = back.reduce((best, value, i) => (Math.abs(value) > Math.abs(back[best] ?? 0) ? i : best), 0);
  const [deep, start] = [-(matrix[k * 4 + 2] ?? 0) / (back[k] ?? 1), (matrix[14] ?? 0) - ((matrix[15] ?? 0) * (matrix[k * 4 + 2] ?? 0)) / (matrix[k * 4 + 3] ?? 1)];
  return [-start / (deep + 1), -start / (deep - 1)];
}

const fill = (list: readonly number[], length: number): number[] => Array.from({ length }, (_, i) => list[i] ?? 0);

export function createPicture(canvas: HTMLCanvasElement, land: Land, { shadow = 2048, fine = FINE, over = false }: PictureOptions = {}): Picture | undefined {
  // The edges are made smooth here and not by the canvas: the clouds have to know how far away everything is.
  const gl = canvas.getContext('webgl2', { antialias: false, depth: false, alpha: false, powerPreference: 'high-performance' });
  if (!gl) return undefined;
  const { width, height } = land;
  const [halfWide, halfDeep] = [width / 2, height / 2];
  const depthSize = Math.min(shadow, gl.getParameter(gl.MAX_TEXTURE_SIZE) as number);

  const THING = ['at', 'up', 'light', 'spot', 'state', 'lean', 'more'];
  const make = (points: string, colours: string, names: string[]): Program => makeProgram(gl, points, colours, names);
  const programs = {
    thing: make(code.THING_POINTS, code.THING_COLOURS, THING),
    shadow: make(code.THING_POINTS, code.THING_SHADOW, THING),
    land: make(code.LAND_POINTS, code.LAND_COLOURS, ['corner']),
    water: make(code.WATER_POINTS, code.WATER_COLOURS, ['corner']),
    frame: make(code.FRAME_POINTS, code.FRAME_COLOURS, ['at', 'up']),
    table: make(code.TABLE_POINTS, code.TABLE_COLOURS, ['corner']),
    cloud: make(code.SCREEN_POINTS, code.CLOUD_COLOURS, ['corner']),
    whole: make(code.SCREEN_POINTS, code.WHOLE_COLOURS, ['corner']),
    puff: make(code.PUFF_POINTS, code.PUFF_COLOURS, ['corner', 'spot', 'tone']),
  };
  const asked = Object.values(programs);

  /* Pictures */

  const texture = (place: number, kind: number = gl.TEXTURE_2D): WebGLTexture => {
    const made = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + place);
    gl.bindTexture(kind, made);
    return made;
  };
  gl.activeTexture(gl.TEXTURE0);
  const depthFrame = makeDepth(gl, depthSize);
  const sharp = (): void => {
    for (const name of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, name, gl.NEAREST);
    for (const name of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, name, gl.CLAMP_TO_EDGE);
  };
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
  texture(PLACE.veil);
  const veil = new Uint8Array(width * height * VEIL * VEIL * 2);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8, width * VEIL, height * VEIL, 0, gl.RG, gl.UNSIGNED_BYTE, veil);
  smoothPicture(gl);
  texture(PLACE.letters);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, drawLetters(width, height));
  smoothPicture(gl);
  texture(PLACE.ground);
  smoothPicture(gl);
  texture(PLACE.cells);
  const cells = new Float32Array(width * height * 4);
  land.kinds.forEach((kind, i) => (cells[i * 4] = kind));
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, width, height, 0, gl.RGBA, gl.FLOAT, cells);
  sharp();

  /* What is drawn into before it gets to the screen */

  /** The picture itself with four points for one, then with one, then the clouds. */
  const [many, one, few] = [gl.createFramebuffer(), gl.createFramebuffer(), gl.createFramebuffer()];
  const [colours, deep, clouds] = [texture(PLACE.colours), texture(PLACE.depths), texture(PLACE.clouds)];
  const [manyColours, manyDeep] = [gl.createRenderbuffer(), gl.createRenderbuffer()];
  let [wide, high] = [0, 0];
  const samples = Math.min(4, gl.getParameter(gl.MAX_SAMPLES) as number);
  const sized = (): void => {
    if (canvas.width === wide && canvas.height === high) return;
    [wide, high] = [canvas.width, canvas.height];
    const small = [Math.ceil(wide / COARSE), Math.ceil(high / COARSE)] as const;
    gl.activeTexture(gl.TEXTURE0 + PLACE.colours);
    gl.bindTexture(gl.TEXTURE_2D, colours);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, wide, high, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    sharp();
    gl.activeTexture(gl.TEXTURE0 + PLACE.depths);
    gl.bindTexture(gl.TEXTURE_2D, deep);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, wide, high, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
    sharp();
    gl.activeTexture(gl.TEXTURE0 + PLACE.clouds);
    gl.bindTexture(gl.TEXTURE_2D, clouds);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, ...small, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    sharp();
    for (const [buffer, kind, place] of [
      [manyColours, gl.RGBA8, gl.COLOR_ATTACHMENT0],
      [manyDeep, gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT],
    ] as const) {
      gl.bindRenderbuffer(gl.RENDERBUFFER, buffer);
      gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, kind, wide, high);
      gl.bindFramebuffer(gl.FRAMEBUFFER, many);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, place, gl.RENDERBUFFER, buffer);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, one);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, colours, 0);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, deep, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, few);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, clouds, 0);
  };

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

  /** A net over some cells of the map. Only the triangles of those cells are drawn that somebody can see. */
  interface Net {
    array: WebGLVertexArrayObject;
    /** The corners of the triangles of every cell. */
    corners: number[][];
    /** How many corners are drawn now. */
    count: number;
  }
  const netOf = (stepsOf: (cell: number) => number): Net => {
    const points: number[] = [];
    const known = new Map<number, number>();
    const least = 48;
    const at = (x: number, y: number): number => {
      const key = y * least * (width * least + 1) + x;
      let index = known.get(key);
      if (index === undefined) {
        index = points.push(x / least - halfWide, y / least - halfDeep) / 2 - 1;
        known.set(key, index);
      }
      return index;
    };
    const corners = land.kinds.map((_, cell) => {
      const steps = stepsOf(cell);
      const [column, row] = [cell % width, Math.floor(cell / width)];
      const list: number[] = [];
      const long = least / (steps || 1);
      for (let y = 0; y < steps; y++) {
        for (let x = 0; x < steps; x++) {
          const [px, py] = [column * least + x * long, row * least + y * long];
          const [a, b, c, d] = [at(px, py), at(px + long, py), at(px, py + long), at(px + long, py + long)];
          list.push(a, c, b, b, c, d);
        }
      }
      return list;
    });
    const array = load(new Float32Array(points), [2], []);
    return { array, corners, count: 0 };
  };
  /** Cells that are drawn: all but those deep under the clouds. */
  let open = new Uint8Array(width * height).fill(1);
  const choose = (net: Net | undefined): void => {
    if (!net) return;
    const list = net.corners.filter((_, cell) => open[cell]);
    const all = new Uint32Array(list.reduce((sum, { length }) => sum + length, 0));
    let first = 0;
    for (const part of list) {
      all.set(part, first);
      first += part.length;
    }
    gl.bindVertexArray(net.array);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, all, gl.DYNAMIC_DRAW);
    net.count = all.length;
  };
  let ground: Net | undefined;
  let sea: Net | undefined;

  const ring = frameOf(halfWide, halfDeep);
  const frame = load(new Float32Array(ring.vertices.flatMap(({ at, up }) => [...at, ...up])), [3, 3], ring.triangles);
  const plate = new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]);
  const table = load(plate, [2]);
  const copies = gl.createBuffer();
  const puffs = load(plate, [2]);
  perCopy(1, 2);

  interface Stock {
    array: WebGLVertexArrayObject;
    count: number;
    /** Copies of this frame. */
    list: Thing[];
    first: number;
  }
  const stock = new Map<string, Stock>();
  let numbers = new Float32Array(COPY * 256);
  /** Sorts the copies by their shapes and hands them over. */
  const hand = (things: Iterable<Thing>): void => {
    for (const one of stock.values()) one.list.length = 0;
    let count = 0;
    for (const thing of things) {
      const one = stock.get(thing.shape);
      if (!one) continue;
      one.list.push(thing);
      count++;
    }
    if (count * COPY > numbers.length) numbers = new Float32Array(count * COPY * 2);
    let at = 0;
    for (const one of stock.values()) {
      one.first = at / COPY;
      for (const { x, y, z, size, turn, white, nobody, seed, glow = 0, tip, gone = 0, bend = 0, tired = 0, ice = 0, shine = 0, deck } of one.list) {
        numbers[at] = x;
        numbers[at + 1] = y;
        numbers[at + 2] = z;
        numbers[at + 3] = size;
        numbers[at + 4] = turn;
        numbers[at + 5] = nobody ? 2 : white ? 1 : 0;
        numbers[at + 6] = seed;
        numbers[at + 7] = glow;
        numbers[at + 8] = tip?.[0] ?? 0;
        numbers[at + 9] = tip?.[1] ?? 0;
        numbers[at + 10] = gone;
        numbers[at + 11] = bend;
        numbers[at + 12] = tired;
        numbers[at + 13] = ice;
        numbers[at + 14] = shine;
        numbers[at + 15] = deck ? 1 : 0;
        at += COPY;
      }
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, copies);
    gl.bufferData(gl.ARRAY_BUFFER, numbers.subarray(0, at), gl.DYNAMIC_DRAW);
  };
  const drawThings = (): void => {
    gl.bindBuffer(gl.ARRAY_BUFFER, copies);
    for (const { array, count, list, first } of stock.values()) {
      if (list.length === 0) continue;
      gl.bindVertexArray(array);
      for (const i of [0, 1, 2, 3]) gl.vertexAttribPointer(3 + i, 4, gl.FLOAT, false, COPY * 4, (first * COPY + i * 4) * 4);
      gl.drawElementsInstanced(gl.TRIANGLES, count, gl.UNSIGNED_INT, 0, list.length);
    }
  };

  let cloudy = false;
  /** The clouds and the mist of every cell as they were given the last time. */
  const veiled = new Float32Array(width * height * 2);
  let lampKey = '';
  let lamp: number[] = [];
  let spread: [number, number] = [1, 1];
  /** Whether anything has been drawn into the shadows yet. */
  let shaded = false;

  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.CULL_FACE);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  /** What every program of the picture needs to know. */
  const begin = (program: Program, { view, style, time, walking, hulls, beast, walls }: Moment): void => {
    program.use();
    const { place } = program;
    gl.uniformMatrix4fv(place('camera'), false, view.matrix);
    gl.uniformMatrix4fv(place('lamp'), false, lamp);
    gl.uniform2fv(place('spread'), spread);
    gl.uniform3fv(place('eye'), view.eye);
    gl.uniform1f(place('time'), time);
    gl.uniform2f(place('size'), width, height);
    gl.uniform3fv(place('walking'), fill(walking, code.MOST.walking * 3));
    gl.uniform4fv(place('hulls'), fill(hulls, code.MOST.hulls * 4));
    gl.uniform4fv(place('beast'), fill(beast ?? [], 4));
    gl.uniform4fv(place('walls'), walls ? [...walls.slice(0, 3), 1] : [0, 0, 0, 0]);
    gl.uniform2fv(place('range'), rangeOf(view));
    for (const [name, number] of Object.entries(PLACE)) gl.uniform1i(place(name), number);
    for (const [name, value] of Object.entries(style) as [string, number | number[]][]) {
      // `floor` is a function of the language of the shaders.
      const where = place(name === 'floor' ? 'floor_' : name);
      if (where) setValue(gl, where, typeof value === 'number' ? [value] : value);
    }
  };

  /** The part of the shadows in which these places can have changed something: left, low, wide, high in points. */
  const regionOf = (places: readonly (readonly [number, number])[]): [number, number, number, number] => {
    let [left, right, low, top] = [1, -1, 1, -1];
    for (const [x, z] of places) {
      for (let corner = 0; corner < 8; corner++) {
        const at = [x + (corner & 1 ? 1 : -1), corner & 2 ? HIGHEST : -0.4, z + (corner & 4 ? 1 : -1)];
        const [u, v] = [0, 1].map((row) => at.reduce((sum, value, k) => sum + value * (lamp[k * 4 + row] ?? 0), lamp[12 + row] ?? 0)) as [number, number];
        [left, right, low, top] = [Math.min(left, u), Math.max(right, u), Math.min(low, v), Math.max(top, v)];
      }
    }
    const point = (value: number): number => Math.min(depthSize, Math.max(0, Math.round((value * 0.5 + 0.5) * depthSize)));
    const [a, b] = [Math.max(0, point(left) - 2), Math.max(0, point(low) - 2)];
    return [a, b, Math.max(0, point(right) + 2 - a), Math.max(0, point(top) + 2 - b)];
  };
  const shade = (things: readonly Thing[], moment: Moment): void => {
    const { stirred } = moment;
    const isPart = shaded && stirred !== undefined;
    if (isPart && stirred.length === 0) return;
    gl.bindVertexArray(null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, depthFrame);
    gl.viewport(0, 0, depthSize, depthSize);
    let list = things;
    if (isPart) {
      const region = regionOf(stirred);
      gl.enable(gl.SCISSOR_TEST);
      gl.scissor(...region);
      const [left, low, wide_, high_] = region;
      const [u, v] = [(point: number) => (point / depthSize) * 2 - 1, (reach: number) => (reach / depthSize) * 2];
      const [a, b, c, d] = [u(left), u(low), u(left) + v(wide_), u(low) + v(high_)];
      // Only what can throw a shadow into that part.
      list = things.filter(({ x, y, z, wide: reach = 1.2 }) => {
        const [px, py] = [0, 1].map((row) => x * (lamp[row] ?? 0) + (y + 0.6) * (lamp[4 + row] ?? 0) + z * (lamp[8 + row] ?? 0) + (lamp[12 + row] ?? 0)) as [number, number];
        const [rx, ry] = [(2 * reach) / spans[0], (2 * reach) / spans[1]];
        return px + rx > a && px - rx < c && py + ry > b && py - ry < d;
      });
    }
    gl.clear(gl.DEPTH_BUFFER_BIT);
    hand(list);
    begin(programs.shadow, moment);
    gl.uniformMatrix4fv(programs.shadow.place('camera'), false, lamp);
    gl.enable(gl.POLYGON_OFFSET_FILL);
    gl.polygonOffset(1.5, 3);
    drawThings();
    gl.disable(gl.POLYGON_OFFSET_FILL);
    gl.disable(gl.SCISSOR_TEST);
    shaded = true;
  };
  let spans: [number, number] = [1, 1];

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
      vertices.forEach(({ at, up, light, stuff = 0 }, i) => {
        data.set(at, i * POINT);
        data.set(up, i * POINT + 3);
        data[i * POINT + 6] = light + 2 * stuff;
      });
      const array = load(data, [3, 3, 1], triangles);
      perCopy(3, 4);
      stock.set(name, { array, count: triangles.length, list: [], first: 0 });
    },

    ground(posts) {
      const map = heightsOf(land, posts, fine);
      gl.activeTexture(gl.TEXTURE0 + PLACE.ground);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, map.width, map.height, 0, gl.RGBA, gl.FLOAT, map.data);
      // The net is fine only where the land goes down to the sea; the rest of it is flat.
      const steep = new Uint8Array(width * height);
      const dry = new Uint8Array(width * height).fill(1);
      for (let y = 0; y < map.height; y++) {
        for (let x = 0; x < map.width; x++) {
          const i = (y * map.width + x) * 4;
          const level = map.data[i] ?? 0;
          const isEdge = Math.abs(level) > 0.0015 && level > WATER - 0.06;
          const isNear = (map.data[i + 2] ?? 0) < 0.2;
          if (!isEdge && !isNear) continue;
          // A point on the edge of a cell belongs to its neighbour too.
          for (const dy of [-1, 1]) {
            for (const dx of [-1, 1]) {
              const [column, row] = [Math.floor((x + dx) / fine), Math.floor((y + dy) / fine)];
              if (column < 0 || row < 0 || column >= width || row >= height) continue;
              if (isEdge) steep[row * width + column] = 1;
              if (isNear) dry[row * width + column] = 0;
            }
          }
        }
      }
      ground = netOf((cell) => (steep[cell] ? NET.land : isWet(land.kinds[cell] ?? 0) ? 0 : 1));
      sea = netOf((cell) => (dry[cell] ? 0 : NET.water));
      choose(ground);
      choose(sea);
    },

    fog(strength, mists) {
      const at = (list: Float32Array | undefined, column: number, row: number): number =>
        list?.[Math.min(height - 1, Math.max(0, row)) * width + Math.min(width - 1, Math.max(0, column))] ?? 0;
      const next = new Uint8Array(width * height);
      /** Whether a cell has changed since the last time. */
      const differs = (column: number, row: number): boolean => {
        const [c, r] = [Math.min(width - 1, Math.max(0, column)), Math.min(height - 1, Math.max(0, row))];
        return veiled[(r * width + c) * 2] !== at(strength, c, r) || veiled[(r * width + c) * 2 + 1] !== at(mists, c, r);
      };
      cloudy = false;
      for (let row = 0; row < height; row++) {
        for (let column = 0; column < width; column++) {
          const around: [number, number, number, number][] = [];
          let [least, most, moist, dewy] = [1, 0, 1, 0];
          for (let dy = -1; dy <= 1; dy++) {
            for (let dx = -1; dx <= 1; dx++) {
              const [value, mist] = [at(strength, column + dx, row + dy), at(mists, column + dx, row + dy)];
              around.push([dx, dy, value, mist]);
              [least, most, moist, dewy] = [Math.min(least, value), Math.max(most, value), Math.min(moist, mist), Math.max(dewy, mist)];
            }
          }
          if (least < 0.99) next[row * width + column] = 1;
          if (most > 0.01 || dewy > 0.01) cloudy = true;
          if (!around.some(([dx, dy]) => differs(column + dx, row + dy))) continue;
          const [same, sameMist] = [least === most, moist === dewy];
          for (let y = 0; y < VEIL; y++) {
            for (let x = 0; x < VEIL; x++) {
              const [px, py] = [(x + 0.5) / VEIL, (y + 0.5) / VEIL];
              let [value, mist] = [over ? most : least, moist];
              if (!same || !sameMist) {
                [value, mist] = [over ? 0 : at(strength, column, row), 0];
                let all = 0;
                for (const [dx, dy, one_, own] of around) {
                  const far = Math.hypot(Math.max(dx - px, 0, px - dx - 1), Math.max(dy - py, 0, py - dy - 1));
                  // Clouds reach over the edge, or the land beyond it would show; or they end before it.
                  value = over ? Math.max(value, one_ - far * 2.3) : Math.min(value, one_ + far * 2.1);
                  // The mist flows softly from cell to cell.
                  const [wx, wy] = [Math.max(0, 1 - Math.abs(dx + 0.5 - px)), Math.max(0, 1 - Math.abs(dy + 0.5 - py))];
                  mist += own * wx * wy;
                  all += wx * wy;
                }
                mist /= all || 1;
              }
              const point = ((row * VEIL + y) * width * VEIL + column * VEIL + x) * 2;
              veil[point] = Math.round(255 * Math.min(1, Math.max(0, value)));
              veil[point + 1] = Math.round(255 * mist);
            }
          }
        }
      }
      for (let cell = 0; cell < width * height; cell++) {
        veiled[cell * 2] = strength[cell] ?? 0;
        veiled[cell * 2 + 1] = mists?.[cell] ?? 0;
      }
      gl.activeTexture(gl.TEXTURE0 + PLACE.veil);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, width * VEIL, height * VEIL, gl.RG, gl.UNSIGNED_BYTE, veil);
      if (next.some((value, cell) => value !== open[cell])) {
        open = next;
        choose(ground);
        choose(sea);
      }
    },

    draw(things, moment) {
      if (gl.isContextLost() || !ground || !sea || canvas.width === 0 || canvas.height === 0) return;
      const { view, style, feet, marks, burnt } = moment;
      sized();
      for (let i = 0; i < width * height; i++) {
        cells[i * 4 + 1] = feet[i] ?? 0;
        cells[i * 4 + 2] = marks[i] ?? 0;
        cells[i * 4 + 3] = burnt?.[i] ?? 0;
      }
      gl.activeTexture(gl.TEXTURE0 + PLACE.cells);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, width, height, gl.RGBA, gl.FLOAT, cells);
      const key = style.sun.join();
      if (key !== lampKey) {
        lampKey = key;
        const long = Math.hypot(...style.sun);
        style.sun = style.sun.map((value) => value / long) as Vec;
        ({ matrix: lamp, spans } = lampOf(style.sun, halfWide + 0.15, halfDeep + 0.15));
        spread = [SOFT[0] / spans[0], SOFT[1] / spans[1]];
        shaded = false;
      }
      shade(things, moment);

      gl.bindFramebuffer(gl.FRAMEBUFFER, many);
      gl.viewport(0, 0, wide, high);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      // Only what can be in the picture.
      const { matrix, aspect } = view;
      const [slopeX, slopeY] = [Math.hypot(matrix[0] ?? 0, matrix[4] ?? 0, matrix[8] ?? 0), Math.hypot(matrix[1] ?? 0, matrix[5] ?? 0, matrix[9] ?? 0)];
      hand(
        aspect > 0
          ? things.filter(({ x, y, z, wide: reach = 1.2 }) => {
              const row = (k: number): number => (matrix[k] ?? 0) * x + (matrix[k + 4] ?? 0) * (y + 0.5) + (matrix[k + 8] ?? 0) * z + (matrix[k + 12] ?? 0);
              const far = row(3) + reach;
              return Math.abs(row(0)) < far + reach * slopeX && Math.abs(row(1)) < far + reach * slopeY;
            })
          : things,
      );
      // From near to far, so that little is painted twice.
      begin(programs.thing, moment);
      drawThings();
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
      gl.uniform2f(programs.table.place('edge'), halfWide + RIM, halfDeep + RIM);
      const sights = sightsOf(view);
      gl.uniform3fv(programs.table.place('corners'), sights);
      gl.bindVertexArray(table);
      gl.depthFunc(gl.LEQUAL);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.depthFunc(gl.LESS);
      gl.depthMask(false);
      const blow = (list: readonly Puff[]): void => {
        if (list.length === 0) return;
        gl.enable(gl.BLEND);
        begin(programs.puff, moment);
        gl.uniform3fv(programs.puff.place('across'), view.right);
        gl.uniform3fv(programs.puff.place('over'), view.up);
        gl.bindVertexArray(puffs);
        gl.bindBuffer(gl.ARRAY_BUFFER, copies);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(list.flatMap(({ at, size, colour, strength }) => [...at, size, ...colour, strength])), gl.DYNAMIC_DRAW);
        for (const i of [0, 1]) gl.vertexAttribPointer(1 + i, 4, gl.FLOAT, false, 32, i * 16);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, list.length);
        gl.disable(gl.BLEND);
      };
      blow(moment.puffs.filter(({ above }) => !above));

      // Four points become one, for the colours and for the distances.
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, many);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, one);
      gl.depthMask(true);
      gl.blitFramebuffer(0, 0, wide, high, 0, 0, wide, high, gl.COLOR_BUFFER_BIT, gl.NEAREST);
      gl.blitFramebuffer(0, 0, wide, high, 0, 0, wide, high, gl.DEPTH_BUFFER_BIT, gl.NEAREST);
      gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]);
      gl.disable(gl.DEPTH_TEST);
      const small = [Math.ceil(wide / COARSE), Math.ceil(high / COARSE)] as const;
      if (cloudy) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, few);
        gl.viewport(0, 0, ...small);
        begin(programs.cloud, moment);
        gl.uniform3fv(programs.cloud.place('corners'), sights);
        gl.bindVertexArray(table);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, wide, high);
      begin(programs.whole, moment);
      gl.uniform2f(programs.whole.place('coarse'), ...(cloudy ? small : ([0, 0] as const)));
      gl.bindVertexArray(table);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      blow(moment.puffs.filter(({ above }) => above));
      gl.enable(gl.DEPTH_TEST);
    },

    free() {
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}
