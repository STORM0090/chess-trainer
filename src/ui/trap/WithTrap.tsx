import type { JSX } from 'preact';
import { useTrap } from '../../content/traps';
import type { CompiledTrap } from '../../core/trap-model';
import { t } from '../../i18n';
import { routeHref } from '../../router';
import { Loading } from '../Loading';

/** Loads the trap of a screen, then shows the screen. */
export function WithTrap({ id, children }: { id: string; children: (trap: CompiledTrap) => JSX.Element }) {
  const trap = useTrap(id);
  if (trap === 'missing') return <MissingTrap />;
  if (typeof trap === 'string') return <Loading failed={trap === 'failed'} />;
  return children(trap);
}

function MissingTrap() {
  return (
    <div class="screen">
      <h1 class="screen-title">{t.traps.missing}</h1>
      <a class="button button-primary" href={routeHref({ name: 'traps' })}>
        {t.traps.toList}
      </a>
    </div>
  );
}
