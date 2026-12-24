// The parts of WebGL 2 that every picture of the app needs: programs, the depth picture for the
// shadows, small pictures for the shaders.

export interface Program {
  /**
   * Whether the chip has finished it. It works beside the page, and that can take half a second;
   * whoever asks for anything else before makes the page stand still until then.
   */
  ready(): boolean;
  /** Throws when the chip refuses it. */
  check(): void;
  use(): void;
  /** Where a uniform is; null when the program does not use it. */
  place(name: string): WebGLUniformLocation | null;
}

/** A chip that never says that it has finished is asked directly after this time, in milliseconds. */
const PATIENCE_MS = 5000;

/** `attributes` get the places 0, 1, 2 and so on in every program, so one description of the points fits them all. */
export function makeProgram(gl: WebGL2RenderingContext, points: string, colours: string, attributes: string[]): Program {
  const beside = gl.getExtension('KHR_parallel_shader_compile');
  const started = performance.now();
  const made = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, points],
    [gl.FRAGMENT_SHADER, colours],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) throw new Error('No shader');
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(made, shader);
  }
  attributes.forEach((name, i) => gl.bindAttribLocation(made, i, name));
  gl.linkProgram(made);
  const places = new Map<string, WebGLUniformLocation | null>();
  return {
    ready: () => !beside || gl.getProgramParameter(made, beside.COMPLETION_STATUS_KHR) === true || performance.now() - started > PATIENCE_MS,
    check() {
      if (gl.getProgramParameter(made, gl.LINK_STATUS) || gl.isContextLost()) return;
      const logs = gl.getAttachedShaders(made)?.map((shader) => gl.getShaderInfoLog(shader));
      throw new Error(`Shader: ${gl.getProgramInfoLog(made)} ${logs?.join(' ')}`);
    },
    use: () => gl.useProgram(made),
    place: (name) => {
      if (!places.has(name)) places.set(name, gl.getUniformLocation(made, name));
      return places.get(name) ?? null;
    },
  };
}

/** Smooth between its points, and its edges go on for ever. */
export function smoothPicture(gl: WebGL2RenderingContext): void {
  for (const name of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, name, gl.LINEAR);
  for (const name of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, name, gl.CLAMP_TO_EDGE);
}

/** What the lamp sees, as distances: the picture is at the active place, the frame is what to draw into. */
export function makeDepth(gl: WebGL2RenderingContext, size: number): WebGLFramebuffer {
  const depth = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, depth);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, size, size);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
  smoothPicture(gl);
  const frame = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depth, 0);
  return frame;
}

/** Hands numbers over to a uniform by how many there are. */
export function setValue(gl: WebGL2RenderingContext, place: WebGLUniformLocation | null, value: number[]): void {
  if (value.length === 1) gl.uniform1fv(place, value);
  else if (value.length === 2) gl.uniform2fv(place, value);
  else if (value.length === 3) gl.uniform3fv(place, value);
  else gl.uniform4fv(place, value);
}

/** A picture in shades of grey for the shader. */
export interface Picture {
  size: [number, number];
  data: Uint8Array;
}

export function greyPicture(gl: WebGL2RenderingContext, { size: [width, height], data }: Picture): WebGLTexture {
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, width, height, 0, gl.RED, gl.UNSIGNED_BYTE, data);
  smoothPicture(gl);
  return texture;
}
