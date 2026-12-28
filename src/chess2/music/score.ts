// The music of a battle as notes. A tune of our own, written for this game: sneaking feet in D minor. Nothing of it is
// taken from anywhere else.
//
// Four sections of eight bars follow one another in an order that changes. Over the same steps of the bass come the
// brushes, the marimba when an enemy is in sight, and now and then a whistle when nobody is. When something is about to
// happen all of that stops: a low reed, a drum like a heart, and the motif of the trump.

/** Quarter notes in a minute, and how long one of them is. */
export const TEMPO = 100;
export const BEAT = 60 / TEMPO;
/** Eighths in a bar, bars in a section. */
export const STEPS = 8;
export const BARS = 8;
/** The second eighth of a beat comes late: the tune limps a little. */
const LIMP = 0.12;

export const VOICES = ['bass', 'swish', 'tap', 'marimba', 'whistle', 'reed', 'heart', 'motif'] as const;
export type Voice = (typeof VOICES)[number];
/** The layers that can be heard or not, each for itself. */
export type Layer = 'walk' | 'marimba' | 'whistle' | 'hush';

export interface Note {
  /** Beats from the beginning of the section. */
  at: number;
  voice: Voice;
  /** In Hertz. What has no pitch has 0, a motif has its place in the list. */
  pitch: number;
  /** Beats it is held, for those that can hold a note. */
  held: number;
  /** From 0 to 1. */
  loud: number;
}

const NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B'];

/** "A4" is 440. */
export function pitchOf(name: string): number {
  const place = NAMES.indexOf(name.slice(0, -1));
  if (place < 0) throw new Error(`no such note: ${name}`);
  return 440 * 2 ** ((place - 9) / 12 + Number(name.slice(-1)) - 4);
}

/** When a step of a bar sounds, in beats. */
const beatOf = (step: number): number => step / 2 + (step % 2) * LIMP;
/** The first beat leads, and what falls between the beats is lighter. */
const weightOf = (step: number): number => (step % STEPS === 0 ? 1 : step % 2 === 0 ? 0.86 : 0.7);

/**
 * Reads a line of bars: eight steps each, "." is silence, "-" holds the note before it, "+" ties notes that sound together.
 */
export function read(voice: Voice, line: string): Note[] {
  const notes: Note[] = [];
  line.split('|').forEach((bar, n) => {
    const steps = bar.trim().split(/\s+/);
    if (steps.length !== STEPS) throw new Error(`${voice}, bar ${n + 1}: ${steps.length} steps`);
    let last: Note[] = [];
    steps.forEach((word, i) => {
      if (word === '-') for (const note of last) note.held = beatOf(i + 1) - (note.at - n * 4);
      if (word === '.' || word === '-') return;
      const names = word.split('+');
      // Two mallets at once are no louder than one.
      last = names.map((name) => ({ at: n * 4 + beatOf(i), voice, pitch: pitchOf(name), held: 0.5, loud: weightOf(i) * (names.length > 1 ? 0.65 : 1) }));
      notes.push(...last);
    });
  });
  return notes;
}

/** Brushes: "s" is a sweep over the skin, "t" a tap. */
const brushes = (line: string): Note[] =>
  line.split('|').flatMap((bar, n) =>
    bar
      .trim()
      .split(/\s+/)
      .flatMap((word, i) => (word === '.' ? [] : [{ at: n * 4 + beatOf(i), voice: word === 's' ? ('swish' as const) : ('tap' as const), pitch: 0, held: 0, loud: weightOf(i) }])),
  );
const again = (bar: string, times: number, last = bar): string => [...Array.from({ length: times - 1 }, () => bar), last].join('|');

interface Section {
  bass: string;
  brushes: string;
  marimba: string;
  whistle?: string;
}

const SECTIONS: readonly Section[] = [
  // Tiptoe: two steps, a look around, and down the back stairs at the end.
  {
    bass: 'D2 . . D2 A2 . F2 . | D2 . . D2 A2 . C#2 . | G2 . . G2 D3 . Bb2 . | D2 . . D2 A2 . F2 . | Bb2 . . Bb2 F2 . D2 . | A2 . . A2 E2 . C#2 . | D3 . C3 . B2 . Bb2 . | A2 . . . A2 . C#3 .',
    brushes: again('t . s t t . s t', 8, 't . s t s t s .'),
    marimba: '. . A4 . F4 . D4 . | . . A4 G#4 A4 . E4 . | . . Bb4 . G4 . D4 . | . . A4 . F4 E4 D4 . | D5 . . Bb4 . . F4 . | C#5 . . A4 . . G4 . | F4 . E4 . D4 . C#4 . | . . D4 E4 F4 G#4 A4 .',
    whistle: 'A5 - - - - - . . | . . . . G#5 - A5 - | Bb5 - - - G5 - . . | A5 - - - - - . . | . . F5 - - - D5 - | E5 - - - C#5 - . . | D5 - - - - - . . | . . . . . . . .',
  },
  // A walk with the hands in the pockets.
  {
    bass: 'G2 . Bb2 . D3 . Bb2 . | G2 . F2 . E2 . Eb2 . | D2 . F2 . A2 . F2 . | D2 . E2 . F2 . F#2 . | G2 . E2 . Bb2 . G2 . | A2 . C#3 . E3 . C#3 . | D3 . A2 . F2 . A2 . | D2 . . . . . A2 C#3',
    brushes: again('t . s . t t s .', 8, 't . s . . . s t'),
    marimba: 'D4 G4 . Bb4 . A4 G4 . | . D4 F4 . E4 . Eb4 . | F4 . . A4 . . D5 . | C5 . A4 . F4 . D4 . | E4 G4 . Bb4 . D5 . . | C#5 . Bb4 . A4 . G4 . | F4 . . D4 . . A4 . | D4 . . . . . . .',
  },
  // With a limp, and two mallets off the beat.
  {
    bass: 'D2 . . A2 . . D3 . | Bb2 . . F2 . . Bb2 . | G2 . . D2 . . G2 . | A2 . . E2 . . C#3 . | D2 . . A2 . . D3 . | Bb2 . . F2 . . Bb2 . | E2 . . Bb2 A2 . C#3 . | D3 . A2 . D2 . . .',
    brushes: again('. . s . . t s .', 8, '. . s . . . . .'),
    marimba: '. . D4+F4 . . D4+F4 . . | . . D4+F4 . . D4+Bb4 . . | . . D4+G4 . . D4+Bb4 . . | . . C#4+G4 . . E4+A4 . . | . . F4+A4 . . F4+D5 . . | . . F4+Bb4 . . F4+D5 . . | . G4 . E4 . C#4 . E4 | D4+F4 . . . D4 . . .',
    whistle: '. . . . . . A4 - | D5 - - - - - F5 - | G5 - - - D5 - . . | E5 - - - - - . . | . . . . . . A4 - | D5 - - - F5 - A5 - | G5 - E5 - C#5 - E5 - | D5 - - - - - . .',
  },
  // Stop, listen, go on.
  {
    bass: 'D2 . . . . . . . | . . . . A2 Bb2 A2 . | G2 . . . . . . . | . . . . D3 C#3 C3 . | B2 . . . Bb2 . . . | A2 . . . G#2 . . . | A2 . C#3 . E2 . G2 . | D2 . . . D2 . . .',
    brushes: 't . . . . . s . | t . . . . . s t | t . . . . . s . | t . . . . . s t | t . s . t . s . | t . s . t . s . | t . s t t . s t | s . . . t . . .',
    marimba: '. . D4 F4 A4 . D5 . | . . . . . . . . | . . D4 G4 Bb4 . D5 . | . . . . . . . . | . . D5 . . . D5 . | . . C#5 . . . B4 . | C#5 . A4 . G4 . E4 . | D4 . . A4 D4 . . .',
  },
];
export const SECTION_COUNT = SECTIONS.length;

const tunes: Record<Exclude<Layer, 'hush'>, readonly Note[][]> = {
  walk: SECTIONS.map(({ bass, brushes: line }) => [...read('bass', bass), ...brushes(line)].sort((a, b) => a.at - b.at)),
  marimba: SECTIONS.map(({ marimba }) => read('marimba', marimba)),
  whistle: SECTIONS.map(({ whistle }) => (whistle ? read('whistle', whistle) : [])),
};

/** The notes of a layer in one of the sections, in the order they sound. */
export const notesOf = (layer: Exclude<Layer, 'hush'>, section: number): readonly Note[] => tunes[layer][section] ?? [];

/**
 * Every trump has a motif of three to five notes, by which it is known before it is seen. That of the kraken is an arm
 * that gropes: up a little, back, and a long way down.
 */
export const MOTIFS = { kraken: ['A3', 'Bb3', 'A3', 'Eb3', 'D3'] } as const;
export type Motif = keyof typeof MOTIFS;
export const MOTIF_NAMES = Object.keys(MOTIFS) as Motif[];

/** Bars after which the near silence begins again. */
export const HUSH_BARS = 4;
const HUSH = [
  ...read('reed', 'D2 - - - - - . . | Eb2 - - - - - . . | D2 - - - - - . . | C#2 - - - - - . .'),
  ...Array.from({ length: HUSH_BARS }, (_, bar) => [0, 1].map((beat): Note => ({ at: bar * 4 + beat * 0.55, voice: 'heart', pitch: 0, held: 0, loud: beat === 0 ? 1 : 0.6 }))).flat(),
];
const quiet = new Map<Motif | undefined, readonly Note[]>();

/** The near silence. The motif waits for the second bar: first one hears what has happened. */
export function hushOf(motif?: Motif): readonly Note[] {
  const known = quiet.get(motif);
  if (known) return known;
  const own: Note[] = motif ? [{ at: 5, voice: 'motif', pitch: MOTIF_NAMES.indexOf(motif), held: 3.4, loud: 1 }] : [];
  const notes = [...HUSH, ...own].sort((a, b) => a.at - b.at);
  quiet.set(motif, notes);
  return notes;
}

/** Everything that is ever played, for computing it ahead: first what is heard first. */
export const ALL_NOTES: readonly Note[] = [
  ...SECTIONS.flatMap((_, n) => notesOf('walk', n)),
  ...HUSH,
  ...MOTIF_NAMES.flatMap((name) => hushOf(name)),
  ...SECTIONS.flatMap((_, n) => notesOf('marimba', n)),
  ...SECTIONS.flatMap((_, n) => notesOf('whistle', n)),
];

/** An endless order of the sections: all of them, then all again in another order, and never one twice in a row. */
export function* orderOf(random: () => number): Generator<number, never> {
  let last = -1;
  for (;;) {
    const left = SECTIONS.map((_, n) => n);
    while (left.length > 0) {
      const free = left.length > 1 ? left.filter((n) => n !== last) : left;
      last = free[Math.min(free.length - 1, Math.floor(random() * free.length))] as number;
      left.splice(left.indexOf(last), 1);
      yield last;
    }
  }
}
