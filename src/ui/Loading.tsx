import { t } from '../i18n';

/** Stands in for a part of the app that is being loaded, or that did not come. */
export function Loading({ failed }: { failed: boolean }) {
  return (
    <div class="screen list-screen">
      <p class={failed ? 'verdict verdict-bad' : 'hint-text hint-late'} role="status">
        {failed ? t.screenFailed : t.loading}
      </p>
      {failed && (
        <button type="button" class="button" onClick={() => location.reload()}>
          {t.screenReload}
        </button>
      )}
    </div>
  );
}
