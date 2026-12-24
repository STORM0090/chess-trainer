// A small modelling kit: turned shapes, cuts, blocks with a bevel. Everything is made of points
// that know the direction of the surface and how much light reaches them, so the picture needs
// no textures. Lengths are in units of about 4 cm: the king is 1.9 high.

export type Vec = [number, number, number];
type Flat = [number, number];

export interface Vertex {
  at: Vec;
  /** The direction of the surface, of length 1. */
  up: Vec;
  /** From 0 in a deep fold to 1 in the open. */
  light: number;
  /** What it is made of: 0 or nothing is the wood of the piece, other numbers belong to its look. */
  stuff?: number;
}

export interface Shape {
  vertices: Vertex[];
  /** Three vertex numbers for every triangle, counter-clockwise seen from outside. */
  triangles: number[];
}

export const add = (a: Vec, b: Vec, share = 1): Vec => [a[0] + b[0] * share, a[1] + b[1] * share, a[2] + b[2] * share];
const sub = (a: Vec, b: Vec): Vec => add(a, b, -1);
const dot = (a: Vec, b: Vec): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vec, b: Vec): Vec => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: Vec): Vec => {
  const length = Math.hypot(...a) || 1;
  return [a[0] / length, a[1] / length, a[2] / length];
};
const between = (a: Vertex, b: Vertex, share: number): Vertex => ({
  at: add(a.at, sub(b.at, a.at), share),
  up: unit(add(a.up, sub(b.up, a.up), share)),
  light: a.light + (b.light - a.light) * share,
});

/** Vertices at the same place get the same number. */
function placesOf(vertices: Vertex[]): number[] {
  const known = new Map<string, number>();
  return vertices.map(({ at }) => {
    const key = at.map((value) => Math.round(value * 1e6)).join();
    const place = known.get(key) ?? known.size;
    known.set(key, place);
    return place;
  });
}

export function join(...parts: Shape[]): Shape {
  const all: Shape = { vertices: [], triangles: [] };
  for (const { vertices, triangles } of parts) {
    const before = all.vertices.length;
    for (const vertex of vertices) all.vertices.push(vertex);
    for (const index of triangles) all.triangles.push(index + before);
  }
  return all;
}

export const moved = ({ vertices, triangles }: Shape, by: Vec, size = 1): Shape => ({
  vertices: vertices.map((vertex) => ({ ...vertex, at: add(by, vertex.at, size) })),
  triangles,
});

/** Turned around its axis: what looked to the right looks away from the eye after a quarter. */
export function spun({ vertices, triangles }: Shape, angle: number): Shape {
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  const turn = ([x, y, z]: Vec): Vec => [c * x + s * z, y, c * z - s * x];
  return { vertices: vertices.map((vertex) => ({ ...vertex, at: turn(vertex.at), up: turn(vertex.up) })), triangles };
}

export const madeOf = (stuff: number, { vertices, triangles }: Shape): Shape => ({
  vertices: vertices.map((vertex) => ({ ...vertex, stuff })),
  triangles,
});

/** The shape and its mirror image across the plane x = 0. */
export function mirrored(half: Shape): Shape {
  const flip = ([x, y, z]: Vec): Vec => [-x, y, z];
  const other = half.vertices.map(({ at, up, light }) => ({ at: flip(at), up: flip(up), light }));
  return join(half, { vertices: other, triangles: half.triangles.slice().reverse() });
}

/* Outlines */

interface Bend {
  at: Flat;
  /** Where the line comes from and where it goes on. They differ at a corner. */
  before: Flat;
  after: Flat;
}

/** A point of a curve and the direction there, by halving its control points (de Casteljau). */
function onCurve(points: Flat[], t: number): { at: Flat; way: Flat } {
  let level = points;
  const mix = (a: Flat, b: Flat): Flat => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  while (level.length > 2) level = level.slice(1).map((point, i) => mix(level[i] as Flat, point));
  const [a, b] = level as [Flat, Flat];
  return { at: mix(a, b), way: [b[0] - a[0], b[1] - a[1]] };
}

const turnOf = (a: Flat, b: Flat): number => Math.abs(Math.atan2(a[0] * b[1] - a[1] * b[0], a[0] * b[0] + a[1] * b[1]));

/**
 * Reads an outline written like the path of an SVG file (M, L, Q and C with absolute numbers)
 * and walks along it in short steps: one for every `bend` of a curve (8 degrees), one for every `stride`.
 */
export function outline(path: string, stride: number, bend = 0.14): Bend[] {
  const bends: Bend[] = [];
  let last: Flat = [0, 0];
  for (const [, kind, text = ''] of path.matchAll(/([MLQC])([^MLQC]*)/g)) {
    const numbers = text.trim().split(/\s+/).map(Number);
    const points: Flat[] = [last];
    for (let i = 0; i + 1 < numbers.length; i += 2) points.push([numbers[i] ?? 0, numbers[i + 1] ?? 0]);
    last = points[points.length - 1] as Flat;
    if (kind === 'M') {
      bends.push({ at: last, before: [0, 0], after: [0, 0] });
      continue;
    }
    const ways = points.slice(1).map((point, i): Flat => [point[0] - (points[i]?.[0] ?? 0), point[1] - (points[i]?.[1] ?? 0)]);
    const turn = ways.slice(1).reduce((sum, way, i) => sum + turnOf(ways[i] as Flat, way), 0);
    const long = ways.reduce((sum, way) => sum + Math.hypot(...way), 0);
    const steps = Math.max(1, Math.ceil(turn / bend), Math.ceil(long / stride));
    const open = bends[bends.length - 1];
    if (open) open.after = ways[0] as Flat;
    for (let i = 1; i <= steps; i++) {
      const { at, way } = onCurve(points, i / steps);
      bends.push({ at, before: way, after: way });
    }
  }
  return bends;
}

/* Turned shapes */

interface Ring {
  at: Flat;
  up: Flat;
  light: number;
}

/**
 * How much light reaches a point of a turned shape. In the plane through the axis the outline
 * hides everything below the highest point it reaches on either side; to the front and to the
 * back the shape curves away, which is why only a part of that counts. The table is half as
 * bright as the room.
 */
function lightAt({ at, up }: Ring, outlined: Flat[]): number {
  let [low, high] = [-Math.PI / 2, Math.PI / 2];
  for (const [r, y] of outlined) {
    for (const side of [r, -r]) {
      const [dx, dy] = [side - at[0], y - at[1]];
      const [ahead, along] = [dx * up[0] + dy * up[1], dy * up[0] - dx * up[1]];
      if (ahead < 1e-4) continue;
      const angle = Math.atan2(along, ahead);
      if (angle > 0) high = Math.min(high, angle);
      else low = Math.max(low, angle);
    }
  }
  let sum = 0;
  const steps = 24;
  for (let i = 0; i < steps; i++) {
    const angle = ((i + 0.5) / steps - 0.5) * Math.PI;
    if (angle < low || angle > high) continue;
    const height = up[1] * Math.cos(angle) + up[0] * Math.sin(angle);
    sum += (Math.cos(angle) * Math.PI) / 2 / steps * (height < 0 ? 1 + 0.5 * height : 1);
  }
  return 1 - 0.75 * (1 - Math.min(1, sum));
}

/**
 * A shape from the lathe. The outline runs from the middle of the bottom outwards and up to the top.
 * `around` are points of the outline of other things on the same axis that take light away.
 */
export function lathe(path: string, turns = 96, stride = 0.05, around: Flat[] = []): Shape {
  const rings: Ring[] = [];
  const upOf = ([r, y]: Flat): Flat => {
    const length = Math.hypot(r, y) || 1;
    return [y / length, -r / length];
  };
  for (const { at, before, after } of outline(path, stride, 2.8 * stride)) {
    const [a, b] = [upOf(before), upOf(after)];
    const first = before[0] === 0 && before[1] === 0;
    // An edge of more than 25 degrees is sharp: the ring is there twice.
    if (!first && turnOf(before, after) > 0.44) rings.push({ at, up: a, light: 1 }, { at, up: b, light: 1 });
    else {
      const sum: Flat = first ? b : [a[0] + b[0], a[1] + b[1]];
      const length = Math.hypot(...sum) || 1;
      rings.push({ at, up: [sum[0] / length, sum[1] / length], light: 1 });
    }
  }
  const outlined = [...rings.map(({ at }) => at), ...around];
  const shape: Shape = { vertices: [], triangles: [] };
  rings.forEach((ring, k) => {
    const light = lightAt(ring, outlined);
    for (let i = 0; i < turns; i++) {
      const [c, s] = [Math.cos((i / turns) * 2 * Math.PI), Math.sin((i / turns) * 2 * Math.PI)];
      shape.vertices.push({ at: [ring.at[0] * c, ring.at[1], ring.at[0] * s], up: [ring.up[0] * c, ring.up[1], ring.up[0] * s], light });
    }
    const next = rings[k + 1];
    if (!next || (next.at[0] === ring.at[0] && next.at[1] === ring.at[1])) return;
    for (let i = 0; i < turns; i++) {
      const [a, b] = [k * turns + i, k * turns + ((i + 1) % turns)];
      // At the axis a ring is one point, and one of the two triangles is nothing.
      if (ring.at[0] > 0) shape.triangles.push(a, a + turns, b);
      if (next.at[0] > 0) shape.triangles.push(b, a + turns, b + turns);
    }
  });
  return shape;
}

/** The outline of a ball, from its lowest to its highest point. */
export const ball = (y: number, r: number): string => {
  const k = 0.5523 * r;
  return `M0 ${y - r}C${k} ${y - r} ${r} ${y - k} ${r} ${y}C${r} ${y + k} ${k} ${y + r} 0 ${y + r}`;
};

/* Cuts */

export interface Plane {
  /** Points into what stays. */
  out: Vec;
  /** How far the plane is from the middle in that direction. */
  at: number;
}

/** Makes several cuts one after the other. Light: in the middle of a new wall and at its edge. */
export const cut = (shape: Shape, cuts: Plane[][], light: Flat): Shape =>
  sealed(cuts.reduce((left, planes) => cutOnce(left, planes, light), shape));

/**
 * Cuts away everything that lies behind all the planes at once, and closes the cut with walls.
 * A wall must be a shape without dents, because it is drawn as a fan around its middle, and it
 * may end at another wall, but three of them must not meet in a corner.
 */
function cutOnce(shape: Shape, planes: Plane[], [deep, rim]: Flat): Shape {
  const vertices = shape.vertices.slice();
  const triangles: number[] = [];
  const edges: [Vec, Vec][][] = planes.map(() => []);
  const height = ({ out, at }: Plane, p: Vec): number => dot(out, p) - at;
  /** `wall` is the plane that the edge from this corner to the next one lies in. */
  type Corner = Vertex & { wall: number };
  const keep = (corners: Corner[]): void => {
    const first = vertices.length;
    corners.forEach(({ at, up, light }) => vertices.push({ at, up, light }));
    for (let i = 1; i + 1 < corners.length; i++) triangles.push(first, first + i, first + i + 1);
  };
  for (let i = 0; i < shape.triangles.length; i += 3) {
    const ids = shape.triangles.slice(i, i + 3);
    // Most triangles are far from the cut.
    if (planes.some((plane) => ids.every((id) => height(plane, (shape.vertices[id] as Vertex).at) >= 0))) {
      triangles.push(...ids);
      continue;
    }
    let inside: Corner[] = ids.map((id) => ({ ...(shape.vertices[id] as Vertex), wall: -1 }));
    planes.forEach((plane, wall) => {
      const [front, back]: [Corner[], Corner[]] = [[], []];
      inside.forEach((corner, j) => {
        const next = inside[(j + 1) % inside.length] as Corner;
        const [a, b] = [height(plane, corner.at), height(plane, next.at)];
        (a >= 0 ? front : back).push(corner);
        if (a >= 0 === b >= 0) return;
        const cutting = between(corner, next, a / (a - b));
        // Going on along the plane on the side that is left, along the old edge on the other one.
        front.push({ ...cutting, wall: a >= 0 ? wall : corner.wall });
        back.push({ ...cutting, wall: a >= 0 ? corner.wall : wall });
      });
      if (front.length > 2) keep(front);
      inside = back;
    });
    inside.forEach(({ at, wall }, j) => {
      if (wall >= 0) edges[wall]?.push([at, (inside[(j + 1) % inside.length] as Corner).at]);
    });
  }
  planes.forEach((plane, k) => {
    const found = edges[k] ?? [];
    if (found.length === 0) return;
    // Two walls meet in a straight line inside the shape, where no triangle was cut.
    planes.forEach((other, l) => {
      if (l === k) return;
      const count = new Map<string, { at: Vec; times: number }>();
      for (const at of found.flat()) {
        const key = at.map((value) => Math.round(value * 1e5)).join();
        count.set(key, { at, times: (count.get(key)?.times ?? 0) + 1 });
      }
      const loose = [...count.values()].filter(({ at, times }) => times === 1 && Math.abs(height(other, at)) < 1e-5);
      if (loose.length === 2) found.push([loose[0]?.at as Vec, loose[1]?.at as Vec]);
    });
    const middle = found.flat().reduce((sum, at) => add(sum, at, 0.5 / found.length), [0, 0, 0] as Vec);
    const up: Vec = [-plane.out[0], -plane.out[1], -plane.out[2]];
    for (const [a, b] of found) {
      const right = dot(cross(sub(a, middle), sub(b, middle)), up) > 0;
      const first = vertices.length;
      vertices.push({ at: middle, up, light: deep }, { at: right ? a : b, up, light: rim }, { at: right ? b : a, up, light: rim });
      triangles.push(first, first + 1, first + 2);
    }
  });
  return { vertices, triangles };
}

/**
 * Where the corner of one triangle lies in the middle of the side of another one, that side gets
 * the point as well. Otherwise the background could shine through between the two.
 */
function sealed({ vertices, triangles }: Shape): Shape {
  const place = placesOf(vertices);
  const side = (a: number, b: number): string => `${place[a]} ${place[b]}`;
  const next = (i: number): number => triangles[i % 3 === 2 ? i - 2 : i + 1] ?? 0;
  const sides = new Set(triangles.map((a, i) => side(a, next(i))));
  /** Corners after which a side begins that no other triangle shares. */
  const open = new Set(triangles.flatMap((a, i) => (place[a] === place[next(i)] || sides.has(side(next(i), a)) ? [] : [i])));
  const loose = [...new Map([...open].flatMap((i) => [triangles[i] ?? 0, next(i)]).map((index) => [place[index], index])).values()];
  const result: Shape = { vertices: vertices.slice(), triangles: [] };
  for (let i = 0; i < triangles.length; i += 3) {
    const corners = [i, i + 1, i + 2].flatMap((corner) => {
      const [from, to] = [vertices[triangles[corner] ?? 0], vertices[next(corner)]] as [Vertex, Vertex];
      if (!open.has(corner)) return [from];
      const way = sub(to.at, from.at);
      const on = loose
        .map((index) => {
          const { at } = vertices[index] as Vertex;
          const share = dot(sub(at, from.at), way) / dot(way, way);
          return { at, share, off: Math.hypot(...sub(add(from.at, way, share), at)) };
        })
        .filter(({ share, off }) => share > 1e-5 && share < 1 - 1e-5 && off < 1e-7)
        .sort((a, b) => a.share - b.share);
      return [from, ...on.map(({ at, share }) => ({ ...between(from, to, share), at }))];
    });
    if (corners.length === 3) {
      result.triangles.push(...triangles.slice(i, i + 3));
      continue;
    }
    const first = result.vertices.length;
    const middle = corners.reduce((sum, { at }) => add(sum, at, 1 / corners.length), [0, 0, 0] as Vec);
    const [a, b, c] = triangles.slice(i, i + 3).map((index) => vertices[index]) as [Vertex, Vertex, Vertex];
    result.vertices.push(...corners, { ...between(between(a, b, 0.5), c, 1 / 3), at: middle });
    corners.forEach((_, k) => result.triangles.push(first + corners.length, first + k, first + ((k + 1) % corners.length)));
  }
  return result;
}

/* Blocks */

/**
 * A flat block around the plane z = 0 with slanted edges. The outline runs counter-clockwise and
 * ends where it began; every point of it must be seen from the middle, which goes to `x`, `y`.
 */
export function block(path: string, [x, y]: Flat, half: number, bevel: number): Shape {
  const [start, ...line] = outline(path, 9);
  const last = line[line.length - 1];
  if (start && last) last.after = start.after;
  const shape: Shape = { vertices: [], triangles: [] };
  const face = (corners: [Flat, number][], ups: Vec[], front: boolean): void => {
    const first = shape.vertices.length;
    corners.forEach(([at, z], i) => shape.vertices.push({ at: [x + at[0], y + at[1], z], up: unit(ups[i] as Vec), light: 1 }));
    for (let i = 1; i + 1 < corners.length; i++) shape.triangles.push(first, first + i + (front ? 0 : 1), first + i + (front ? 1 : 0));
  };
  /** Straight away from the block, on the right hand of a line that runs around it. */
  const outOf = ([dx, dy]: Flat): Flat => [dy / Math.hypot(dx, dy), -dx / Math.hypot(dx, dy)];
  /** The corner moved inwards by the bevel, evenly from both of its sides. */
  const inner = line.map(({ at, before, after }): Flat => {
    const [a, b] = [outOf(before), outOf(after)];
    const share = bevel / (1 + a[0] * b[0] + a[1] * b[1]);
    return [at[0] - (a[0] + b[0]) * share, at[1] - (a[1] + b[1]) * share];
  });
  line.forEach(({ at: a, after }, i) => {
    const next = (i + 1) % line.length;
    const { at: b, before } = line[next] as Bend;
    const [c, d] = [inner[i], inner[next]] as [Flat, Flat];
    const [upA, upB] = [outOf(after), outOf(before)];
    const edge = half - bevel;
    face([[a, -edge], [b, -edge], [b, edge], [a, edge]], [[...upA, 0], [...upB, 0], [...upB, 0], [...upA, 0]], true);
    for (const side of [1, -1]) {
      const [slantA, slantB]: [Vec, Vec] = [[...upA, side], [...upB, side]];
      face([[a, edge * side], [b, edge * side], [d, half * side], [c, half * side]], [slantA, slantB, slantB, slantA], side > 0);
      face([[[0, 0], half * side], [c, half * side], [d, half * side]], [[0, 0, side], [0, 0, side], [0, 0, side]], side > 0);
    }
  });
  return shape;
}

/* Skins */

/**
 * A skin over closed lines that all have the same number of points, counter-clockwise seen from
 * where the skin goes to. Each step from one line to the next is a smooth band with sharp ends.
 */
export function loft(loops: { points: Vec[]; light: number }[]): Shape {
  const shape: Shape = { vertices: [], triangles: [] };
  loops.slice(1).forEach((to, k) => {
    const from = loops[k] as (typeof loops)[number];
    const count = to.points.length;
    const first = shape.vertices.length;
    const point = (loop: Vec[], i: number): Vec => loop[(i + count) % count] as Vec;
    for (let i = 0; i < count; i++) {
      const [a, b] = [point(from.points, i), point(to.points, i)];
      const along = add(sub(point(from.points, i + 1), point(from.points, i - 1)), sub(point(to.points, i + 1), point(to.points, i - 1)));
      const up = unit(cross(along, sub(b, a)));
      shape.vertices.push({ at: a, up, light: from.light }, { at: b, up, light: to.light });
      const [p, q] = [first + i * 2, first + ((i + 1) % count) * 2];
      shape.triangles.push(p, q, p + 1, p + 1, q, q + 1);
    }
  });
  return shape;
}

/* Rounding a coarse shape */

/**
 * Cuts every triangle into four and moves the new points onto the curved surface that the
 * directions at the corners describe (Vlachos, "Curved PN Triangles"). Sharp edges stay sharp:
 * there a corner has one vertex for each side.
 */
export function rounded({ vertices, triangles }: Shape): Shape {
  const places = placesOf(vertices);
  const name = (a: number, b: number): string => (a < b ? `${a} ${b}` : `${b} ${a}`);
  /** The direction at both ends of an edge for every triangle at it. */
  const sides = new Map<string, Map<number, Vec>[]>();
  const eachEdge = (visit: (a: number, b: number, corner: number) => void): void => {
    triangles.forEach((a, i) => visit(a, triangles[i % 3 === 2 ? i - 2 : i + 1] ?? 0, i));
  };
  const vertexOf = (index: number): Vertex => vertices[index] as Vertex;
  eachEdge((a, b) => {
    const key = name(places[a] ?? 0, places[b] ?? 0);
    const list = sides.get(key) ?? [];
    list.push(new Map([[places[a] ?? 0, vertexOf(a).up], [places[b] ?? 0, vertexOf(b).up]]));
    sides.set(key, list);
  });
  /** A step along the surface, a third of the way from one end to the other. */
  const step = (from: number, to: number, faces: Map<number, Vec>[]): Vec => {
    const way = sub(vertexOf(to).at, vertexOf(from).at);
    const [one, two] = [faces[0], faces[1]].map((face) => face?.get(places[from] ?? 0));
    if (!one) return [0, 0, 0];
    // In the middle of the horse the other side is the mirror image of this one.
    const other: Vec = two ?? (vertexOf(from).at[0] === 0 && vertexOf(to).at[0] === 0 ? [-one[0], one[1], one[2]] : one);
    if (dot(one, other) > 0.9999) return add(way, one, -dot(way, one));
    const along = unit(cross(one, other));
    const length = dot(way, along);
    return [along[0] * length, along[1] * length, along[2] * length];
  };
  const result: Shape = { vertices: vertices.slice(), triangles: [] };
  const middles = new Map<string, number>();
  const middle = (a: number, b: number): number => {
    const key = name(a, b);
    const known = middles.get(key);
    if (known !== undefined) return known;
    const [from, to] = [vertexOf(a), vertexOf(b)];
    const faces = sides.get(name(places[a] ?? 0, places[b] ?? 0)) ?? [];
    const way = sub(to.at, from.at);
    const bulge = add(step(a, b, faces), step(b, a, faces));
    const flat = Math.hypot(...bulge) > 1.2 * Math.hypot(...way);
    const vertex = between(from, to, 0.5);
    const both = add(from.up, to.up);
    vertex.at = flat ? vertex.at : add(vertex.at, bulge, 1 / 8);
    vertex.up = unit(add(both, way, (-2 * dot(way, both)) / (dot(way, way) || 1)));
    if (dot(vertex.up, both) < 0.5) vertex.up = unit(both);
    result.vertices.push(vertex);
    middles.set(key, result.vertices.length - 1);
    return result.vertices.length - 1;
  };
  for (let i = 0; i < triangles.length; i += 3) {
    const [a = 0, b = 0, c = 0] = triangles.slice(i, i + 3);
    const [ab, bc, ca] = [middle(a, b), middle(b, c), middle(c, a)];
    result.triangles.push(a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca);
  }
  return result;
}
