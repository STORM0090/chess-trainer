import { describe, expect, it } from 'vitest';

const looks = import.meta.glob<string>('../src/chess2/look.css', { eager: true, query: '?raw', import: 'default' });

describe('the look of Chess 2', () => {
  const css = looks['../src/chess2/look.css'] ?? '';
  const [light = '', dark = ''] = [...css.matchAll(/:root\[data-world='chess2'\] \{([^}]*)\}/g)].map((match) => match[1] ?? '');
  const colours = (rule: string) => new Map([...rule.matchAll(/(--[\w-]+): (#[0-9a-f]{6});/g)].map((match) => [match[1] ?? '', match[2] ?? '']));
  const lightOf = (hex: string): number => {
    const [r = 0, g = 0, b = 0] = [1, 3, 5].map((at) => {
      const part = parseInt(hex.slice(at, at + 2), 16) / 255;
      return part > 0.04045 ? ((part + 0.055) / 1.055) ** 2.4 : part / 12.92;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  /** The contrast of WCAG. */
  const contrast = (a = '#000000', b = '#000000'): number => {
    const [one, two] = [lightOf(a), lightOf(b)];
    return (Math.max(one, two) + 0.05) / (Math.min(one, two) + 0.05);
  };

  it.each([['light', light], ['dark', dark]])('%s: every text is easy to read', (_, rule) => {
    const own = colours(rule);
    expect(own.size).toBe(12);
    for (const text of ['--text', '--muted', '--ok', '--warn', '--bad']) {
      for (const ground of ['--bg', '--surface']) expect(contrast(own.get(text), own.get(ground)), `${text} on ${ground}`).toBeGreaterThan(6);
    }
    expect(contrast(own.get('--accent-text'), own.get('--accent')), 'a main button').toBeGreaterThan(5.5);
    expect(contrast(own.get('--header-text'), own.get('--header')), 'the header').toBeGreaterThan(6);
    // Links, and the frame of what is chosen.
    expect(contrast(own.get('--accent'), own.get('--surface')), 'a link').toBeGreaterThan(5.5);
  });
});
