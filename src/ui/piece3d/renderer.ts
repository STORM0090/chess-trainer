// Draws one piece with WebGL 2. Nothing runs by itself: a picture is drawn when `draw` is called.

import { greyPicture, makeDepth, makeProgram, setValue, type Picture, type Program } from './gl.ts';
import { KEY, pieceColours, PIECE_POINTS, SHADOW_COLOURS, TABLE_COLOURS, TABLE_POINTS } from './shaders.ts';
import type { Shape } from './shape.ts';
import { skinNumber } from './skins.ts';
import type { Skin } from '../../core/storm.ts';

export interface View {
  /** How far the piece is turned, in radians. */
  yaw: number;
  /** How high the camera stands: 0 at the side, 1.57 straight above. */
  pitch: number;
}

export type Colour = 'white' | 'black';

/** What a piece is made of. */
export interface Finish {
  colour: Colour;
  skin: Skin;
}

/** What makes a piece more than plain wood. */
export interface Look {
  /** Looks with the same name have the same code. */
  name: string;
  /** For `pieceColours` in shaders.ts. */
  code: string;
  /** Uniforms of that code. */
  values: Record<string, number[]>;
  pictures: Record<string, Picture>;
}

export interface Renderer {
  show(shape: Shape, look?: Look): void;
  draw(view: View, finish: Finish): void;
  free(): void;
}

/** Light boxwood and dark ebony: the wood that grows in spring, the wood that grows in summer, exposure. */
export const WOOD: Record<Colour, { early: number[]; late: number[]; gain: number }> = {
  white: { early: [0.76, 0.555, 0.33], late: [0.5, 0.3, 0.135], gain: 0.55 },
  black: { early: [0.021, 0.0095, 0.0058], late: [0.0062, 0.0038, 0.003], gain: 1 },
};

/** The view angle of the camera, from the lower to the upper edge of the picture. */
const FIELD = (26 * Math.PI) / 180;
const DEPTH_SIZE = 1024;

/** Columns of a matrix that shows the direction `z` straight ahead. */
export function lookAlong(z: readonly number[]): number[][] {
  const [zx = 0, zy = 0, zz = 1] = z;
  const flat = Math.hypot(zx, zz);
  const x = [zz / flat, 0, -zx / flat];
  const y = [(-zx * zy) / flat, flat, (-zz * zy) / flat];
  return [0, 1, 2].map((k) => [x[k] ?? 0, y[k] ?? 0, z[k] ?? 0]);
}

export function createRenderer(canvas: HTMLCanvasElement): Renderer | undefined {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true });
  if (!gl) return undefined;

  /** Waits for the chip: this picture is drawn at once. */
  const program = (points: string, colours: string, attributes = ['at', 'up', 'light']) => {
    const made = makeProgram(gl, points, colours, attributes);
    made.check();
    return made;
  };
  const pieces = new Map<string, Program>();
  const programOf = (look?: Look): Program => {
    const name = look?.name ?? '';
    const made = pieces.get(name) ?? program(PIECE_POINTS, pieceColours(look?.code));
    pieces.set(name, made);
    return made;
  };
  let piece = programOf();
  const shadow = program(PIECE_POINTS, SHADOW_COLOURS);
  const table = program(TABLE_POINTS, TABLE_COLOURS, ['corner']);
  const depthFrame = makeDepth(gl, DEPTH_SIZE);

  const pieceArray = gl.createVertexArray();
  const pieceData = gl.createBuffer();
  gl.bindVertexArray(pieceArray);
  gl.bindBuffer(gl.ARRAY_BUFFER, pieceData);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  [3, 3, 1].forEach((size, i) => {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, size, gl.FLOAT, false, 28, i * 12);
  });
  const tableArray = gl.createVertexArray();
  gl.bindVertexArray(tableArray);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  /** The pictures of the look that is shown, with their places. Place 0 belongs to the shadows. */
  const pictures: { name: string; texture: WebGLTexture }[] = [];
  const load = (name: string, picture: Picture): void => {
    gl.activeTexture(gl.TEXTURE1 + pictures.length);
    pictures.push({ name, texture: greyPicture(gl, picture) });
    gl.activeTexture(gl.TEXTURE0);
  };

  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.CULL_FACE);
  gl.clearColor(0, 0, 0, 0);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  let count = 0;
  /** Half the height of the piece, its widest radius, the radius of its foot, and of a ball around it. */
  let [middle, foot, reach] = [1, 0.5, 1];
  let look: Look | undefined;

  return {
    show({ vertices, triangles }, next) {
      // A look that the chip refuses throws here, before anything has changed.
      piece = programOf(next);
      look = next;
      for (const { texture } of pictures.splice(0)) gl.deleteTexture(texture);
      for (const [name, picture] of Object.entries(look?.pictures ?? {})) load(name, picture);
      const data = new Float32Array(vertices.length * 7);
      let [height, wide] = [0, 0];
      foot = 0;
      vertices.forEach(({ at, up, light, stuff = 0 }, i) => {
        data.set([...at, ...up, light + 2 * stuff], i * 7);
        const r = Math.hypot(at[0], at[2]);
        height = Math.max(height, at[1]);
        wide = Math.max(wide, r);
        if (at[1] === 0) foot = Math.max(foot, r);
      });
      middle = height / 2;
      reach = Math.hypot(middle, wide);
      gl.bindVertexArray(pieceArray);
      gl.bindBuffer(gl.ARRAY_BUFFER, pieceData);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(triangles), gl.STATIC_DRAW);
      count = triangles.length;
    },

    draw({ yaw, pitch }, { colour, skin }) {
      if (count === 0 || gl.isContextLost()) return;
      const [cy, sy, cp, sp] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch)];
      const turn = [cy, 0, -sy, 0, 1, 0, sy, 0, cy];
      // The light looks at the piece from far away: no perspective. The ball just fits into its picture.
      const [a = [], b = [], c = []] = lookAlong(KEY);
      const lamp = [a, b, c].flatMap(([x = 0, y = 0, z = 0]) => [x / reach, y / reach, -z / reach / 2.2, 0]).concat(0, 0, 0, 1);
      const away = reach / Math.sin(FIELD / 2);
      const eye = [0, sp * away, cp * away];
      const [near, far] = [away - reach * 2.4, away + reach * 2.4];
      const zoom = 1 / Math.tan(FIELD / 2);
      const wide = (zoom * canvas.height) / canvas.width;
      const [d, e] = [(far + near) / (near - far), (2 * far * near) / (near - far)];
      const camera = [wide, 0, 0, 0, 0, zoom * cp, d * sp, -sp, 0, -zoom * sp, d * cp, -cp, 0, 0, e - d * away, away];

      const common = ({ use, place }: Program): void => {
        use();
        gl.uniformMatrix3fv(place('turn'), false, turn);
        gl.uniform1f(place('middle'), middle);
        gl.uniformMatrix4fv(place('lamp'), false, lamp);
        gl.uniformMatrix4fv(place('camera'), false, camera);
      };

      gl.bindFramebuffer(gl.FRAMEBUFFER, depthFrame);
      gl.viewport(0, 0, DEPTH_SIZE, DEPTH_SIZE);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.bindVertexArray(pieceArray);
      common(shadow);
      gl.uniformMatrix4fv(shadow.place('camera'), false, lamp);
      gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_INT, 0);

      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      common(piece);
      const { early, late, gain } = WOOD[colour];
      gl.uniform3fv(piece.place('eye'), eye);
      gl.uniform3fv(piece.place('early'), early);
      gl.uniform3fv(piece.place('late'), late);
      gl.uniform1f(piece.place('gain'), gain);
      gl.uniform1i(piece.place('skin'), skinNumber(skin));
      gl.uniform1f(piece.place('pale'), colour === 'white' ? 1 : 0);
      for (const [name, value] of Object.entries(look?.values ?? {})) setValue(gl, piece.place(name), value);
      pictures.forEach(({ name }, i) => gl.uniform1i(piece.place(name), i + 1));
      gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_INT, 0);

      // Seen from below there is no table.
      if (pitch <= 0) return;
      gl.enable(gl.BLEND);
      gl.bindVertexArray(tableArray);
      common(table);
      gl.uniform1f(table.place('reach'), reach * 1.6);
      gl.uniform1f(table.place('foot'), foot);
      gl.uniform1f(table.place('below'), Math.min(1, pitch * 8));
      gl.disable(gl.CULL_FACE);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.enable(gl.CULL_FACE);
      gl.disable(gl.BLEND);
    },

    free() {
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}
