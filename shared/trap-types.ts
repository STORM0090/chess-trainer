// Shape of content/traps/*.json. Shared by the Node scripts and the app.
// Fields under "written by verify" are owned by scripts/verify.ts; everything else is
// authored by hand.

import type { Side } from './movetext.ts';

/**
 * What a line shows.
 * Trap files: `trap` (the opponent goes wrong and is punished), `decline` (the opponent goes
 * into it and bails out), `sound` (the opponent avoids it), `mistake` (the player goes wrong).
 * Defence files: `hold` (the correct defence), `punish` (the attacker overreaches),
 * `mistake` (the player goes wrong).
 */
export type LineTag = 'trap' | 'decline' | 'sound' | 'mistake' | 'hold' | 'punish';

/**
 * What verify requires at the end of the line, from the player's point of view.
 * `mate`: the final position is checkmate delivered by the player.
 * `win`: engine evaluation at or above the win threshold (or a forced mate).
 * `hold`: evaluation at or above the hold threshold (the defence stands).
 * `loss`: evaluation at or below the loss threshold (shows why a move is a mistake).
 * `eval`: no requirement; the evaluation is only recorded (the honest number).
 */
export type Expect = 'mate' | 'win' | 'hold' | 'loss' | 'eval';

export interface LineResult {
  /** "checkmate": the player mates. "checkmated": the player is mated. */
  end?: 'checkmate' | 'checkmated';
  /** Centipawns for the player. */
  cp?: number;
  /** Forced mate in N; negative when the player is being mated. */
  mate?: number;
  /** Engine's best move in the final position (UCI). */
  best?: string;
  ok: boolean;
  problem?: string;
}

/** Where the statement of an explanation comes from. */
export type ExplanationSource =
  /** Seen in the position; checked with chess.js by `npm run explain:facts`. */
  | 'board'
  /** Rests on the engine evaluation stored by verify. */
  | 'engine';

/**
 * A short Russian text for the player about one line. Written by hand, reviewed by the owner
 * in docs/explanations/batch-<n>.md and copied here by `npm run explain:apply`.
 */
export interface LineExplanation {
  ru: string;
  sources: ExplanationSource[];
  /** A listed source, when the statement comes from one. */
  link?: string;
}

export interface TrapLine {
  tag: LineTag;
  /** Exactly one line per file: the line the app teaches and chains backwards. */
  main?: boolean;
  expect: Expect;
  /** Full move text from move 1. "?" or "??" on an opponent move marks the decisive mistake. */
  moves: string;
  note?: string;
  explanation?: LineExplanation;
  /** Written by verify. */
  result?: LineResult;
}

export type Reliability = 'solid' | 'risky' | 'dubious';

export interface Verification {
  engine: string;
  nodes: number;
  hashMb: number;
  winCp: number;
  holdCp: number;
  lossCp: number;
  setupMoves: number;
  blowMoves: number;
  firstBlowMove: string;
  /** Lowest evaluation among the lines where the opponent plays correctly. */
  worstCorrectPlayCp: number | null;
  reliability: Reliability | null;
  problems: string[];
}

export interface TrapFile {
  schema: 1;
  id: string;
  kind: 'trap' | 'defence';
  title: { ru: string; en: string };
  side: Side;
  /** "core": the owner's current repertoire. "branch": a second reply. "outside": other openings. */
  repertoire: 'core' | 'branch' | 'outside';
  /** Ladder stage, see content/ROADMAP.md. Data, not code: change it here to move a trap. */
  stage: number;
  /**
   * Place inside the stage, from 1. Practice opens in this order. Data, not code: the default
   * rule is "shorter blow, then shorter setup, then a forcing first move", and the owner may
   * change any number by hand.
   */
  order: number;
  /** One sentence: why the trap sits on this stage. */
  stageReason: string;
  idea: { ru: string; en: string };
  sacrifice: 'none' | 'pawn' | 'minor' | 'rook' | 'queen';
  /** Lichess puzzle theme keys the player should have met before. */
  prerequisites: string[];
  /**
   * The delivery the trap came with; nothing means the first 32. A later trap never closes one
   * that was open before it (`previousInLadder`).
   */
  batch?: number;
  /** Beautiful but rare: the app says so. */
  rare?: true;
  lines: TrapLine[];
  sources: { label: string; url: string }[];
  notes?: string;
  /** A draft may fail verification without failing CI. It is listed as unverified. */
  draft?: boolean;
  /** Written by verify. Never set by hand. */
  verified?: boolean;
  /** Written by verify. */
  verification?: Verification;
}

export interface BacklogEntry {
  name: string;
  side: 'white' | 'black' | 'unknown';
  repertoire: 'core' | 'branch' | 'outside';
  note: string;
  sources: { label: string; url: string }[];
}
