// Runs in the browser that scripts/build-sprites.ts opens: draws the pictures of the style
// "Реалистичный" with the renderer of the 3D pieces. The app itself never loads this file.

import { bishop, PIECES, shapeOf, type Piece } from '../../src/ui/piece3d/pieces.ts';
import { createRenderer, type Colour } from '../../src/ui/piece3d/renderer.ts';
import { NOISE } from '../../src/ui/piece3d/shaders.ts';
import { unit, type Shape } from '../../src/ui/piece3d/shape.ts';

/** Pixels of a square: enough for a phone, a tablet, and a piece that is larger under the finger. */
const SQUARE = 192;
/** Drawn large, then made small: that smooths the edges. */
const LARGE = 1536;
/** Seen from a little above, all from the same side; the knight shows its profile. */
const PITCH = 0.3;
const TURNED: Partial<Record<Piece, number>> = { n: -0.8, b: -0.4 };
/** Heights in squares. The real ones differ more: a pawn would be a speck beside its king. */
const HEIGHT: Record<Piece, number> = { p: 0.75, n: 0.87, b: 0.93, r: 0.84, q: 0.94, k: 0.97 };
/**
 * A square on a phone is 8 mm wide. Real pieces are too slim for that: the heads, which tell them
 * apart, would be specks. So many times wider is a piece at these heights, and above the last
 * number so many times taller.
 */
const STOUT: Record<Piece, { wide: [height: number, times: number][]; tall?: [above: number, times: number] }> = {
  p: { wide: [[0, 1.1], [1, 1.16]] },
  n: { wide: [[0, 1.02]] },
  b: { wide: [[0, 1.18], [0.7, 1.2], [0.95, 1.5], [1.38, 1.5], [1.47, 1.25]], tall: [0.8, 1.12] },
  r: { wide: [[0, 1.1]] },
  q: { wide: [[0, 1.18], [0.9, 1.2], [1.35, 1.32]] },
  k: { wide: [[0, 1.16], [0.9, 1.2], [1.3, 1.36], [1.46, 1.36], [1.6, 1.5]], tall: [1.46, 1.35] },
};
/** All stand on this line. */
const FLOOR = 0.965;

/** Paler than in the viewer: White has to stand out from the light squares, Black from the dark ones. */
const WOOD: Record<Colour, string> = {
  white: 'mix(vec3(.73, .6, .42), vec3(.49, .345, .195), s.grain) * .56',
  black: 'mix(vec3(.03, .0145, .009), vec3(.01, .006, .0045), s.grain)',
};

/** The slit of the bishop is wider and longer than in the viewer, and black inside: White's would not be seen otherwise. */
const SLIT = { width: 0.09, lean: 0.42, past: 0.1, light: [0, 0] as [number, number] };

/** The same piece in the proportions of a small picture. */
function stout({ vertices, triangles }: Shape, { wide, tall: [above, taller] = [0, 1] }: (typeof STOUT)[Piece]): Shape {
  /** How many times wider at this height, and how fast that changes. */
  const widthAt = (y: number): [number, number] => {
    const next = wide.findIndex(([height]) => height > y);
    if (next <= 0) return [(next === 0 ? wide[0] : wide[wide.length - 1])?.[1] ?? 1, 0];
    const [[low, from], [high, to]] = [wide[next - 1], wide[next]] as [[number, number], [number, number]];
    const t = (y - low) / (high - low);
    return [from + (to - from) * t * t * (3 - 2 * t), ((to - from) * 6 * t * (1 - t)) / (high - low)];
  };
  return {
    vertices: vertices.map((vertex) => {
      const { at: [x, y, z], up: [a, b, c] } = vertex;
      const [times, change] = widthAt(y);
      const stretch = y > above ? taller : 1;
      return {
        ...vertex,
        at: [x * times, y > above ? above + (y - above) * taller : y, z * times],
        // The direction of a surface turns the other way than the surface is stretched.
        up: unit([a / times, (b - (change * (x * a + z * c)) / times) / stretch, c / times]),
      };
    }),
    triangles,
  };
}

const canvasOf = (size: number): HTMLCanvasElement => Object.assign(document.createElement('canvas'), { width: size, height: size });

function painter(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const paint = canvas.getContext('2d', { willReadFrequently: true });
  if (!paint) throw new Error('No 2D canvas');
  paint.imageSmoothingQuality = 'high';
  return paint;
}

async function webp(canvas: HTMLCanvasElement, quality: number): Promise<string> {
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/webp', quality));
  if (blob?.type !== 'image/webp') throw new Error('This browser writes no WebP');
  const bytes = new Uint8Array(await blob.arrayBuffer());
  return btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(''));
}

/** Only the piece, without the shadow on the table: soft edges make the file half as large again. */
function onlyPiece(from: HTMLCanvasElement): { picture: HTMLCanvasElement; top: number; floor: number; middle: number } {
  const picture = canvasOf(LARGE);
  const paint = painter(picture);
  paint.drawImage(from, 0, 0);
  const image = paint.getImageData(0, 0, LARGE, LARGE);
  let [top, floor] = [LARGE, 0];
  for (let i = 0; i < LARGE * LARGE; i++) {
    if ((image.data[i * 4 + 3] ?? 0) < 250) image.data[i * 4 + 3] = 0;
    else {
      top = Math.min(top, Math.floor(i / LARGE));
      floor = Math.max(floor, Math.floor(i / LARGE));
    }
  }
  paint.putImageData(image, 0, 0);
  // The foot is turned on the lathe round the middle of the picture.
  return { picture, top, floor, middle: LARGE / 2 };
}

/** Twelve pictures by name ("wP"), as WebP in base64. */
export async function bakePieces(quality: number): Promise<Record<string, string>> {
  const canvas = canvasOf(LARGE);
  const renderer = createRenderer(canvas);
  if (!renderer) throw new Error('No WebGL 2');
  const made: Record<string, string> = {};
  for (const piece of PIECES) {
    const shape = stout(piece === 'b' ? bishop(SLIT) : await shapeOf(piece), STOUT[piece]);
    for (const colour of ['white', 'black'] as const) {
      const code = `void adorn(inout Surface s) { s.base = ${WOOD[colour]}; }`;
      renderer.show(shape, { name: colour, code, values: {}, pictures: {} });
      renderer.draw({ yaw: TURNED[piece] ?? 0, pitch: PITCH }, colour);
      const { picture, top, floor, middle } = onlyPiece(canvas);
      const scale = (HEIGHT[piece] * SQUARE) / (floor - top);
      const small = canvasOf(SQUARE);
      const [x, y] = [SQUARE / 2 - middle * scale, SQUARE * FLOOR - floor * scale];
      painter(small).drawImage(picture, x, y, LARGE * scale, LARGE * scale);
      made[colour.charAt(0) + piece.toUpperCase()] = await webp(small, quality);
    }
  }
  return made;
}

/** So many squares in a row: the board shows the picture twice in each direction. */
const ROW = 4;
const VENEER = `#version 300 es
precision highp float;
in vec2 q;
out vec4 colour;
${NOISE}
void main() {
  vec2 cell = floor(q), f = q - cell, u = f - .5;
  float dark = mod(cell.x + cell.y, 2.);
  // Every square is a piece of its own: turned a little, from another place in the log.
  vec3 r = vec3(hash(vec3(cell, 1.)), hash(vec3(cell, 2.)), hash(vec3(cell, 3.)));
  float turn = (r.y - .5) * .16;
  u = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * u;
  // Cut lengthwise: the year rings are long stripes, or an arch where the cut comes near the middle of the log.
  float bow = noise(vec3(u * vec2(1.6, .7) + r.xy * 40., r.z * 9.));
  vec2 log = vec2((u.x + (r.x - .5) * 1.7) * mix(.58, 1.16, r.z), .12 + .3 * r.z + u.y * (r.y - .5) * .42);
  float year = fract(length(log) * mix(8., 13., r.x) + bow * 1.5);
  float ring = smoothstep(.15, .8, year) * (1. - smoothstep(.86, 1., year));
  float fibre = noise(vec3(u.x * 70., u.y * 3.5, r.x * 90.)) - .5;
  float thread = noise(vec3(u.x * 150., u.y * 9., r.z * 50.)) - .5;
  float cloud = noise(vec3(u * vec2(2.6, 1.1) + r.zy * 30., 1.)) - .5;
  float pore = smoothstep(.66, .86, noise(vec3(u.x * 120., u.y * 11., r.y * 70. + 5.)));
  float grain = .42 + (ring - .4) * mix(.24, .34, dark) + fibre * mix(.36, .62, dark) + thread * .25 + cloud * .7 + (r.x - .5) * .3;
  grain = clamp(grain, 0., 1.);
  vec3 maple = mix(vec3(.915, .805, .635), vec3(.805, .65, .455), grain) * (1. - .035 * pore);
  vec3 walnut = mix(vec3(.6, .385, .24), vec3(.395, .23, .13), grain) * (1. - .17 * pore);
  // A thin joint between the squares.
  vec2 edge = min(f, 1. - f) * 144.;
  colour = vec4(mix(maple, walnut, dark) * (1. - .16 * smoothstep(1.6, 0., min(edge.x, edge.y))), 1);
}`;

/** The squares of the wooden board, as WebP in base64. The top left one is light. */
export async function bakeBoard(quality: number): Promise<string> {
  const canvas = canvasOf(ROW * 144);
  const gl = canvas.getContext('webgl2', { preserveDrawingBuffer: true });
  if (!gl) throw new Error('No WebGL 2');
  const program = gl.createProgram();
  const points = `#version 300 es
    in vec2 at;
    out vec2 q;
    void main() { q = vec2(.5 + .5 * at.x, .5 - .5 * at.y) * ${ROW}.; gl_Position = vec4(at, 0, 1); }`;
  for (const [type, source] of [[gl.VERTEX_SHADER, points], [gl.FRAGMENT_SHADER, VENEER]] as const) {
    const shader = gl.createShader(type);
    if (!shader) throw new Error('No shader');
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader) ?? 'Shader');
    gl.attachShader(program, shader);
  }
  gl.bindAttribLocation(program, 0, 'at');
  gl.linkProgram(program);
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  return webp(canvas, quality);
}
