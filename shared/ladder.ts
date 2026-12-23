// The order in which traps are listed and opened for practice. Shared by the app and the
// Node scripts, so the catalogue in ROADMAP.md and the app can never disagree.

interface LadderPlace {
  stage: number;
  order: number;
  id: string;
}

/** What decides whether a trap is open: its id and the delivery it came with. */
export interface LadderStep {
  id: string;
  batch?: number;
}

/**
 * The trap that has to be mastered before the one at `index` opens, or `undefined` for the first.
 * New traps are put between old ones by their stage; an old trap then keeps waiting for the
 * same old one as before, so a new delivery never closes what was open.
 */
export function previousInLadder<T extends LadderStep>(ladder: readonly T[], index: number): T | undefined {
  const batch = ladder[index]?.batch ?? 1;
  for (let i = index - 1; i >= 0; i--) {
    const step = ladder[i];
    if (step && (step.batch ?? 1) <= batch) return step;
  }
  return undefined;
}

/** By ladder stage, then by the `order` field inside the stage. Both are data in the trap file. */
export function compareLadder(a: LadderPlace, b: LadderPlace): number {
  return a.stage - b.stage || a.order - b.order || a.id.localeCompare(b.id);
}
