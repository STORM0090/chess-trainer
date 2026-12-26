// Trap content. The start of the app gets the index only; each trap is a file of its own, loaded when it
// is opened. The service worker keeps all of them from the install on, so traps work offline.

import { useEffect, useState } from 'preact/hooks';
import index from 'virtual:trap-index';
import type { AppTrap, TrapEntry } from '../../shared/trap-index.ts';
import { compileTrap, type CompiledTrap } from '../core/trap-model';

const loaders = import.meta.glob<AppTrap>('../../content/traps/*.json', { import: 'default' });

/** Every trap in ladder order, without its lines. */
export function allTraps(): readonly TrapEntry[] {
  return index;
}

export const trapEntry = (id: string): TrapEntry | undefined => index.find((entry) => entry.id === id);

const compiled = new Map<string, CompiledTrap>();

/** A trap that was loaded before. */
export const getTrap = (id: string): CompiledTrap | undefined => compiled.get(id);

/** Loads a trap on first use and remembers it; nothing for a trap that does not exist. A failed load can be tried again. */
export async function loadTrap(id: string): Promise<CompiledTrap | undefined> {
  if (!trapEntry(id)) return undefined;
  const file = compiled.has(id) ? undefined : await loaders[`../../content/traps/${id}.json`]?.();
  if (file && !compiled.has(id)) compiled.set(id, compileTrap(file));
  return compiled.get(id);
}

export type TrapState = CompiledTrap | 'loading' | 'failed' | 'missing';

/** A trap for a screen; one that was loaded before is there at once. */
export function useTrap(id: string): TrapState {
  const [failed, setFailed] = useState<string>();
  const [, loaded] = useState('');
  useEffect(() => {
    if (compiled.has(id)) return;
    let alive = true;
    loadTrap(id).then(
      () => alive && loaded(id),
      () => alive && setFailed(id),
    );
    return () => {
      alive = false;
    };
  }, [id]);
  if (!trapEntry(id)) return 'missing';
  return compiled.get(id) ?? (failed === id ? 'failed' : 'loading');
}
