// Draws one picture of the intro with WebGL 2. It knows nothing of time or story: it is told what stands
// where, what light there is and how the finished picture is treated. No picture depends on the one before.

import { makeDepth, makeProgram, smoothPicture, type Program } from '../ui/piece3d/gl.ts';
import { lookAlong } from '../ui/piece3d/renderer.ts';
import type { Shape, Vec } from '../ui/piece3d/shape.ts';
import type { Spin } from '../chess2/flip/space.ts';
import * as code from './shaders.ts';

/** What a part of a shape is made of. `second`: it gets the second colour of the copy. */
export interface Stuff {
  tint: Vec;
  gloss?: number;
  /** Shines by itself. */
  glow?: number;
  second?: boolean;
  /** Light goes into it a little, as into ivory. */
  skin?: number;
  /** How uneven it is, and whether it has the fibres of wood. */
  rough?: number;
  wood?: boolean;
}

/** One copy of a shape. */
export interface Body {
  mesh: string;
  at: Vec;
  spin?: Readonly<Spin>;
  size?: number;
  /** Longer by this factor, thinner in return. */
  stretch?: number;
  bend?: number;
  way?: number;
  glow?: number;
  tone?: Readonly<Vec>;
  side?: Readonly<Vec>;
  /** False: it throws no shadow. */
  cast?: boolean;
  /** False: the floor does not show it. */
  mirrored?: boolean;
}

export interface Light {
  /** The way to the lamp, its colour, how soft its shadows are (in shares of the picture of the shadows). */
  key: Vec;
  keyTone: Vec;
  soft?: number;
  sky: Vec;
  ground: Vec;
  rim: Vec;
  rimTone: Vec;
  /** A lamp beside the eye without shadows, and the distance at which it has lost half of its light. */
  fill?: { tone: Vec; far: number };
  /** The colour of the air, how thick it is, where it begins, how much thicker it is near the floor. */
  haze?: { tone: Vec; thick: number; from?: number; low?: number };
  /** Windows in the wall x = `wall`: the first corner, the size of one, the distance between them, panes one above the other; how much light there is beside them. */
  panes?: { wall: number; z: number; y: number; wide: number; high: number; step: number; rows: number; veil: number };
}

export interface Back {
  high: Vec;
  middle: Vec;
  low: Vec;
  horizon?: number;
  soft?: number;
  sun?: { way: Vec; size: number; tone: Vec; halo: number };
}

/** Light or dust in the air. */
export interface Glow {
  kind: 'soft' | 'ring' | 'beam' | 'spark' | 'star' | 'smoke';
  at: Vec;
  size: number;
  tone: Vec;
  /** Only for smoke: how thick it is. */
  thick?: number;
  /** Beams and sparks lie along this way, and are so long. */
  way?: Vec;
}

export interface View {
  matrix: number[];
  eye: Vec;
  ahead: Vec;
  /** From the middle of the picture to its right and upper edge, one step ahead. */
  right: Vec;
  up: Vec;
}

export interface Shot {
  view: View;
  light: Light;
  back?: Back;
  bodies: Body[];
  /** Drawn last, as a mirror for all the others. `swell`: it is water, and this is the time of its waves. */
  floor?: { bodies: Body[]; mirror: number; swell?: number };
  glows?: Glow[];
  /** The part of the world that throws shadows: its middle and half its size. */
  cast: { at: Vec; reach: number };
}

export interface Finish {
  bloom?: number;
  /** Dark corners. */
  corners?: number;
  grain?: number;
  /** 1 as it is, 0 black and white. */
  colour?: number;
  /** The picture is pulled towards a place, as when the eye flies fast; how much the colours come apart in it, from 0 to 1. */
  pull?: { x: number; y: number; much: number };
  apart?: number;
  flash?: { tone: Vec; much: number };
  dark?: number;
  /** The window in the shape of the king: his foot in shares of the picture, his height. */
  window?: { x: number; y: number; high: number; edge: number; echo: number; rays: number; echoes: number };
}

export interface Frame {
  shot: Shot;
  /** Another scene, seen through a hole in this one. The bodies in `front` are nearer than the hole. */
  through?: { shot: Shot; hole: Body[]; front: Body[] };
  /** Blurred bodies right before the lens, in the light of `light`; how blurred: 1 is soft, 3 is only colours. */
  lens?: { view: View; light: Light; bodies: Body[]; blur: number };
  finish: Finish;
  /** Changes the grain from picture to picture. */
  seed: number;
}

export interface Stage {
  /** Whether the chip has finished its programs; throws when it refuses one. */
  ready(): boolean;
  shape(name: string, shape: Shape, stuff: Stuff[]): void;
  /** The outline for the window: distances to the edge in heights of the king, in rows from below. */
  outline(wide: number, high: number, distances: Float32Array, size: [number, number]): void;
  /** `share`: how fine the scene is, 1 is as fine as the canvas. */
  draw(frame: Frame, share?: number): void;
  /** Waits until the chip has done everything; for measuring. */
  finish(): void;
  free(): void;
  /** Triangles of the last picture. */
  readonly triangles: number;
}

const ATTRIBUTES = ['at', 'up', 'tint', 'kind', 'feel', 'spot', 'spin', 'form', 'tone', 'side'];
const OWN = 5;
const COPY = 20;
const GLOW = 12;
const STRIDE = 28;
const DEPTH = 2048;
const SAMPLES = 4;
const PLACE = { depth: 0, depth2: 1, grain: 2, scene: 3, bloom: 4, lens: 5, sign: 6, work: 7 };
const KINDS: Record<Glow['kind'], number> = { soft: 0, ring: 1, beam: 2, spark: 3, star: 4, smoke: 5 };
const STILL: Readonly<Spin> = [0, 0, 0, 1];
const WHITE: Readonly<Vec> = [1, 1, 1];
/** The glow is made of pictures 2, 4, 8, 16 and 32 times smaller; the lens begins at a quarter. */
const STEPS = 5;

/** An uneven picture that goes on at its edges: fine grain, fibres, clouds. */
function grainPicture(size: number): Uint8Array {
  const data = new Uint8Array(size * size * 4);
  const lot = (x: number, y: number, seed: number): number => {
    let t = Math.imul(x * 374761393 + y * 668265263 + seed * 2147483647, 1274126177);
    t = Math.imul(t ^ (t >>> 13), 1103515245);
    return ((t ^ (t >>> 16)) >>> 0) / 4294967295;
  };
  const smooth = (x: number, y: number, fx: number, fy: number, seed: number): number => {
    const [u, v] = [(x / size) * fx, (y / size) * fy];
    const [i, j] = [Math.floor(u), Math.floor(v)];
    const [a, b] = [u - i, v - j].map((t) => t * t * (3 - 2 * t)) as [number, number];
    const at = (p: number, q: number): number => lot((i + p) % fx, (j + q) % fy, seed);
    return (at(0, 0) * (1 - a) + at(1, 0) * a) * (1 - b) + (at(0, 1) * (1 - a) + at(1, 1) * a) * b;
  };
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const k = (y * size + x) * 4;
      data[k] = 255 * (0.5 * smooth(x, y, 64, 64, 1) + 0.3 * smooth(x, y, 32, 32, 2) + 0.2 * lot(x, y, 3));
      data[k + 1] = 255 * (0.6 * smooth(x, y, 6, 64, 4) + 0.4 * smooth(x, y, 12, 128, 5));
      data[k + 2] = 255 * (0.5 * smooth(x, y, 4, 4, 6) + 0.3 * smooth(x, y, 9, 9, 7) + 0.2 * smooth(x, y, 20, 20, 8));
      data[k + 3] = 255;
    }
  }
  return data;
}

/** The lamp looks at a part of the world from far away. */
function lampOver(key: Vec, { at, reach }: Shot['cast']): number[] {
  const columns = lookAlong(key);
  const matrix = new Array<number>(16).fill(0);
  [0, 1, 2].forEach((row) => {
    const axis = columns.map((column) => column[row] ?? 0);
    const scale = row === 2 ? -1 / (reach * 2.2) : 1 / reach;
    axis.forEach((value, k) => (matrix[k * 4 + row] = value * scale));
    matrix[12 + row] = -(axis[0] ?? 0) * scale * at[0] - (axis[1] ?? 0) * scale * at[1] - (axis[2] ?? 0) * scale * at[2];
  });
  matrix[15] = 1;
  return matrix;
}

export function createStage(canvas: HTMLCanvasElement): Stage | undefined {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false, powerPreference: 'high-performance' });
  if (!gl) return undefined;
  const programs = {
    body: makeProgram(gl, code.BODY_POINTS, code.BODY_COLOURS, ATTRIBUTES),
    shade: makeProgram(gl, code.BODY_POINTS, code.NOTHING, ATTRIBUTES),
    back: makeProgram(gl, code.FULL_POINTS, code.BACK_COLOURS, ['corner']),
    glow: makeProgram(gl, code.GLOW_POINTS, code.GLOW_COLOURS, ['corner', 'spot', 'tone', 'way']),
    smaller: makeProgram(gl, code.FULL_POINTS, code.SMALLER_COLOURS, ['corner']),
    larger: makeProgram(gl, code.FULL_POINTS, code.LARGER_COLOURS, ['corner']),
    final: makeProgram(gl, code.FULL_POINTS, code.FINAL_COLOURS, ['corner']),
  };
  const asked: Program[] = Object.values(programs);

  /* Pictures */

  const on = (place: number): void => gl.activeTexture(gl.TEXTURE0 + place);
  const size = Math.min(DEPTH, gl.getParameter(gl.MAX_TEXTURE_SIZE) as number);
  on(PLACE.depth);
  const lamps = [makeDepth(gl, size)];
  on(PLACE.depth2);
  lamps.push(makeDepth(gl, size));
  on(PLACE.grain);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 256, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, grainPicture(256));
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  on(PLACE.sign);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, 1, 1, 0, gl.RED, gl.FLOAT, new Float32Array([-1]));
  smoothPicture(gl);
  let signSize: [number, number] = [1, 0.1];

  /** A picture that can be drawn into. */
  interface Target {
    frame: WebGLFramebuffer;
    texture: WebGLTexture;
    wide: number;
    high: number;
  }
  const target = (wide: number, high: number, depth = false): Target => {
    on(PLACE.work);
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, wide, high);
    smoothPicture(gl);
    const frame = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    if (depth) {
      const buffer = gl.createRenderbuffer();
      gl.bindRenderbuffer(gl.RENDERBUFFER, buffer);
      gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, wide, high);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, buffer);
    }
    return { frame, texture, wide, high };
  };
  let made: { wide: number; high: number; fine: WebGLFramebuffer; scene: Target; steps: Target[]; near: Target[]; buffers: WebGLRenderbuffer[] } | undefined;
  const drop = (): void => {
    if (!made) return;
    for (const { frame, texture } of [made.scene, ...made.steps, ...made.near]) {
      gl.deleteFramebuffer(frame);
      gl.deleteTexture(texture);
    }
    gl.deleteFramebuffer(made.fine);
    for (const buffer of made.buffers) gl.deleteRenderbuffer(buffer);
    made = undefined;
  };
  /** The pictures for a canvas of this size. */
  const targets = (wide: number, high: number): NonNullable<typeof made> => {
    if (made?.wide === wide && made.high === high) return made;
    drop();
    const fine = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fine);
    const buffers = ([[gl.RGBA8, gl.COLOR_ATTACHMENT0], [gl.DEPTH24_STENCIL8, gl.DEPTH_STENCIL_ATTACHMENT]] as const).map(([format, point]) => {
      const buffer = gl.createRenderbuffer();
      gl.bindRenderbuffer(gl.RENDERBUFFER, buffer);
      gl.renderbufferStorageMultisample(gl.RENDERBUFFER, Math.min(SAMPLES, gl.getParameter(gl.MAX_SAMPLES) as number), format, wide, high);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, point, gl.RENDERBUFFER, buffer);
      return buffer;
    });
    const part = (k: number): [number, number] => [Math.max(2, Math.ceil(wide / 2 ** k)), Math.max(2, Math.ceil(high / 2 ** k))];
    made = {
      wide,
      high,
      fine,
      scene: target(wide, high),
      steps: Array.from({ length: STEPS }, (_, k) => target(...part(k + 1))),
      near: [target(...part(2), true), target(...part(3)), target(...part(4)), target(...part(5))],
      buffers,
    };
    return made;
  };

  /* Shapes */

  interface Mesh {
    array: WebGLVertexArrayObject;
    buffers: WebGLBuffer[];
    count: number;
  }
  const meshes = new Map<string, Mesh>();
  const copies = gl.createBuffer();
  const sparks = gl.createBuffer();
  const plate = gl.createVertexArray();
  gl.bindVertexArray(plate);
  const corners = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, corners);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const glowArray = gl.createVertexArray();
  gl.bindVertexArray(glowArray);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  for (let i = 1; i <= 3; i++) {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribDivisor(i, 1);
  }
  gl.enable(gl.CULL_FACE);
  let triangles = 0;

  /** The copies of a list, sorted by their shapes: where each begins in the numbers of this picture. */
  interface Crowd {
    mesh: Mesh;
    first: number;
    many: number;
    cast: number;
    mirrored: number;
  }
  let numbers = new Float32Array(COPY * 512);
  let used = 0;
  const crowd = (bodies: readonly Body[]): Crowd[] => {
    const sorted = new Map<string, Body[]>();
    for (const body of bodies) {
      const list = sorted.get(body.mesh);
      if (list) list.push(body);
      else sorted.set(body.mesh, [body]);
    }
    const out: Crowd[] = [];
    for (const [name, list] of sorted) {
      const mesh = meshes.get(name);
      if (!mesh) throw new Error(`No shape ${name}`);
      // Those that throw a shadow come first.
      const casts = (body: Body): boolean => body.cast ?? true;
      list.sort((a, b) => Number(casts(b)) - Number(casts(a)));
      if ((used + list.length) * COPY > numbers.length) {
        const more = new Float32Array(Math.max(numbers.length * 2, (used + list.length) * COPY));
        more.set(numbers);
        numbers = more;
      }
      // The floor shows a whole crowd or none of it.
      out.push({ mesh, first: used, many: list.length, cast: list.filter(casts).length, mirrored: list.some((body) => body.mirrored ?? true) ? list.length : 0 });
      for (const { at, size: big = 1, spin = STILL, stretch = 1, bend = 0, way = 0, glow = 0, tone = WHITE, side = WHITE } of list) {
        const k = used++ * COPY;
        numbers.set(at, k);
        numbers[k + 3] = big;
        numbers.set(spin, k + 4);
        numbers[k + 8] = stretch;
        numbers[k + 9] = bend;
        numbers[k + 10] = way;
        numbers[k + 11] = glow;
        numbers.set(tone, k + 12);
        numbers[k + 15] = 1;
        numbers.set(side, k + 16);
        numbers[k + 19] = 1;
      }
    }
    return out;
  };
  const drawCrowd = (list: readonly Crowd[], which: 'many' | 'cast' | 'mirrored' = 'many'): void => {
    gl.bindBuffer(gl.ARRAY_BUFFER, copies);
    for (const one of list) {
      const { mesh, first } = one;
      const count = one[which];
      if (count === 0) continue;
      gl.bindVertexArray(mesh.array);
      for (let i = 0; i < COPY / 4; i++) gl.vertexAttribPointer(OWN + i, 4, gl.FLOAT, false, COPY * 4, (first * COPY + i * 4) * 4);
      gl.drawElementsInstanced(gl.TRIANGLES, mesh.count, gl.UNSIGNED_INT, 0, count);
      triangles += (mesh.count / 3) * count;
    }
  };

  const full = ({ frame, wide, high }: Pick<Target, 'frame' | 'wide' | 'high'>): void => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    gl.viewport(0, 0, wide, high);
  };
  const plateNow = (): void => {
    gl.bindVertexArray(plate);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };

  const lampMatrix = (shot: Pick<Shot, 'light' | 'cast'>): number[] => lampOver(shot.light.key, shot.cast);
  const lightUp = ({ use, place }: Program, view: View, light: Light, lamp: number[], depth: number, reach: number): void => {
    use();
    gl.uniformMatrix4fv(place('camera'), false, view.matrix);
    gl.uniformMatrix4fv(place('lamp'), false, lamp);
    gl.uniform3fv(place('eye'), view.eye);
    gl.uniform3fv(place('keyWay'), light.key);
    gl.uniform3fv(place('keyTone'), light.keyTone);
    gl.uniform1f(place('soft'), (light.soft ?? 0.03) / reach);
    gl.uniform3fv(place('skyTone'), light.sky);
    gl.uniform3fv(place('groundTone'), light.ground);
    gl.uniform3fv(place('rimWay'), light.rim);
    gl.uniform3fv(place('rimTone'), light.rimTone);
    gl.uniform4f(place('fill'), ...(light.fill?.tone ?? [0, 0, 0]), light.fill?.far ?? 1);
    const { tone = [0, 0, 0], thick = 0, from = 0, low = 0 } = light.haze ?? {};
    gl.uniform4f(place('haze'), tone[0], tone[1], tone[2], thick);
    const { wall = 0, z = 0, y = 0, wide = 0, high = 0, step = 1, rows = 1, veil = 0 } = light.panes ?? {};
    gl.uniform4f(place('hazeMore'), from, low, veil, 0);
    gl.uniform4f(place('panes'), wall, z, y, wide);
    gl.uniform4f(place('panesMore'), step, high, wide, rows);
    gl.uniform1i(place('depth'), depth);
    gl.uniform1i(place('grain'), PLACE.grain);
    gl.uniform1f(place('over'), 1);
    gl.uniform1f(place('mirror'), 0);
    gl.uniform2f(place('swell'), 0, 0);
  };

  /** Draws a scene into what is bound. `parts` were sorted before. */
  const drawShot = (shot: Shot, parts: { bodies: Crowd[]; floor: Crowd[]; glows: [first: number, many: number] }, lamp: number[], depth: number): void => {
    const { view, light, back, floor } = shot;
    const { body, glow } = programs;
    /** What is behind everything; `over` is -1 for the way the floor shows it. */
    const drawBack = ({ high, middle, low, horizon = 0, soft = 0.3, sun }: Back, over: number): void => {
      const { use, place } = programs.back;
      use();
      gl.uniform3fv(place('ahead'), view.ahead);
      gl.uniform3fv(place('rightward'), view.right);
      gl.uniform3fv(place('upward'), view.up);
      gl.uniform3fv(place('high'), high);
      gl.uniform3fv(place('middle'), middle);
      gl.uniform3fv(place('low'), low);
      gl.uniform2f(place('rim'), horizon, soft);
      gl.uniform1f(place('over'), over);
      gl.uniform4f(place('sun'), ...(sun?.way ?? ([0, 0, -1] as Vec)), sun?.size ?? 0);
      gl.uniform4f(place('sunTone'), ...(sun?.tone ?? ([0, 0, 0] as Vec)), sun?.halo ?? 0);
      gl.depthFunc(gl.LEQUAL);
      plateNow();
      gl.depthFunc(gl.LESS);
    };
    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(true);
    lightUp(body, view, light, lamp, depth, shot.cast.reach);
    drawCrowd(parts.bodies);
    if (floor && parts.floor.length > 0) {
      if (floor.mirror > 0) {
        if (back) {
          drawBack(back, -1);
          body.use();
        }
        gl.uniform1f(body.place('over'), -1);
        // The mirror image must lie under the lowest wave, or it would come out of the water.
        if (floor.swell !== undefined) gl.uniform2f(body.place('swell'), 0, -0.21);
        gl.frontFace(gl.CW);
        drawCrowd(parts.bodies, 'mirrored');
        gl.frontFace(gl.CCW);
        gl.uniform2f(body.place('swell'), 0, 0);
        gl.uniform1f(body.place('over'), 1);
        gl.uniform1f(body.place('mirror'), floor.mirror);
        gl.enable(gl.BLEND);
        gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE_MINUS_SRC_ALPHA);
      }
      if (floor.swell !== undefined) gl.uniform2f(body.place('swell'), floor.swell, 1);
      drawCrowd(parts.floor);
      gl.disable(gl.BLEND);
    }
    if (back) drawBack(back, 1);
    const [first, many] = parts.glows;
    if (many > 0) {
      glow.use();
      gl.uniformMatrix4fv(glow.place('camera'), false, view.matrix);
      gl.uniform3fv(glow.place('eye'), view.eye);
      const unit = (v: Vec): Vec => {
        const long = Math.hypot(...v) || 1;
        return [v[0] / long, v[1] / long, v[2] / long];
      };
      gl.uniform3fv(glow.place('across'), unit(view.right));
      gl.uniform3fv(glow.place('upwards'), unit(view.up));
      gl.uniform1i(glow.place('grain'), PLACE.grain);
      // The last channel is the mark of what glows: smoke hides it, light in the air leaves it alone.
      gl.enable(gl.BLEND);
      gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);
      gl.disable(gl.CULL_FACE);
      gl.bindVertexArray(glowArray);
      gl.bindBuffer(gl.ARRAY_BUFFER, sparks);
      for (let i = 0; i < 3; i++) gl.vertexAttribPointer(1 + i, 4, gl.FLOAT, false, GLOW * 4, (first * GLOW + i * 4) * 4);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, many);
      gl.enable(gl.CULL_FACE);
      gl.depthMask(true);
      gl.disable(gl.BLEND);
    }
  };

  /** Smaller and smaller, then back: the picture in `chain[0]` comes out blurred, mixed with `keep` of its own steps. */
  const blurDown = (from: Target, share: [number, number], chain: Target[], first: boolean): void => {
    const { use, place } = programs.smaller;
    use();
    gl.uniform1i(place('from'), PLACE.work);
    on(PLACE.work);
    let source = from;
    chain.forEach((to, k) => {
      gl.bindTexture(gl.TEXTURE_2D, source.texture);
      gl.uniform2f(place('share'), ...share);
      gl.uniform2f(place('dot_'), 1 / source.wide, 1 / source.high);
      gl.uniform1f(place('first'), first && k === 0 ? 1 : 0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, to.frame);
      gl.viewport(0, 0, Math.ceil(to.wide * share[0]), Math.ceil(to.high * share[1]));
      plateNow();
      source = to;
    });
  };
  const blurUp = (share: [number, number], chain: Target[], keep: number): void => {
    const { use, place } = programs.larger;
    use();
    gl.uniform1i(place('from'), PLACE.work);
    gl.uniform1i(place('own'), PLACE.work);
    on(PLACE.work);
    gl.uniform2f(place('share'), ...share);
    gl.uniform2f(place('ownShare'), ...share);
    gl.uniform1f(place('keep'), 0);
    if (keep > 0) {
      // What was there before stays, the wider glow is added to it.
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
    }
    for (let k = chain.length - 1; k > 0; k--) {
      const [from, to] = [chain[k] as Target, chain[k - 1] as Target];
      gl.bindTexture(gl.TEXTURE_2D, from.texture);
      gl.uniform2f(place('dot_'), 1 / from.wide, 1 / from.high);
      gl.bindFramebuffer(gl.FRAMEBUFFER, to.frame);
      gl.viewport(0, 0, Math.ceil(to.wide * share[0]), Math.ceil(to.high * share[1]));
      plateNow();
    }
    gl.disable(gl.BLEND);
  };

  return {
    ready() {
      if (gl.isContextLost()) return false;
      while (asked[0]?.ready()) {
        asked[0].check();
        asked.shift();
      }
      return asked.length === 0;
    },

    shape(name, { vertices, triangles: list }, stuff) {
      const data = new ArrayBuffer(vertices.length * STRIDE);
      const [floats, signed, bytes] = [new Float32Array(data), new Int8Array(data), new Uint8Array(data)];
      vertices.forEach(({ at, up, light, stuff: number = 0 }, i) => {
        floats.set(at, i * 7);
        const { tint, gloss = 0, glow = 0, second = false, skin = 0, rough = 0, wood = false } = stuff[number] ?? { tint: [1, 1, 1] as Vec };
        const k = i * STRIDE;
        up.forEach((value, j) => (signed[k + 12 + j] = Math.round(value * 127)));
        tint.forEach((value, j) => (bytes[k + 16 + j] = Math.round(Math.sqrt(Math.min(1, value)) * 255)));
        bytes[k + 19] = Math.round(Math.min(1, Math.max(0, light)) * 255);
        [gloss, glow, second ? 1 : 0, skin, rough, wood ? 1 : 0].forEach((value, j) => (bytes[k + 20 + j] = Math.round(Math.min(1, value) * 255)));
      });
      // A shape that changes takes the place of the one before.
      const old = meshes.get(name);
      if (old) {
        gl.deleteVertexArray(old.array);
        for (const buffer of old.buffers) gl.deleteBuffer(buffer);
      }
      const array = gl.createVertexArray();
      const buffers = [gl.createBuffer(), gl.createBuffer()];
      gl.bindVertexArray(array);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffers[0] ?? null);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, STRIDE, 0);
      gl.vertexAttribPointer(1, 4, gl.BYTE, true, STRIDE, 12);
      for (let i = 2; i < OWN; i++) gl.vertexAttribPointer(i, 4, gl.UNSIGNED_BYTE, true, STRIDE, 8 + i * 4);
      for (let i = 0; i < OWN; i++) gl.enableVertexAttribArray(i);
      for (let i = OWN; i < OWN + COPY / 4; i++) {
        gl.enableVertexAttribArray(i);
        gl.vertexAttribDivisor(i, 1);
      }
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buffers[1] ?? null);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(list), gl.STATIC_DRAW);
      gl.bindVertexArray(null);
      meshes.set(name, { array, buffers, count: list.length });
    },

    outline(wide, high, distances, size_) {
      on(PLACE.sign);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, wide, high, 0, gl.RED, gl.FLOAT, distances);
      signSize = size_;
    },

    draw(frame, share = 1) {
      const [wide, high] = [canvas.width, canvas.height];
      if (gl.isContextLost() || wide === 0 || high === 0) return;
      const { shot, through, lens, finish } = frame;
      const all = targets(wide, high);
      const [w, h] = [Math.max(2, Math.round(wide * share)), Math.max(2, Math.round(high * share))];
      const part: [number, number] = [w / wide, h / high];
      triangles = 0;

      /* All numbers of this picture at once */

      used = 0;
      const sorted = (one: Shot, bodies = one.bodies) => ({ bodies: crowd(bodies), floor: crowd(one.floor?.bodies ?? []) });
      const main = sorted(shot);
      const inner = through && sorted(through.shot);
      const [hole, front] = [crowd(through?.hole ?? []), crowd(through?.front ?? [])];
      const near = crowd(lens?.bodies ?? []);
      gl.bindVertexArray(null);
      gl.bindBuffer(gl.ARRAY_BUFFER, copies);
      gl.bufferData(gl.ARRAY_BUFFER, numbers.subarray(0, used * COPY), gl.DYNAMIC_DRAW);
      const glows = [shot.glows ?? [], through?.shot.glows ?? []];
      const lights = new Float32Array((glows[0]?.length ?? 0) * GLOW + (glows[1]?.length ?? 0) * GLOW);
      glows.flat().forEach(({ kind, at, size: big, tone, thick = 1, way = [0, 0, 0] }, i) => lights.set([...at, big, ...tone, thick, ...way, KINDS[kind]], i * GLOW));
      gl.bindBuffer(gl.ARRAY_BUFFER, sparks);
      gl.bufferData(gl.ARRAY_BUFFER, lights, gl.DYNAMIC_DRAW);

      /* Shadows */

      const mainLamp = lampMatrix(shot);
      const innerLamp = through ? lampMatrix(through.shot) : mainLamp;
      gl.enable(gl.DEPTH_TEST);
      gl.depthMask(true);
      gl.enable(gl.POLYGON_OFFSET_FILL);
      gl.polygonOffset(1.5, 3);
      programs.shade.use();
      gl.uniform1f(programs.shade.place('over'), 1);
      const throwShadows = (lamp: number, matrix: number[], lists: Crowd[][]): void => {
        gl.bindFramebuffer(gl.FRAMEBUFFER, lamps[lamp] ?? null);
        gl.viewport(0, 0, size, size);
        gl.clear(gl.DEPTH_BUFFER_BIT);
        gl.uniformMatrix4fv(programs.shade.place('camera'), false, matrix);
        for (const list of lists) drawCrowd(list, 'cast');
      };
      throwShadows(0, mainLamp, [main.bodies, front]);
      if (through && inner) throwShadows(1, innerLamp, [inner.bodies]);
      gl.disable(gl.POLYGON_OFFSET_FILL);

      /* The scene */

      gl.bindFramebuffer(gl.FRAMEBUFFER, all.fine);
      gl.viewport(0, 0, w, h);
      gl.clearColor(0, 0, 0, 0);
      gl.clearStencil(0);
      gl.stencilMask(255);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
      const count = glows[0]?.length ?? 0;
      if (through && inner) {
        // The hole is marked, the scene behind it is drawn only there, and this one only around it.
        gl.enable(gl.STENCIL_TEST);
        gl.stencilFunc(gl.ALWAYS, 1, 255);
        gl.stencilOp(gl.KEEP, gl.REPLACE, gl.REPLACE);
        gl.colorMask(false, false, false, false);
        gl.depthMask(false);
        gl.disable(gl.CULL_FACE);
        programs.shade.use();
        gl.uniformMatrix4fv(programs.shade.place('camera'), false, shot.view.matrix);
        drawCrowd(hole);
        gl.enable(gl.CULL_FACE);
        gl.colorMask(true, true, true, true);
        gl.stencilOp(gl.KEEP, gl.KEEP, gl.KEEP);
        gl.stencilFunc(gl.EQUAL, 1, 255);
        drawShot(through.shot, { ...inner, glows: [count, glows[1]?.length ?? 0] }, innerLamp, PLACE.depth2);
        gl.depthMask(true);
        gl.clear(gl.DEPTH_BUFFER_BIT);
        gl.stencilFunc(gl.EQUAL, 0, 255);
      }
      drawShot(shot, { ...main, glows: [0, count] }, mainLamp, PLACE.depth);
      if (through) {
        gl.disable(gl.STENCIL_TEST);
        lightUp(programs.body, shot.view, shot.light, mainLamp, PLACE.depth, shot.cast.reach);
        drawCrowd(front);
      }
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, all.fine);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, all.scene.frame);
      gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, all.fine);
      gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_STENCIL_ATTACHMENT]);

      /* What is right before the lens */

      const [close] = all.near;
      if (lens && close) {
        full(close);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        lightUp(programs.body, lens.view, lens.light, mainLamp, PLACE.depth, 1e6);
        // Its own shadows do not matter; -1 marks it as solid in the last channel.
        gl.uniform1f(programs.body.place('mirror'), 1e-6);
        drawCrowd(near);
        gl.disable(gl.DEPTH_TEST);
        const soft = all.near.slice(0, 1 + lens.blur);
        blurDown(close, [1, 1], soft.slice(1), false);
        blurUp([1, 1], soft, 0);
      }

      /* Glow */

      gl.disable(gl.DEPTH_TEST);
      blurDown(all.scene, part, all.steps, true);
      blurUp(part, all.steps, 1);

      /* All together */

      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, wide, high);
      const { use, place } = programs.final;
      use();
      for (const [name, number, texture] of [['scene', PLACE.scene, all.scene.texture], ['bloom', PLACE.bloom, all.steps[0]?.texture], ['lens', PLACE.lens, close?.texture]] as const) {
        on(number);
        gl.bindTexture(gl.TEXTURE_2D, texture ?? null);
        gl.uniform1i(place(name), number);
      }
      gl.uniform1i(place('sign'), PLACE.sign);
      gl.uniform2f(place('share'), ...part);
      gl.uniform2f(place('bloomShare'), ...part);
      gl.uniform2f(place('lensShare'), 1, 1);
      gl.uniform2f(place('dot_'), 1 / wide, 1 / high);
      const { pull, flash, window: opened } = finish;
      gl.uniform4f(place('pull'), pull?.x ?? 0.5, pull?.y ?? 0.5, pull?.much ?? 0, finish.apart ?? 0);
      gl.uniform4f(place('flash'), ...(flash?.tone ?? [1, 1, 1]), flash?.much ?? 0);
      gl.uniform4f(place('mood'), finish.bloom ?? 0.6, finish.corners ?? 0.35, finish.grain ?? 0.035, finish.colour ?? 1);
      gl.uniform1f(place('dark'), finish.dark ?? 0);
      gl.uniform1f(place('seed'), frame.seed % 1);
      gl.uniform1f(place('aspect'), wide / high);
      gl.uniform1f(place('hasLens'), lens ? 1 : 0);
      gl.uniform4f(place('window'), opened?.x ?? 0.5, opened?.y ?? 0, opened?.high ?? 1, opened ? 1 : 0);
      gl.uniform4f(place('windowMore'), opened?.edge ?? 0, opened?.echo ?? 0, opened?.rays ?? 0, opened?.echoes ?? 0);
      gl.uniform2f(place('signSize'), ...signSize);
      plateNow();
    },

    finish() {
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    },

    free() {
      const end = (): void => {
        if (!Object.values(programs).every((program) => program.ready())) setTimeout(end, 250);
        else gl.getExtension('WEBGL_lose_context')?.loseContext();
      };
      end();
    },

    get triangles() {
      return triangles;
    },
  };
}
