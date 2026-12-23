// Builds the flat piece sets of content/styles (the realistic one: scripts/build-sprites.ts).
//
//   npm run build:pieces
//
//   classic      cburnett by Colin M.L. Burnett, GPLv2+
//   tournament   merida by Armando Hernandez Marroquin, GPLv2+
//   minimal      mpchess by Maxime Chupin, GPLv3+
//   cyberpunk    the outlines of cburnett as neon tubes: colours and glow are ours
//   retro        our own pixels, drawn below
//
// The sources are the files of lichess-org/lila at COMMIT. They are not in the repository: the
// script loads them into the git-ignored cache folder and checks that nothing in them changed.
// Written files are the same drawings with less text: numbers with fewer digits, no properties
// that say what is so anyway.

import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { roundPath } from './lib/svg-path.ts';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const CACHE = join(ROOT, '.cache', 'pieces');
const COMMIT = '5b44d719ec5913dd62aa965f4b8d21e60a00c2c1';
const SHA256: Record<string, string> = {
  cburnett: '08ed8895075790179a76a293b0064ae0ef76e7396def1154922172f9f7dd41c1',
  merida: '60cd6e2d39189a0953698ce329bb5f63480b9ee8e7a42c1d67ce1bb08e83fda0',
  mpchess: '6e4c77452ca4125e0b37c6bca4269c7299d42533d268ad2db7e8203fa51850c8',
};
const NAMES = ['wP', 'wN', 'wB', 'wR', 'wQ', 'wK', 'bP', 'bN', 'bB', 'bR', 'bQ', 'bK'];

async function sourceOf(set: string): Promise<Map<string, string>> {
  const files = new Map<string, string>();
  for (const name of NAMES) {
    const file = join(CACHE, set, `${name}.svg`);
    if (!existsSync(file)) {
      const answer = await fetch(`https://raw.githubusercontent.com/lichess-org/lila/${COMMIT}/public/piece/${set}/${name}.svg`);
      if (!answer.ok) throw new Error(`${set}/${name}: ${answer.status}`);
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, await answer.text());
    }
    files.set(name, readFileSync(file, 'utf8').trim());
  }
  const sha = createHash('sha256').update([...files.values()].join('\n')).digest('hex');
  if (sha !== SHA256[set]) throw new Error(`${set} is not the one of commit ${COMMIT}: SHA-256 ${sha}`);
  return files;
}

/** "color-scheme" keeps the browser of a phone from turning the colours round in the dark. */
const HEAD = '<svg xmlns="http://www.w3.org/2000/svg" style="color-scheme:light only"';

function shorter(svg: string, digits: number): string {
  return svg
    .replace(/ (?:width|height)="\d+(?:mm)?"(?=[^>]*viewBox)/g, '')
    .replace(/ (?:clip-rule|image-rendering|shape-rendering|text-rendering)="\w+"/g, '')
    .replace(/(?:fill-opacity:1|stroke-opacity:1|stroke-miterlimit:4|stroke-dasharray:none|stroke-linecap:butt|stroke-linejoin:miter);?/g, '')
    .replace(/stroke:none;stroke-width:[\d.]+;?/g, '')
    .replace(/;"/g, '"')
    .replace(/ d="([^"]+)"/g, (_, path: string) => ` d="${roundPath(path, digits)}"`);
}

/** Black is a dark body with bright lines, White a bright body with dark ones: they differ in the light, not only in the colour. */
const NEON = {
  w: { body: '#d5fbff', line: '#0b5a70', edge: '#19e6ff', glow: '#00d5ff' },
  b: { body: '#2a0830', line: '#ff8df0', edge: '#ff4fe0', glow: '#ff1fd0' },
};

/** The outlines of a white piece as neon: first thick and glowing, then the piece itself over it. */
function neon(source: string, side: 'w' | 'b'): string {
  const { body, line, edge, glow } = NEON[side];
  const piece = source
    .replace(/^<svg[^>]*>|<\/svg>$/g, '')
    .replace(/ stroke="#000"| stroke-width="1.5"/g, '')
    .replaceAll('"#fff"', `"${body}"`)
    .replaceAll('"#000"', '"currentColor"');
  const shine = (soft: number) => `<feDropShadow dx="0" dy="0" stdDeviation="${soft}" flood-color="${glow}"/>`;
  return (
    `${HEAD} viewBox="0 0 45 45"><filter id="a" x="-20%" y="-20%" width="140%" height="140%">${shine(0.7)}${shine(1.8)}</filter>` +
    `<g stroke="${edge}" color="${edge}" stroke-width="3.2" filter="url(#a)"><g id="b">${piece}</g></g>` +
    `<use href="#b" stroke="${line}" color="${line}" stroke-width="1.5"/></svg>`
  );
}

/**
 * Sixteen by sixteen squares: "#" outline, "o" body, "+" its shaded side, "-" lines on the body.
 * For Black the body is dark and the lines are light.
 */
const PIXELS: Record<string, string> = {
  P: `
................
................
......####......
.....#ooo+#.....
....#ooooo+#....
....#ooooo+#....
.....#oo++#.....
....##----##....
......#o+#......
.....#ooo+#.....
....#oooo++#....
...#oooooo++#...
..##--------##..
..#oooooooo++#..
..############..
................`,
  N: `
................
......#..#......
.....#o##o##....
....#oooooo-##..
...#oo-oooo+-+#.
..#ooooooooo-+#.
.#oooooooooo+-+#
.#o-oo#oooooo-+#
..####.#ooooo-+#
......#oooooo+#.
.....#ooooooo+#.
....#oooooooo+#.
...##--------##.
...#oooooooo++#.
...############.
................`,
  B: `
................
.......##.......
......#o+#......
.......##.......
......#oo#......
.....#oo-+#.....
....#oo-oo+#....
....#o-ooo+#....
....#oooo++#....
.....#oo++#.....
....##----##....
.....#ooo+#.....
...#--------#...
...#oooooo++#...
...##########...
................`,
  R: `
................
................
..###.####.###..
..#o###oo###+#..
..#oooooooo++#..
..##--------##..
....#oooo++#....
....#oooo++#....
....#oooo++#....
....#oooo++#....
....#oooo++#....
..##--------##..
..#oooooooo++#..
..#oooooooo++#..
..############..
................`,
  Q: `
................
.......##.......
.##....##....##.
.##.##.##.##.##.
..#.##.##.##.#..
..##.##oo##.##..
..#o##ooo+##+#..
..#ooooooooo+#..
...#ooooooo+#...
...#oooooo++#...
...#--------#...
....#oooo++#....
...#--------#...
...#oooooo++#...
...##########...
................`,
  K: `
.......##.......
.....######.....
.......##.......
.......##.......
..####.##.####..
.#oooo####ooo+#.
.#ooooo--oooo+#.
.#ooooo--oooo+#.
..#oooo--ooo+#..
...#ooo--oo+#...
...#--------#...
....#oooo++#....
...#--------#...
...#oooooo++#...
...##########...
................`,
};

const INKS = {
  w: { '#': '#243018', o: '#f8fad6', '+': '#c9d09c', '-': '#243018' },
  b: { '#': '#1a2411', o: '#2f3d20', '+': '#46592f', '-': '#a3b56c' },
};

/** Squares of one colour in one path: every run of a row is a thick line through the middle of the row. */
function pixels(drawing: string, side: 'w' | 'b'): string {
  const rows = drawing.trim().split('\n');
  const paths = new Map<string, string>();
  rows.forEach((row, y) => {
    for (const run of row.matchAll(/([^.])\1*/g)) {
      const ink = INKS[side][run[1] as keyof typeof INKS.w];
      paths.set(ink, `${paths.get(ink) ?? ''}M${run.index} ${y}h${run[0].length}`);
    }
  });
  const drawn = [...paths].map(([ink, path]) => `<path stroke="${ink}" d="${path}"/>`).join('');
  return `${HEAD} viewBox="0 -.5 16 16" shape-rendering="crispEdges">${drawn}</svg>`;
}

function write(set: string, make: (name: string) => string): void {
  const folder = join(ROOT, 'content', 'styles', set);
  mkdirSync(folder, { recursive: true });
  let all = 0;
  for (const name of NAMES) {
    const svg = make(name);
    writeFileSync(join(folder, `${name}.svg`), `${svg}\n`);
    all += svg.length;
  }
  console.log(`${set}: ${(all / 1024).toFixed(1)} KiB`);
}

const [cburnett, merida, mpchess] = [await sourceOf('cburnett'), await sourceOf('merida'), await sourceOf('mpchess')];
write('classic', (name) => shorter(cburnett.get(name) ?? '', 3));
write('tournament', (name) => shorter(merida.get(name) ?? '', 1));
write('minimal', (name) => shorter(mpchess.get(name) ?? '', 3));
write('cyberpunk', (name) => neon(shorter(cburnett.get(`w${name.charAt(1)}`) ?? '', 2), name.charAt(0) as 'w' | 'b'));
write('retro', (name) => pixels(PIXELS[name.charAt(1)] ?? '', name.charAt(0) as 'w' | 'b'));
