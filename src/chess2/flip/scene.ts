// Draws the board that is turned over, with WebGL 2: the chessboard of the trainer on one side, the sea
// of Chess 2 on the other, the pieces, the screws, the sword and the table, all in one light and with
// one picture of the shadows. It knows nothing of the story: it is told what is where.

import { THICK } from '../../ui/board3d/camera.ts';
import { makeDepth, makeProgram, setValue, smoothPicture, type Program } from '../../ui/piece3d/gl.ts';
import { lookAlong, WOOD } from '../../ui/piece3d/renderer.ts';
import { KEY, SHADOW_COLOURS } from '../../ui/piece3d/shaders.ts';
import type { Shape, Vec } from '../../ui/piece3d/shape.ts';
import { LAND } from '../world/diorama.ts';
import type { Thing } from '../world/picture.ts';
import * as sea from '../world/shaders.ts';
import { STYLES } from '../world/styles.ts';
import { RIPPLES } from '../world/noise.ts';
import { BOARD } from './bodies.ts';
import type { SeaParts } from './parts.ts';
import * as code from './shaders.ts';
import { blade, core, lowerHalf, screw, upperHalf } from './shapes.ts';
import { directionInside, inside, times, type Spin } from './space.ts';
import { placeOfBoard, placeOfSea, type BoardPose } from './times.ts';

/** One copy of a shape in the room. */
export interface Figure {
  /** A piece by its letter, `screw` or `blade`. */
  shape: string;
  white: boolean;
  /** Where its foot is. */
  at: Vec;
  spin: Readonly<Spin>;
  size: number;
  /** 1: its edge shines in gold, -1: in red. */
  glow?: number;
  /** How much the letters of the blade shine. */
  heat?: number;
  /** What is below this height is inside the board, and not seen. */
  cut?: number;
}

/** The part of the room that throws shadows: to both sides, behind and in front of the middle, and how high. */
export interface Reach {
  side: number;
  far: number;
  near: number;
  high: number;
}

export interface Shot {
  matrix: number[];
  eye: Vec;
  /** The line of sight in the middle of the canvas, and how it changes to the right and upwards. */
  sights: number[];
  figures: readonly Figure[];
  /** Black sits in front: the letters and numbers of the frame are theirs. */
  black: boolean;
  board: BoardPose;
  reach: Reach;
  /** How much of the table is seen. */
  table: number;
  /** The holes of the screws: x, z, how far open, four times. */
  holes: number[];
  /** The slot of the blade: x, z, half its width, light. */
  slot: number[];
  seam: number;
  beam: number[];
  beamTone: Vec;
  pool: number[];
  /** The feet on the chessboard: x, z, width, up to 32 times. */
  feet: number[];
  /** The time of the water, how high it goes, what stands there, the feet by cells, the ships. */
  sea: { time: number; swell: number; things: readonly Thing[]; feet: Float32Array; hulls: number[] } | undefined;
}

export interface Scene {
  /** Whether the chip has made what the chessboard needs; throws when it refuses something. */
  ready(): boolean;
  /** The same for the sea. */
  seaReady(): boolean;
  shape(name: string, shape: Shape): void;
  sea(parts: SeaParts): void;
  draw(shot: Shot): void;
  free(): void;
}

/** The sea shines through between the halves of the board. */
const SEA_LIGHT: Vec = [0.16, 0.86, 0.95];
/** The letters of the blade: how far under the foot they begin, how high one is, half the width. */
const SCRIPT = [0.26, 0.285, 0.15];
const WRITTEN = 'CHESS 2';
/** Points of the picture of the shadows. */
const DEPTH_SIZE = 3072;
/** The lamp of the trainer sees so much of the room: with that its shadows are as soft as they are. */
const [USUAL_WIDE, USUAL_HIGH] = [11.7, 9.7];
const [COPY, THING] = [12, 16];
const NET = 12;
const PLACE = { depth: 0, letters: 1, runes: 2, ground: 3, cells: 4, ripple: 5, veil: 6, billow: 7 };

function drawText(names: string, wide: number, high: number, font: string, across: boolean): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = across ? wide * names.length : wide;
  canvas.height = across ? high : high * names.length;
  const context = canvas.getContext('2d');
  if (!context) return canvas;
  context.fillStyle = '#fff';
  context.font = font;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  [...names].forEach((name, i) => context.fillText(name, (across ? i * wide : 0) + wide / 2, (across ? 0 : i * high) + high * 0.53));
  return canvas;
}

/** The lamp looks from far away: no perspective. Also how wide its picture is, to the right and up. */
function lampOver({ side, far, near, high }: Reach): { matrix: number[]; spans: [number, number] } {
  const columns = lookAlong(KEY);
  const corners = [-side, side].flatMap((x) => [-far, near].flatMap((z) => [-THICK - 0.05, high].map((y): Vec => [x, y, z])));
  const matrix = new Array<number>(16).fill(0);
  const spans: [number, number] = [1, 1];
  [0, 1, 2].forEach((row) => {
    const axis = columns.map((column) => column[row] ?? 0);
    const places = corners.map((corner) => corner.reduce((sum, value, k) => sum + value * (axis[k] ?? 0), 0));
    const [low, top] = [Math.min(...places), Math.max(...places)];
    if (row < 2) spans[row] = top - low;
    const scale = (row === 2 ? -2 : 2) / (top - low);
    axis.forEach((value, k) => (matrix[k * 4 + row] = value * scale));
    matrix[12 + row] = (-(low + top) / 2) * scale;
  });
  matrix[15] = 1;
  return { matrix, spans };
}

export function createScene(canvas: HTMLCanvasElement): Scene | undefined {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: 'high-performance' });
  if (!gl) return undefined;

  const FIGURE = ['at', 'up', 'light', 'spot', 'spin', 'state'];
  const THINGS = ['at', 'up', 'light', 'spot', 'state', 'lean', 'more'];
  const own = {
    figure: makeProgram(gl, code.FIGURE_POINTS, code.FIGURE_COLOURS, FIGURE),
    shadow: makeProgram(gl, code.FIGURE_POINTS, SHADOW_COLOURS, FIGURE),
    board: makeProgram(gl, code.BOARD_POINTS, code.BOARD_COLOURS, ['at', 'up']),
    core: makeProgram(gl, code.BODY_SHADOW_POINTS, SHADOW_COLOURS, ['at', 'up']),
    table: makeProgram(gl, code.TABLE_POINTS, code.TABLE_COLOURS, ['corner']),
  };
  const asked: Program[] = Object.values(own);
  let water: { thing: Program; shade: Program; land: Program; sea: Program; frame: Program } | undefined;
  let waterAsked: Program[] = [];

  /* Pictures */

  gl.activeTexture(gl.TEXTURE0);
  const depthSize = Math.min(DEPTH_SIZE, gl.getParameter(gl.MAX_TEXTURE_SIZE) as number);
  const depthFrame = makeDepth(gl, depthSize);
  const texture = (place: number, kind: number = gl.TEXTURE_2D): void => {
    gl.activeTexture(gl.TEXTURE0 + place);
    gl.bindTexture(kind, gl.createTexture());
  };
  texture(PLACE.letters);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, drawText('abcdefgh12345678', 64, 64, '600 60px system-ui, sans-serif', true));
  smoothPicture(gl);
  texture(PLACE.runes);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, drawText(WRITTEN, 128, 128, '700 118px Georgia, "Noto Serif", serif', false));
  gl.generateMipmap(gl.TEXTURE_2D);
  smoothPicture(gl);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);

  /* Shapes */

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
  interface Solid {
    array: WebGLVertexArrayObject;
    count: number;
  }
  const solid = ({ vertices, triangles }: Shape): Solid => ({ array: load(new Float32Array(vertices.flatMap(({ at, up }) => [...at, ...up])), [3, 3], triangles), count: triangles.length });
  const [upper, lower, body] = [solid(upperHalf()), solid(lowerHalf()), solid(core())];
  const plate = load(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), [2]);
  const drawSolid = ({ array, count }: Solid): void => {
    gl.bindVertexArray(array);
    gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_INT, 0);
  };

  /** Shapes of which there are copies; `per` numbers belong to each. */
  interface Stock extends Solid {
    first: number;
    copies: number;
  }
  const crowd = (per: number) => {
    const stock = new Map<string, Stock>();
    const buffer = gl.createBuffer();
    return {
      stock,
      add(name: string, { vertices, triangles }: Shape): void {
        const data = new Float32Array(vertices.length * 7);
        vertices.forEach(({ at, up, light, stuff = 0 }, i) => data.set([...at, ...up, light + 2 * stuff], i * 7));
        const array = load(data, [3, 3, 1], triangles);
        for (let place = 3; place < 3 + per / 4; place++) {
          gl.enableVertexAttribArray(place);
          gl.vertexAttribDivisor(place, 1);
        }
        stock.set(name, { array, count: triangles.length, first: 0, copies: 0 });
      },
      /** Takes the copies in, sorted by their shapes. */
      stand(copies: ReadonlyMap<string, number[]>): void {
        const all: number[] = [];
        for (const [name, one] of stock) {
          const numbers = copies.get(name) ?? [];
          [one.first, one.copies] = [all.length / per, numbers.length / per];
          for (const value of numbers) all.push(value);
        }
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(all), gl.DYNAMIC_DRAW);
      },
      draw(): void {
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        for (const { array, count, first, copies } of stock.values()) {
          if (copies === 0) continue;
          gl.bindVertexArray(array);
          for (let i = 0; i < per / 4; i++) gl.vertexAttribPointer(3 + i, 4, gl.FLOAT, false, per * 4, (first * per + i * 4) * 4);
          gl.drawElementsInstanced(gl.TRIANGLES, count, gl.UNSIGNED_INT, 0, copies);
        }
      },
    };
  };
  const figures = crowd(COPY);
  const things = crowd(THING);
  figures.add('screw', screw());
  figures.add('blade', blade());

  let net: Solid | undefined;
  let sheet: Solid | undefined;
  const cells = new Float32Array(LAND.width * LAND.height * 4);
  /** The sea has been drawn once: a graphics chip finishes its programs only then. */
  let warmed = false;

  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.CULL_FACE);
  gl.clearColor(0, 0, 0, 0);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  const isReady = (list: Program[]): boolean => {
    if (gl.isContextLost()) return false;
    while (list[0]?.ready()) {
      // One that is refused stays in the list: there will be no picture.
      list[0].check();
      list.shift();
    }
    return list.length === 0;
  };

  /** What the programs of the board, the pieces and the table need to know. */
  const begin = ({ use, place }: Program, shot: Shot, lamp: number[], blur: number, board: number[]): void => {
    use();
    gl.uniformMatrix4fv(place('camera'), false, shot.matrix);
    gl.uniformMatrix4fv(place('lamp'), false, lamp);
    gl.uniformMatrix4fv(place('body'), false, board);
    gl.uniform3fv(place('eye'), shot.eye);
    gl.uniform1f(place('blur'), blur);
    gl.uniform4fv(place('beam'), shot.beam);
    gl.uniform3fv(place('beamTone'), shot.beamTone);
    gl.uniform4fv(place('pool'), shot.pool);
    gl.uniform1f(place('seam'), shot.seam);
    gl.uniform3fv(place('seamTone'), SEA_LIGHT);
    gl.uniform1i(place('depth'), PLACE.depth);
  };

  /** What the programs of the sea need to know: the room as it is seen from the sea. */
  const beginSea = ({ use, place }: Program, shot: Shot, camera: number[], eye: Vec, sun: Vec, lamp: number[], spans: [number, number]): void => {
    use();
    const { time = 0, swell = 1, hulls = [] } = shot.sea ?? {};
    gl.uniformMatrix4fv(place('camera'), false, camera);
    gl.uniformMatrix4fv(place('lamp'), false, lamp);
    gl.uniform2f(place('spread'), USUAL_WIDE / spans[0], USUAL_HIGH / spans[1]);
    gl.uniform3fv(place('eye'), eye);
    gl.uniform1f(place('time'), time);
    gl.uniform2f(place('size'), LAND.width, LAND.height);
    gl.uniform4fv(place('hulls'), Array.from({ length: sea.MOST.hulls * 4 }, (_, i) => hulls[i] ?? 0));
    for (const [name, number] of Object.entries(PLACE)) gl.uniform1i(place(name), number);
    const style = { ...STYLES.study, sun, swell: STYLES.study.swell * swell };
    for (const [name, value] of Object.entries(style) as [string, number | number[]][]) {
      // `floor` is a function of the language of the shaders.
      const where = place(name === 'floor' ? 'floor_' : name);
      if (where) setValue(gl, where, typeof value === 'number' ? [value] : value);
    }
  };

  return {
    ready: () => isReady(asked),
    seaReady: () => water !== undefined && isReady(waterAsked),

    shape: (name, shape) => figures.add(name, shape),

    sea({ shapes, heights, ripples }) {
      water = {
        thing: makeProgram(gl, sea.THING_POINTS, sea.THING_COLOURS, THINGS),
        shade: makeProgram(gl, sea.THING_POINTS, sea.THING_SHADOW, THINGS),
        land: makeProgram(gl, sea.LAND_POINTS, sea.LAND_COLOURS, ['corner']),
        sea: makeProgram(gl, sea.WATER_POINTS, sea.WATER_COLOURS, ['corner']),
        frame: makeProgram(gl, sea.FRAME_POINTS, sea.FRAME_COLOURS, ['at', 'up']),
      };
      waterAsked = Object.values(water);
      for (const [name, shape] of shapes) things.add(name, shape);
      texture(PLACE.ground);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, heights.width, heights.height, 0, gl.RGBA, gl.FLOAT, heights.data);
      smoothPicture(gl);
      texture(PLACE.cells);
      LAND.kinds.forEach((kind, i) => (cells[i * 4] = kind));
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, LAND.width, LAND.height, 0, gl.RGBA, gl.FLOAT, cells);
      for (const name of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, name, gl.NEAREST);
      texture(PLACE.ripple);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, RIPPLES, RIPPLES, 0, gl.RGBA, gl.UNSIGNED_BYTE, ripples);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      // There is no haze here, but the programs have a place for it.
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      texture(PLACE.veil);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 1, 1, 0, gl.RED, gl.UNSIGNED_BYTE, new Uint8Array(1));
      smoothPicture(gl);
      texture(PLACE.billow, gl.TEXTURE_3D);
      gl.texImage3D(gl.TEXTURE_3D, 0, gl.R8, 1, 1, 1, 0, gl.RED, gl.UNSIGNED_BYTE, new Uint8Array(1));
      gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);

      // One net for the land and one for the water: the same, with the letters of WebGL the same corners.
      const side = LAND.width * NET;
      const points = new Float32Array(2 * (side + 1) ** 2);
      const corners = new Uint32Array(6 * side * side);
      for (let y = 0; y <= side; y++) {
        for (let x = 0; x <= side; x++) {
          const at = y * (side + 1) + x;
          points.set([x / NET - LAND.width / 2, y / NET - LAND.height / 2], 2 * at);
          if (x < side && y < side) corners.set([at, at + side + 1, at + 1, at + 1, at + side + 1, at + side + 2], 6 * (y * side + x));
        }
      }
      net = sheet = { array: load(points, [2], corners), count: corners.length };
    },

    draw(shot) {
      if (gl.isContextLost() || canvas.width === 0 || canvas.height === 0) return;
      const { matrix: lamp, spans } = lampOver(shot.reach);
      const blur = (USUAL_WIDE / spans[0] + USUAL_HIGH / spans[1]) / 2;
      const board = placeOfBoard(shot.board);
      const back = placeOfSea(shot.board);
      const wet = water && net && sheet && shot.sea ? water : undefined;

      const copies = new Map<string, number[]>();
      for (const { shape, white, at, spin, size, glow = 0, heat = 0, cut = -99 } of shot.figures) {
        const list = copies.get(shape) ?? [];
        list.push(...at, size, ...spin, white ? 1 : 0, glow, heat, cut);
        copies.set(shape, list);
      }
      figures.stand(copies);
      if (wet && shot.sea) {
        const list = new Map<string, number[]>();
        for (const { shape, x, y, z, size, turn, white, seed, tip = [0, 0], bend = 0 } of shot.sea.things) {
          const numbers = list.get(shape) ?? [];
          numbers.push(x, y, z, size, turn, white ? 1 : 0, seed, 0, ...tip, 0, bend, 0, 0, 0, 0);
          list.set(shape, numbers);
        }
        things.stand(list);
      }

      gl.bindVertexArray(null);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, depthFrame);
      gl.viewport(0, 0, depthSize, depthSize);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.POLYGON_OFFSET_FILL);
      gl.polygonOffset(1.5, 3);
      own.shadow.use();
      gl.uniformMatrix4fv(own.shadow.place('camera'), false, lamp);
      figures.draw();
      if (shot.table > 0) {
        own.core.use();
        gl.uniformMatrix4fv(own.core.place('camera'), false, lamp);
        gl.uniformMatrix4fv(own.core.place('body'), false, board);
        drawSolid(body);
      }
      if (wet && shot.sea) {
        wet.shade.use();
        gl.uniformMatrix4fv(wet.shade.place('camera'), false, times(lamp, back));
        gl.uniform1f(wet.shade.place('time'), shot.sea.time);
        things.draw();
      }
      gl.disable(gl.POLYGON_OFFSET_FILL);

      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      // From near to far, so that little is painted twice.
      begin(own.figure, shot, lamp, blur, board);
      gl.uniform1i(own.figure.place('runes'), PLACE.runes);
      gl.uniform3fv(own.figure.place('script'), SCRIPT);
      (['black', 'white'] as const).forEach((colour, i) => {
        gl.uniform3fv(own.figure.place(`early[${i}]`), WOOD[colour].early);
        gl.uniform3fv(own.figure.place(`late[${i}]`), WOOD[colour].late);
        gl.uniform1f(own.figure.place(`gain[${i}]`), WOOD[colour].gain);
      });
      figures.draw();
      begin(own.board, shot, lamp, blur, board);
      gl.uniform1i(own.board.place('letters'), PLACE.letters);
      gl.uniform1f(own.board.place('black'), Number(shot.black));
      gl.uniform3fv(own.board.place('holes'), shot.holes);
      gl.uniform4fv(own.board.place('slot'), shot.slot);
      gl.uniform3fv(own.board.place('feet'), Array.from({ length: 96 }, (_, i) => shot.feet[i] ?? 0));
      drawSolid(upper);

      if (wet && net && sheet && shot.sea) {
        const eye = inside(back, shot.eye);
        const isSeen = eye[1] > 0;
        const [camera, sun, shade] = [times(shot.matrix, back), directionInside(back, KEY as unknown as Vec), times(lamp, back)];
        beginSea(wet.frame, shot, camera, eye, sun, shade, spans);
        drawSolid(lower);
        // The sea is seen by nobody who looks at the chessboard.
        if (isSeen || !warmed) {
          // The first time in a corner, before anybody needs it: later it would be a pause in the flight.
          if (!isSeen) gl.viewport(0, 0, 1, 1);
          warmed = true;
          for (let i = 0; i < shot.sea.feet.length; i++) cells[i * 4 + 1] = shot.sea.feet[i] ?? 0;
          gl.activeTexture(gl.TEXTURE0 + PLACE.cells);
          gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
          gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, LAND.width, LAND.height, gl.RGBA, gl.FLOAT, cells);
          beginSea(wet.thing, shot, camera, eye, sun, shade, spans);
          things.draw();
          beginSea(wet.land, shot, camera, eye, sun, shade, spans);
          drawSolid(net);
          beginSea(wet.sea, shot, camera, eye, sun, shade, spans);
          drawSolid(sheet);
          gl.viewport(0, 0, canvas.width, canvas.height);
        }
      } else drawPlain(shot, lamp, blur, back);

      gl.disable(gl.CULL_FACE);
      gl.enable(gl.BLEND);
      gl.depthFunc(gl.LEQUAL);
      begin(own.table, shot, lamp, blur, board);
      gl.uniform3fv(own.table.place('corners'), shot.sights);
      gl.uniform3fv(own.table.place('table'), STYLES.study.table);
      gl.uniform3fv(own.table.place('table2'), STYLES.study.table2);
      gl.uniform4f(own.table.place('plate'), shot.table, -THICK, BOARD, shot.board.lift);
      gl.bindVertexArray(plate);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.depthFunc(gl.LESS);
      gl.disable(gl.BLEND);
      gl.enable(gl.CULL_FACE);
    },

    free() {
      // While the chip still makes programs this would hold up the page until the last one is finished.
      const end = (): void => {
        if (![...asked, ...waterAsked].every((program) => program.ready())) setTimeout(end, 250);
        else gl.getExtension('WEBGL_lose_context')?.loseContext();
      };
      end();
    },
  };

  /** Before the sea is there, the lower half is plain wood like the upper one. */
  function drawPlain(shot: Shot, lamp: number[], blur: number, back: number[]): void {
    begin(own.board, { ...shot, seam: 0, slot: [0, 0, 0, 0], holes: new Array<number>(12).fill(0) }, lamp, blur, back);
    drawSolid(lower);
  }
}
