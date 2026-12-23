import { describe, expect, it } from 'vitest';
import { STYLES } from '../src/core/progress';

const PIECES = ['w', 'b'].flatMap((side) => ['P', 'N', 'B', 'R', 'Q', 'K'].map((piece) => side + piece));

const drawings = import.meta.glob<string>('../content/styles/*/*.svg', { eager: true, query: '?raw', import: 'default' });
const pictures = Object.keys(import.meta.glob('../content/styles/*/*.webp'));
const sets = import.meta.glob<string>('../src/ui/board/sets/*.css', { eager: true, query: '?raw', import: 'default' });
const boards = import.meta.glob<string>('../src/ui/board/boards.css', { eager: true, query: '?raw', import: 'default' });

/** The variables of the rule that starts with `selector`. */
function variables(css: string, selector: string): Map<string, string> {
  const start = css.indexOf(`${selector} {`);
  if (start < 0) throw new Error(`No rule for ${selector}`);
  const rule = css.slice(css.indexOf('{', start) + 1, css.indexOf('\n}', start));
  return new Map([...rule.matchAll(/^\s*(--[\w-]+):\s*([\s\S]*?);$/gm)].map((match) => [match[1] ?? '', match[2] ?? '']));
}

describe('styles of the pieces and of the board', () => {
  for (const style of STYLES) {
    it(`${style}: twelve pictures of its own, and a shadow or none`, () => {
      const set = variables(sets[`../src/ui/board/sets/${style}.css`] ?? '', `[data-pieces='${style}']`);
      const kind = style === 'realistic' ? 'webp' : 'svg';
      const files = [...Object.keys(drawings), ...pictures];
      for (const piece of PIECES) {
        expect(set.get(`--${piece}`)).toBe(`url('../../../../content/styles/${style}/${piece}.${kind}')`);
        expect(files).toContain(`../content/styles/${style}/${piece}.${kind}`);
      }
      // Without a value of its own a small sample would show the shadow of the set that is chosen now.
      expect(set.has('--shadow')).toBe(true);
      expect(set.size).toBe(PIECES.length + 1);
    });

    it(`${style}: the board has a colour for everything that is drawn on it`, () => {
      const css = boards['../src/ui/board/boards.css'] ?? '';
      const used = new Set([...css.matchAll(/var\((--[\w-]+)/g)].map((match) => match[1] ?? ''));
      for (const own of [...PIECES.map((piece) => `--${piece}`), '--piece', '--shadow', '--across']) used.delete(own);
      const board = variables(css, `[data-board='${style}']`);
      for (const name of used) expect([...board.keys()]).toContain(name);
      // The coordinates and the rims of the badges are drawn elsewhere.
      for (const name of ['--on-light', '--on-dark', '--rim', '--badge']) expect([...board.keys()]).toContain(name);
    });
  }

  it('the look before a choice has no weight, so the order of the files does not matter', () => {
    for (const css of [...Object.values(sets), ...Object.values(boards)]) expect(css).not.toMatch(/^:root/m);
  });

  it('the drawings hold nothing but shapes', () => {
    expect(Object.keys(drawings)).toHaveLength(5 * PIECES.length);
    for (const [file, svg] of Object.entries(drawings)) {
      expect(svg, file).toMatch(/^<svg [^>]*viewBox="/);
      expect(svg.replaceAll('http://www.w3.org/2000/svg', ''), file).not.toMatch(/<script|<image|<text|<style|<!|https?:|\son\w+=/i);
      for (const link of svg.matchAll(/href="([^"]*)"/g)) expect(link[1], file).toMatch(/^#/);
      // Small enough to go into the style sheet, so the pieces of these sets never come one by one.
      expect(svg.length, file).toBeLessThan(4096);
    }
  });
});
