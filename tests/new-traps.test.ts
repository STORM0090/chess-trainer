import { describe, expect, it } from 'vitest';
import { previousInLadder } from '../shared/ladder.ts';
import { allTraps, loadTrap } from '../src/content/traps';
import { emptyProgress, trapInHand, unlockedIds, type TrapProgress } from '../src/core/progress';

const NOW = new Date(2026, 11, 23, 12).getTime();
const mastered = (id: string): TrapProgress => ({ ...emptyProgress(id), learnedAt: NOW, masteredAt: NOW });
const learned = (id: string): TrapProgress => ({ ...emptyProgress(id), learnedAt: NOW });
const begun = (id: string): TrapProgress => ({ ...emptyProgress(id), runs: { clean: 0, failed: 1 } });
const byId = (list: TrapProgress[], ids: string[]) =>
  Object.fromEntries(list.map((progress, index) => [ids[index] ?? '', progress]));

/** The rule before the new traps: each trap waits for the one right above it. */
function openBefore(ladder: { id: string }[], traps: Record<string, TrapProgress>): string[] {
  return ladder
    .filter(({ id }, index) => {
      const above = ladder[index - 1];
      return !above || (traps[above.id]?.masteredAt ?? null) !== null || (traps[id]?.learnedAt ?? null) !== null;
    })
    .map(({ id }) => id);
}

describe('new traps in the ladder', () => {
  const now = allTraps();
  const first = now.filter((trap) => trap.batch === undefined);

  it('is about two deliveries of eight traps put among the first 32', async () => {
    expect(first).toHaveLength(32);
    expect(now.filter((trap) => trap.batch === 2)).toHaveLength(8);
    expect(now.filter((trap) => trap.batch === 3)).toHaveLength(8);
    const files = await Promise.all(now.map(({ id }) => loadTrap(id)));
    expect(files.filter((trap) => trap?.file.rare).map((trap) => trap?.file.id)).toEqual([
      'tennison-bg6',
      'froms-gambit-mate',
      'modern-bxf7',
      'greco-trap-ba3',
    ]);
  });

  it('never closes a trap that was open before, however far the player had come', () => {
    for (let count = 0; count <= first.length; count++) {
      const ids = first.slice(0, count).map((trap) => trap.id);
      // Everything mastered, and the same with the last one only learned.
      const states = [
        byId(ids.map(mastered), ids),
        byId(ids.map((id, index) => (index === ids.length - 1 ? learned(id) : mastered(id))), ids),
      ];
      for (const traps of states) {
        const open = unlockedIds(now, traps);
        expect(openBefore(first, traps).filter((id) => !open.has(id)), `${count} traps done`).toEqual([]);
      }
    }
  });

  it('closes nothing either for a player who has the traps of the delivery before', () => {
    const before = now.filter((trap) => (trap.batch ?? 1) <= 2);
    expect(before).toHaveLength(40);
    for (let count = 0; count <= before.length; count++) {
      const ids = before.slice(0, count).map((trap) => trap.id);
      const traps = byId(ids.map(mastered), ids);
      const open = unlockedIds(now, traps);
      expect([...unlockedIds(before, traps)].filter((id) => !open.has(id)), `${count} traps done`).toEqual([]);
    }
  });

  it('opens a new trap when the one above it is mastered', () => {
    const index = now.findIndex((trap) => trap.id === 'italian-ng5');
    const above = now[index - 1];
    const belowAt = now.findIndex((trap, at) => at > index && trap.batch === undefined);
    const below = now[belowAt];
    if (!above || !below) throw new Error('italian-ng5 stands inside the ladder');
    expect(unlockedIds(now, {}).has('italian-ng5')).toBe(false);
    const open = unlockedIds(now, { [above.id]: mastered(above.id) });
    expect(open.has('italian-ng5')).toBe(true);
    // The old trap below still waits for the old one above, not for the new one between them.
    expect(open.has(below.id)).toBe(true);
    expect(previousInLadder(now, belowAt)?.id).toBe(above.id);
  });

  it('goes on with the trap the player is in the middle of, not with a new one above it', () => {
    const index = now.findIndex((trap) => trap.id === 'italian-ng5');
    const above = now.slice(0, index).map((trap) => trap.id);
    const traps = byId(above.map(mastered), above);
    expect(trapInHand(now, traps)).toBe('italian-ng5');
    expect(trapInHand(now, { ...traps, 'legal-mate': begun('legal-mate') })).toBe('legal-mate');
    expect(trapInHand(now, byId(now.map((trap) => mastered(trap.id)), now.map((trap) => trap.id)))).toBeUndefined();
  });
});
