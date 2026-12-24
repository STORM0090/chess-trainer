// Writes the path of an SVG drawing with fewer digits. Every point is rounded where it stands,
// not its distance from the point before, so the small errors do not add up along the line.

/** How many numbers a command takes. */
const TAKES: Record<string, number> = { m: 2, l: 2, h: 1, v: 1, c: 6, s: 4, q: 4, t: 2, a: 7, z: 0 };

interface Command {
  letter: string;
  numbers: number[];
}

export function readPath(path: string): Command[] {
  const commands: Command[] = [];
  let at = 0;
  const skip = () => {
    while (/[\s,]/.test(path.charAt(at))) at++;
  };
  const number = (flag: boolean): number => {
    skip();
    // The two flags of an arc may stand without a space before the next number: "0 012.5" is 0, 1, 2.5.
    const text = (flag ? /^[01]/ : /^[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/i).exec(path.slice(at))?.[0];
    if (text === undefined) throw new Error(`No number at ${at} of ${path}`);
    at += text.length;
    return Number(text);
  };
  let letter = '';
  for (skip(); at < path.length; skip()) {
    if (/[a-z]/i.test(path.charAt(at))) letter = path.charAt(at++);
    // More points after a move are lines.
    else if (/m/i.test(letter)) letter = letter === 'm' ? 'l' : 'L';
    const takes = TAKES[letter.toLowerCase()];
    if (takes === undefined) throw new Error(`Unknown command ${letter} in ${path}`);
    const arc = letter.toLowerCase() === 'a';
    commands.push({ letter, numbers: Array.from({ length: takes }, (_, i) => number(arc && (i === 3 || i === 4))) });
  }
  return commands;
}

const written = (value: number, digits: number): string => {
  const text = String(Number(value.toFixed(digits)));
  return text === '-0' ? '0' : text.replace(/^(-?)0\./, '$1.');
};

export function roundPath(path: string, digits: number): string {
  /** Where the pen really is, where the rounded one is, and where the current figure began. */
  let [pen, near] = [[0, 0], [0, 0]];
  let start = [pen, near];
  let [text, last, dotted] = ['', '', false];
  const add = (part: string, letter: boolean): void => {
    const joined = letter || /^-/.test(part) || (/^\./.test(part) && dotted) || /[a-z]$/i.test(text);
    text += joined ? part : ` ${part}`;
    dotted = !letter && part.includes('.');
  };
  for (const { letter, numbers } of readPath(path)) {
    const kind = letter.toLowerCase();
    const relative = letter === kind;
    if (letter !== last && !(last.toLowerCase() === 'm' && letter === (last === 'm' ? 'l' : 'L'))) add(letter, true);
    last = letter;
    if (kind === 'z') {
      [pen, near] = start as [number[], number[]];
      continue;
    }
    /** Radius, angle and flags of an arc stay; every other number is a place on one axis. */
    const axisOf = (i: number): number | undefined => {
      if (kind === 'a') return i < 5 ? undefined : i - 5;
      return kind === 'v' ? 1 : i % 2;
    };
    const [before, nearBefore] = [pen, near];
    [pen, near] = [[...pen], [...near]];
    numbers.forEach((value, i) => {
      const axis = axisOf(i);
      if (axis === undefined) {
        add(i < 2 ? written(value, digits + 1) : written(value, digits), false);
        return;
      }
      const place = relative ? value + (before[axis] ?? 0) : value;
      const from = relative ? (nearBefore[axis] ?? 0) : 0;
      const part = written(place - from, digits);
      add(part, false);
      // The last number on each axis is where the pen goes.
      if (i >= numbers.length - 2) {
        pen[axis] = place;
        near[axis] = from + Number(part);
      }
    });
    if (kind === 'm') start = [pen, near];
  }
  return text;
}
