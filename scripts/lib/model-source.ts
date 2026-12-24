// Reads the ready-made models of the sea map: GLB files whose colours lie in a small picture
// (Kenney), and OBJ files with a colour for each material (Quaternius). Only what these packs
// use is understood. The result is a list of loose triangles, each with one colour.

import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { inflateSync } from 'node:zlib';
import type { Vec } from './simplify.ts';

export interface Face {
  corners: [Vec, Vec, Vec];
  /** Red, green and blue from 0 to 255, as the picture or the material has them. */
  colour: [number, number, number];
}

interface Picture {
  width: number;
  height: number;
  /** Red, green, blue for every point. */
  data: Uint8Array;
}

/** A PNG file with 8 bits for a colour, or for a number of its palette, and without interlacing. */
export function readPng(file: Uint8Array): Picture {
  const view = new DataView(file.buffer, file.byteOffset, file.byteLength);
  if (view.getUint32(0) !== 0x89504e47) throw new Error('Not a PNG file');
  let [width, height, depth, kind] = [0, 0, 0, 0];
  let palette = new Uint8Array();
  const packed: Uint8Array[] = [];
  for (let at = 8; at < file.length; ) {
    const length = view.getUint32(at);
    const name = String.fromCharCode(...file.subarray(at + 4, at + 8));
    const data = file.subarray(at + 8, at + 8 + length);
    if (name === 'IHDR') {
      [width, height] = [view.getUint32(at + 8), view.getUint32(at + 12)];
      [depth, kind] = [data[8] ?? 0, data[9] ?? 0];
      if (data[12] !== 0) throw new Error('An interlaced PNG file');
    }
    if (name === 'PLTE') palette = Uint8Array.from(data);
    if (name === 'IDAT') packed.push(data);
    at += 12 + length;
  }
  const channels = ({ 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 } as Record<number, number>)[kind];
  if (!channels || (depth !== 8 && kind !== 3)) throw new Error(`A PNG file of the kind ${kind} with ${depth} bits`);
  const raw = inflateSync(Buffer.concat(packed));
  const row = Math.ceil((width * channels * depth) / 8);
  const step = Math.max(1, (channels * depth) >> 3);
  const lines = new Uint8Array(row * height);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (row + 1)];
    for (let x = 0; x < row; x++) {
      const left = x >= step ? (lines[y * row + x - step] ?? 0) : 0;
      const above = y > 0 ? (lines[(y - 1) * row + x] ?? 0) : 0;
      const corner = x >= step && y > 0 ? (lines[(y - 1) * row + x - step] ?? 0) : 0;
      const guess = left + above - corner;
      const [a, b, c] = [Math.abs(guess - left), Math.abs(guess - above), Math.abs(guess - corner)];
      const paeth = a <= b && a <= c ? left : b <= c ? above : corner;
      const add = [0, left, above, (left + above) >> 1, paeth][filter ?? 0] ?? 0;
      lines[y * row + x] = (raw[y * (row + 1) + 1 + x] ?? 0) + add;
    }
  }
  const data = new Uint8Array(width * height * 3);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const to = (y * width + x) * 3;
      if (kind === 3) {
        const bits = x * depth;
        const number = ((lines[y * row + (bits >> 3)] ?? 0) >> (8 - depth - (bits & 7))) & ((1 << depth) - 1);
        data.set(palette.subarray(number * 3, number * 3 + 3), to);
      } else {
        const from = y * row + x * channels;
        for (let k = 0; k < 3; k++) data[to + k] = lines[from + (channels > 2 ? k : 0)] ?? 0;
      }
    }
  }
  return { width, height, data };
}

interface Gltf {
  scene?: number;
  scenes: { nodes: number[] }[];
  nodes: { mesh?: number; children?: number[]; matrix?: number[]; translation?: number[]; rotation?: number[]; scale?: number[] }[];
  meshes: { primitives: { attributes: Record<string, number>; indices?: number; material?: number }[] }[];
  accessors: { bufferView: number; byteOffset?: number; componentType: number; count: number; type: string }[];
  bufferViews: { byteOffset?: number; byteLength: number; byteStride?: number }[];
  materials?: { pbrMetallicRoughness?: { baseColorTexture?: { index: number }; baseColorFactor?: number[] } }[];
  textures?: { source: number }[];
  images?: { uri?: string; bufferView?: number }[];
}

/** Four columns of a matrix that turns, stretches and moves. */
function matrixOf({ matrix, translation = [0, 0, 0], rotation = [0, 0, 0, 1], scale = [1, 1, 1] }: Gltf['nodes'][number]): number[] {
  if (matrix) return matrix;
  const [x = 0, y = 0, z = 0, w = 1] = rotation;
  const [a = 1, b = 1, c = 1] = scale;
  return [
    (1 - 2 * (y * y + z * z)) * a, 2 * (x * y + z * w) * a, 2 * (x * z - y * w) * a, 0,
    2 * (x * y - z * w) * b, (1 - 2 * (x * x + z * z)) * b, 2 * (y * z + x * w) * b, 0,
    2 * (x * z + y * w) * c, 2 * (y * z - x * w) * c, (1 - 2 * (x * x + y * y)) * c, 0,
    translation[0] ?? 0, translation[1] ?? 0, translation[2] ?? 0, 1,
  ];
}
const times = (a: number[], b: number[]): number[] =>
  Array.from({ length: 16 }, (_, i) => [0, 1, 2, 3].reduce((sum, k) => sum + (a[k * 4 + (i % 4)] ?? 0) * (b[Math.floor(i / 4) * 4 + k] ?? 0), 0));
const placed = (m: number[], [x, y, z]: Vec): Vec =>
  [0, 1, 2].map((k) => (m[k] ?? 0) * x + (m[4 + k] ?? 0) * y + (m[8 + k] ?? 0) * z + (m[12 + k] ?? 0)) as Vec;

export function readGlb(path: string): Face[] {
  const file = readFileSync(path);
  const jsonLength = file.readUInt32LE(12);
  const gltf = JSON.parse(file.toString('utf8', 20, 20 + jsonLength)) as Gltf;
  const body = file.subarray(20 + jsonLength + 8);
  const list = (index: number): number[][] => {
    const { bufferView, byteOffset = 0, componentType, count, type } = gltf.accessors[index] as Gltf['accessors'][number];
    const view = gltf.bufferViews[bufferView] as Gltf['bufferViews'][number];
    const parts = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[type] ?? 1;
    const size = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[componentType] ?? 4;
    const start = (view.byteOffset ?? 0) + byteOffset;
    const read = (at: number): number =>
      componentType === 5126 ? body.readFloatLE(at) : componentType === 5125 ? body.readUInt32LE(at) : componentType === 5123 ? body.readUInt16LE(at) : body.readUInt8(at);
    return Array.from({ length: count }, (_, i) => Array.from({ length: parts }, (_, k) => read(start + i * (view.byteStride ?? parts * size) + k * size)));
  };
  const pictures = new Map<number, Picture>();
  const pictureOf = (index: number): Picture => {
    const known = pictures.get(index);
    if (known) return known;
    const { uri, bufferView } = gltf.images?.[gltf.textures?.[index]?.source ?? 0] ?? {};
    const view = bufferView === undefined ? undefined : gltf.bufferViews[bufferView];
    const bytes = view ? body.subarray(view.byteOffset ?? 0, (view.byteOffset ?? 0) + view.byteLength) : readFileSync(join(dirname(path), decodeURIComponent(uri ?? '')));
    const picture = readPng(bytes);
    pictures.set(index, picture);
    return picture;
  };
  const faces: Face[] = [];
  const visit = (index: number, above: number[]): void => {
    const node = gltf.nodes[index] as Gltf['nodes'][number];
    const matrix = times(above, matrixOf(node));
    for (const { attributes, indices, material } of node.mesh === undefined ? [] : (gltf.meshes[node.mesh]?.primitives ?? [])) {
      const points = list(attributes.POSITION ?? 0).map((point) => placed(matrix, point as Vec));
      const spots = attributes.TEXCOORD_0 === undefined ? undefined : list(attributes.TEXCOORD_0);
      const order = indices === undefined ? points.map((_, i) => i) : list(indices).map(([value = 0]) => value);
      const { baseColorTexture, baseColorFactor = [1, 1, 1] } = gltf.materials?.[material ?? 0]?.pbrMetallicRoughness ?? {};
      for (let i = 0; i < order.length; i += 3) {
        const ids = order.slice(i, i + 3);
        let colour = baseColorFactor.slice(0, 3).map((value) => Math.round(255 * value ** (1 / 2.2)));
        if (baseColorTexture && spots) {
          // Every triangle lies on one field of the picture; its middle tells which.
          const { width, height, data } = pictureOf(baseColorTexture.index);
          const [u, v] = [0, 1].map((k) => ids.reduce((sum, id) => sum + (spots[id]?.[k] ?? 0), 0) / 3) as [number, number];
          const [x, y] = [Math.floor((u - Math.floor(u)) * width), Math.floor((v - Math.floor(v)) * height)];
          colour = Array.from(data.subarray((y * width + x) * 3, (y * width + x) * 3 + 3));
        }
        faces.push({ corners: ids.map((id) => points[id]) as Face['corners'], colour: colour as Face['colour'] });
      }
    }
    for (const child of node.children ?? []) visit(child, matrix);
  };
  const one = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  for (const node of gltf.scenes[gltf.scene ?? 0]?.nodes ?? []) visit(node, one);
  return faces;
}

export function readObj(path: string): Face[] {
  const colours = new Map<string, Face['colour']>();
  const points: Vec[] = [];
  const faces: Face[] = [];
  let colour: Face['colour'] = [128, 128, 128];
  const linesOf = (name: string): string[] => readFileSync(name, 'utf8').split(/\r?\n/);
  for (const line of linesOf(path)) {
    const [word, ...rest] = line.trim().split(/\s+/);
    if (word === 'mtllib') {
      const library = join(dirname(path), line.trim().slice(7));
      let name = '';
      for (const row of existsSync(library) ? linesOf(library) : []) {
        const [kind, ...values] = row.trim().split(/\s+/);
        if (kind === 'newmtl') name = values.join(' ');
        if (kind === 'Kd') colours.set(name, values.map((value) => Math.round(255 * Number(value) ** (1 / 2.2))) as Face['colour']);
      }
    }
    if (word === 'usemtl') colour = colours.get(rest.join(' ')) ?? colour;
    if (word === 'v') points.push(rest.slice(0, 3).map(Number) as Vec);
    if (word === 'f') {
      const ids = rest.map((corner) => Number(corner.split('/')[0])).map((id) => (id < 0 ? points.length + id : id - 1));
      for (let i = 1; i + 1 < ids.length; i++) {
        faces.push({ corners: [ids[0], ids[i], ids[i + 1]].map((id) => points[id ?? 0]) as Face['corners'], colour });
      }
    }
  }
  return faces;
}
