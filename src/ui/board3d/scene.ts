// Draws the 3D board with WebGL 2. Nothing runs by itself: a picture is drawn when `draw` is called,
// and the shadows are drawn anew only when something on the board has moved.

import { greyPicture, makeDepth, makeProgram, setValue, smoothPicture, type Program } from '../piece3d/gl.ts';
import type { Piece } from '../piece3d/pieces.ts';
import { lookAlong, WOOD, type Look } from '../piece3d/renderer.ts';
import { KEY, SHADOW_COLOURS } from '../piece3d/shaders.ts';
import { join, loft, type Shape, type Vec } from '../piece3d/shape.ts';
import { EDGE, THICK, type View } from './camera.ts';
import {
  BOARD_COLOURS,
  BOARD_POINTS,
  menColours,
  MEN_POINTS,
  SNOW_COLOURS,
  SNOW_POINTS,
  TABLE_COLOURS,
  TABLE_POINTS,
} from './shaders.ts';

/** One piece as it is to be seen now. */
export interface Figure {
  /** `storm` is the piece on its counter. */
  shape: Piece | 'storm';
  white: boolean;
  x: number;
  y: number;
  z: number;
  size: number;
  /** Turned around its middle, in radians. */
  turn: number;
  /** The snow on it, from 0 to 1, and how strongly its edge glows: 1 for a chosen piece, -1 for a king in check. */
  snow: number;
  glow: number;
}

export interface Marks {
  /** Two numbers for each square, from the far left corner: `MARK` and how wide the foot on it is. */
  squares: Float32Array;
  /** Two feet on their way: x, z and width, or 0. */
  walking: Float32Array;
  /** An arrow from x, z to x, z. */
  arrow: Float32Array;
}

export interface Scene {
  /** Whether the chip has made all that a picture needs; throws when it refuses something. A picture before that makes the page wait. */
  ready(): boolean;
  /**
   * Takes in the shape of a piece. One with a look of its own is there as soon as the chip has made
   * that look, and is left out when the chip refuses it.
   */
  shape(name: Figure['shape'], shape: Shape, look?: Look): Promise<void>;
  /** Whether this shape can be drawn. */
  has(name: Figure['shape']): boolean;
  /** Who sits in front: the letters of the frame go with it. */
  side(black: boolean): void;
  stand(figures: readonly Figure[]): void;
  mark(marks: Marks): void;
  /** Gets ready for snow. */
  winter(): void;
  /** The snow of one square: `HEIGHTS`² heights, row after row. */
  fall(column: number, row: number, heights: Float32Array): void;
  /** Whether snow lies on the squares at all. */
  snowy(on: boolean): void;
  draw(view: View): void;
  free(): void;
}

/** Points of the height map along one square. */
export const HEIGHTS = 48;
/** Cells of the cloth of snow along the board: fine enough for the prints, their light comes from the height map. */
const CLOTH = 144;
const DEPTH_SIZE = 2048;
const NUMBERS = { point: 7, copy: 8 };
/** How often to ask whether the chip has finished, in milliseconds. */
const ASK_MS = 8;

/** A slab with round corners and a bevel. Its upper side is a fan around the middle. */
function slab(): Shape {
  const line = (half: number, corner: number, y: number): Vec[] =>
    [0, 1, 2, 3].flatMap((quarter) =>
      Array.from({ length: 6 }, (_, i): Vec => {
        const angle = ((quarter + i / 5) * Math.PI) / 2;
        const [mx, mz] = [quarter === 0 || quarter === 3 ? 1 : -1, quarter < 2 ? 1 : -1];
        return [mx * (half - corner) + corner * Math.cos(angle), y, mz * (half - corner) + corner * Math.sin(angle)];
      }),
    );
  const [top, rim, foot] = [line(EDGE - 0.05, 0.05, 0), line(EDGE, 0.1, -0.05), line(EDGE, 0.1, -THICK)];
  const up: Vec = [0, 1, 0];
  const lid: Shape = {
    vertices: [[0, 0, 0] as Vec, ...top].map((at) => ({ at, up, light: 1 })),
    triangles: top.flatMap((_, i) => [0, 1 + ((i + 1) % top.length), 1 + i]),
  };
  const walls = [foot, rim, top].map((points) => ({ points: points.slice().reverse(), light: 1 }));
  return join(lid, loft(walls));
}

/** a to h, then 1 to 8, side by side. */
function drawLetters(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 16 * 64;
  canvas.height = 64;
  const context = canvas.getContext('2d');
  if (!context) return canvas;
  context.fillStyle = '#fff';
  context.font = '600 60px system-ui, sans-serif';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  [...'abcdefgh12345678'].forEach((letter, i) => context.fillText(letter, i * 64 + 32, 34));
  return canvas;
}

/** The light looks at the board from far away: no perspective. The board with its pieces just fits into its picture. */
function lampOver(): number[] {
  const columns = lookAlong(KEY);
  const corners = [-1, 1].flatMap((x) => [-1, 1].flatMap((z) => [-0.05, 1.7].map((y) => [x * 4.1, y, z * 4.1])));
  const matrix = new Array<number>(16).fill(0);
  [0, 1, 2].forEach((row) => {
    const axis = columns.map((column) => column[row] ?? 0);
    const places = corners.map((corner) => corner.reduce((sum, value, k) => sum + value * (axis[k] ?? 0), 0));
    const [low, high] = [Math.min(...places), Math.max(...places)];
    // What is nearer to the light has the smaller depth.
    const scale = (row === 2 ? -2 : 2) / (high - low);
    axis.forEach((value, k) => (matrix[k * 4 + row] = value * scale));
    matrix[12 + row] = (-(low + high) / 2) * scale;
  });
  matrix[15] = 1;
  return matrix;
}

export function createScene(canvas: HTMLCanvasElement): Scene | undefined {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true });
  if (!gl) return undefined;

  const MAN = ['at', 'up', 'light', 'spot', 'state'];
  const plain = makeProgram(gl, MEN_POINTS, menColours(), MAN);
  const shadow = makeProgram(gl, MEN_POINTS, SHADOW_COLOURS, MAN);
  const board = makeProgram(gl, BOARD_POINTS, BOARD_COLOURS, ['at', 'up']);
  const table = makeProgram(gl, TABLE_POINTS, TABLE_COLOURS, ['corner']);
  /** What the chip is still making for the picture. */
  const asked = [plain, shadow, board, table];
  let cloth: { program: Program; array: WebGLVertexArrayObject; count: number } | undefined;

  // The places of the pictures: 0 shadows, 1 letters, 2 snow, 3 and on: the look of StormTrack.
  const depthFrame = makeDepth(gl, DEPTH_SIZE);
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, drawLetters());
  smoothPicture(gl);

  /** Points in a buffer of their own, with the corners of the triangles. `sizes` says what a point has. */
  const load = (data: Float32Array, sizes: number[], triangles?: number[]): WebGLVertexArrayObject => {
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
  const ground = slab();
  const groundArray = load(new Float32Array(ground.vertices.flatMap(({ at, up }) => [...at, ...up])), [3, 3], ground.triangles);
  const tableArray = load(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), [2]);

  interface Stock {
    array: WebGLVertexArrayObject;
    count: number;
    program: Program;
    look: Look | undefined;
    /** Copies of this shape: the first one and how many. */
    first: number;
    copies: number;
  }
  const stock = new Map<Figure['shape'], Stock>();
  /** Programs that know the colours of the pieces, which stay the same. */
  const told = new Set<Program>();
  const copies = gl.createBuffer();

  const lamp = lampOver();
  let marks: Marks | undefined;
  let black = false;
  let snowy = false;
  let moved = true;

  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.CULL_FACE);
  gl.clearColor(0, 0, 0, 0);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  /** What every program of the picture needs to know. */
  const begin = ({ use, place }: Program, view: View): void => {
    use();
    gl.uniformMatrix4fv(place('camera'), false, view.matrix);
    gl.uniformMatrix4fv(place('lamp'), false, lamp);
    gl.uniform3fv(place('eye'), view.eye);
    gl.uniform1f(place('steep'), view.back[1]);
    if (!marks) return;
    gl.uniform2fv(place('squares'), marks.squares);
    gl.uniform3fv(place('walking'), marks.walking);
    gl.uniform4fv(place('arrow'), marks.arrow);
  };

  const tell = (program: Program, look: Look | undefined): void => {
    told.add(program);
    Object.keys(look?.pictures ?? {}).forEach((title, i) => gl.uniform1i(program.place(title), 3 + i));
    for (const [title, value] of Object.entries(look?.values ?? {})) setValue(gl, program.place(title), value);
    (['black', 'white'] as const).forEach((colour, i) => {
      gl.uniform3fv(program.place(`early[${i}]`), WOOD[colour].early);
      gl.uniform3fv(program.place(`late[${i}]`), WOOD[colour].late);
      gl.uniform1f(program.place(`gain[${i}]`), WOOD[colour].gain);
    });
  };

  const drawMen = (prepare: (one: Stock) => void): void => {
    for (const one of stock.values()) {
      if (one.copies === 0) continue;
      prepare(one);
      gl.bindVertexArray(one.array);
      gl.bindBuffer(gl.ARRAY_BUFFER, copies);
      for (const [i, place] of [3, 4].entries()) {
        gl.vertexAttribPointer(place, 4, gl.FLOAT, false, NUMBERS.copy * 4, (one.first * NUMBERS.copy + i * 4) * 4);
      }
      gl.drawElementsInstanced(gl.TRIANGLES, one.count, gl.UNSIGNED_INT, 0, one.copies);
    }
  };

  return {
    ready() {
      // A chip that has lost everything has nothing ready, although it says so.
      if (gl.isContextLost()) return false;
      while (asked[0]?.ready()) {
        // One that is refused stays in the list: there will be no picture.
        asked[0].check();
        asked.shift();
      }
      return asked.length === 0;
    },

    has: (name) => stock.has(name),

    async shape(name, { vertices, triangles }, look) {
      const program = look ? makeProgram(gl, MEN_POINTS, menColours(look.code), MAN) : plain;
      if (look) {
        while (!program.ready()) await new Promise((done) => setTimeout(done, ASK_MS));
        program.check();
      }
      const data = new Float32Array(vertices.length * NUMBERS.point);
      vertices.forEach(({ at, up, light, stuff = 0 }, i) => data.set([...at, ...up, light + 2 * stuff], i * NUMBERS.point));
      const array = load(data, [3, 3, 1], triangles);
      for (const place of [3, 4]) {
        gl.enableVertexAttribArray(place);
        gl.vertexAttribDivisor(place, 1);
      }
      Object.values(look?.pictures ?? {}).forEach((picture, i) => {
        gl.activeTexture(gl.TEXTURE3 + i);
        greyPicture(gl, picture);
      });
      stock.set(name, { array, count: triangles.length, program, look, first: 0, copies: 0 });
      moved = true;
    },

    side(front) {
      black = front;
    },

    stand(figures) {
      const sorted = [...stock].flatMap(([name, one]) => {
        const own = figures.filter(({ shape }) => shape === name);
        return own.map((figure) => ({ figure, one }));
      });
      const data = new Float32Array(sorted.length * NUMBERS.copy);
      for (const one of stock.values()) one.copies = 0;
      sorted.forEach(({ figure: { x, y, z, size, turn, white, snow, glow }, one }, i) => {
        if (one.copies++ === 0) one.first = i;
        data.set([x, y, z, size, turn, white ? 1 : 0, snow, glow], i * NUMBERS.copy);
      });
      gl.bindBuffer(gl.ARRAY_BUFFER, copies);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
      moved = true;
    },

    mark(next) {
      marks = next;
    },

    winter() {
      if (cloth) return;
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texStorage2D(gl.TEXTURE_2D, 1, gl.R16F, 8 * HEIGHTS, 8 * HEIGHTS);
      smoothPicture(gl);
      const points = Array.from({ length: (CLOTH + 1) ** 2 }, (_, i) => [i % (CLOTH + 1), Math.floor(i / (CLOTH + 1))]).flat();
      const cells = Array.from({ length: CLOTH ** 2 }, (_, i) => {
        const at = Math.floor(i / CLOTH) * (CLOTH + 1) + (i % CLOTH);
        return [at, at + CLOTH + 1, at + 1, at + 1, at + CLOTH + 1, at + CLOTH + 2];
      }).flat();
      const array = load(new Float32Array(points.map((value) => (value / CLOTH) * 8 - 4)), [2], cells);
      cloth = { program: makeProgram(gl, SNOW_POINTS, SNOW_COLOURS, ['corner']), array, count: cells.length };
      asked.push(cloth.program);
    },

    fall(column, row, heights) {
      gl.activeTexture(gl.TEXTURE2);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, column * HEIGHTS, row * HEIGHTS, HEIGHTS, HEIGHTS, gl.RED, gl.FLOAT, heights);
    },

    snowy(on) {
      snowy = on;
    },

    draw(view) {
      if (gl.isContextLost()) return;
      gl.bindVertexArray(null);
      if (moved) {
        moved = false;
        gl.activeTexture(gl.TEXTURE0);
        gl.bindFramebuffer(gl.FRAMEBUFFER, depthFrame);
        gl.viewport(0, 0, DEPTH_SIZE, DEPTH_SIZE);
        gl.clear(gl.DEPTH_BUFFER_BIT);
        shadow.use();
        gl.uniformMatrix4fv(shadow.place('camera'), false, lamp);
        gl.enable(gl.POLYGON_OFFSET_FILL);
        gl.polygonOffset(1.5, 3);
        drawMen(() => undefined);
        gl.disable(gl.POLYGON_OFFSET_FILL);
      }

      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      // From near to far, so that little is painted twice.
      drawMen(({ program, look }) => {
        begin(program, view);
        if (!told.has(program)) tell(program, look);
      });
      begin(board, view);
      gl.uniform1i(board.place('letters'), 1);
      gl.uniform1f(board.place('black'), black ? 1 : 0);
      gl.bindVertexArray(groundArray);
      gl.drawElements(gl.TRIANGLES, ground.triangles.length, gl.UNSIGNED_INT, 0);
      if (snowy && cloth) {
        begin(cloth.program, view);
        gl.uniform1i(cloth.program.place('heights'), 2);
        gl.bindVertexArray(cloth.array);
        gl.drawElements(gl.TRIANGLES, cloth.count, gl.UNSIGNED_INT, 0);
      }
      gl.enable(gl.BLEND);
      gl.disable(gl.CULL_FACE);
      begin(table, view);
      gl.uniform1f(table.place('below'), -THICK);
      gl.uniform1f(table.place('edge'), EDGE);
      gl.bindVertexArray(tableArray);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.enable(gl.CULL_FACE);
      gl.disable(gl.BLEND);
    },

    free() {
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}
