import type { ComponentType } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { t } from '../i18n';
import { loadPart } from './load-part';

/**
 * A screen whose code is loaded when it is opened, so it does not make the start slower. The
 * file is installed for offline use like the rest. Once loaded it stays in memory.
 */
export function lazyScreen<Props extends object>(load: () => Promise<ComponentType<Props>>): ComponentType<Props> {
  let loaded: ComponentType<Props> | undefined;
  return function LazyScreen(props: Props) {
    const [Screen, setScreen] = useState(() => loaded);
    const [failed, setFailed] = useState(false);
    useEffect(() => {
      if (Screen) return;
      let alive = true;
      loadPart(load).then(
        (component) => {
          loaded = component;
          if (alive) setScreen(() => component);
        },
        () => alive && setFailed(true),
      );
      return () => {
        alive = false;
      };
    }, []);
    if (Screen) return <Screen {...props} />;
    return (
      <div class="screen list-screen">
        <p class={failed ? 'verdict verdict-bad' : 'hint-text'} role="status">
          {failed ? t.screenFailed : t.loading}
        </p>
        {failed && (
          <button type="button" class="button" onClick={() => location.reload()}>
            {t.screenReload}
          </button>
        )}
      </div>
    );
  };
}
