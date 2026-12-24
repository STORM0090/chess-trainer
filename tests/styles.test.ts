import { describe, expect, it } from 'vitest';
import { STYLES } from '../src/core/progress';

const PIECES = ['w', 'b'].flatMap((side) => ['P', 'N', 'B', 'R', 'Q', 'K'].map((piece) => side + piece));

const drawings = import.meta.glob<string>('../content/styles/*/*.svg', { eager: true, query: '?raw', import: 'default' });
const sets = import.meta.glob<string>('../src/ui/board/sets/*.css', { eager: true, query: '?raw', import: 'default' });
const boards = import.meta.glob<string>('../src/ui/board/boards.css', { eager: true, query: '?raw', import: 'default' });
const winter = import.meta.glob<string>('../src/ui/winter/winter.css', { eager: true, query: '?raw', import: 'default' });

/** The variables of the rule that starts with `selector`. */
function variables(css: string, selector: string): Map<string, string> {
  const start = css.indexOf(`${selector} {`);
  if (start < 0) throw new Error(`No rule for ${selector}`);
  const rule = css.slice(css.indexOf('{', start) + 1, css.indexOf('\n}', start));
  return new Map([...rule.matchAll(/^\s*(--[\w-]+):\s*([\s\S]*?);$/gm)].map((match) => [match[1] ?? '', match[2] ?? '']));
}

/** How light a colour like "#c6d2e0" is, from 0 to 100 (CIE L*). */
function lightness(hex: string): number {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((at) => {
    const part = parseInt(hex.slice(at, at + 2), 16) / 255;
    return part > 0.04045 ? ((part + 0.055) / 1.055) ** 2.4 : part / 12.92;
  });
  const light = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return light > 0.008856 ? 116 * Math.cbrt(light) - 16 : 903.3 * light;
}

describe('styles of the pieces and of the board', () => {
  for (const style of STYLES) {
    it(`${style}: twelve pictures of its own`, () => {
      const set = variables(sets[`../src/ui/board/sets/${style}.css`] ?? '', `[data-pieces='${style}']`);
      for (const piece of PIECES) {
        expect(set.get(`--${piece}`)).toBe(`url('../../../../content/styles/${style}/${piece}.svg')`);
        expect(Object.keys(drawings)).toContain(`../content/styles/${style}/${piece}.svg`);
      }
      expect(set.size).toBe(PIECES.length);
    });

    it(`${style}: the board has a colour for everything that is drawn on it`, () => {
      const css = boards['../src/ui/board/boards.css'] ?? '';
      const used = new Set([...css.matchAll(/var\((--[\w-]+)/g)].map((match) => match[1] ?? ''));
      for (const own of [...PIECES.map((piece) => `--${piece}`), '--piece', '--across']) used.delete(own);
      const board = variables(css, `[data-board='${style}']`);
      for (const name of used) expect([...board.keys()]).toContain(name);
      // The coordinates and the rims of the badges are drawn elsewhere.
      for (const name of ['--on-light', '--on-dark', '--rim', '--badge']) expect([...board.keys()]).toContain(name);
    });
  }

  it.each(STYLES)('%s: light and dark squares differ under the snow, and the coordinates can be read on both', (style) => {
    const snow = variables(winter['../src/ui/winter/winter.css'] ?? '', `[data-board='${style}']`);
    const [light = 0, dark = 0, label = 0] = ['light', 'dark', 'label'].map((name) => lightness(snow.get(`--snow-${name}`) ?? ''));
    expect(light - dark).toBeGreaterThan(13);
    for (const square of [light, dark]) expect(Math.abs(label - square)).toBeGreaterThan(38);
  });

  it('the look before a choice has no weight, so the order of the files does not matter', () => {
    for (const css of [...Object.values(sets), ...Object.values(boards), ...Object.values(winter)]) expect(css).not.toMatch(/^:root/m);
  });

  it('the drawings hold nothing but shapes', () => {
    expect(Object.keys(drawings)).toHaveLength(STYLES.length * PIECES.length);
    for (const [file, svg] of Object.entries(drawings)) {
      expect(svg, file).toMatch(/^<svg [^>]*viewBox="/);
      expect(svg.replaceAll('http://www.w3.org/2000/svg', ''), file).not.toMatch(/<script|<image|<text|<style|<!|https?:|\son\w+=/i);
      for (const link of svg.matchAll(/href="([^"]*)"/g)) expect(link[1], file).toMatch(/^#/);
      // Small enough to go into the style sheet, so the pieces of these sets never come one by one.
      expect(svg.length, file).toBeLessThan(4096);
    }
  });
});
