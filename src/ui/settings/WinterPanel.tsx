import { WINTER_SOUND_NAMES } from '../../core/winter-sounds';
import { winterOf } from '../../core/winter';
import { t } from '../../i18n';
import { playSound } from '../../platform/sound';
import { appNow, updateSettings, useStore } from '../../storage/store';
import { winterSound } from '../winter/sounds';
import { ASKED_FOR_MS } from './FeedbackPanel';

/** The switches of the winter mode. Out of season there is nothing to switch, and no panel. */
export function WinterPanel() {
  const { winterOff, bellsOn } = useStore().data.settings;
  const winter = winterOf(appNow());
  if (winter === undefined) return null;
  const on = winterOff !== winter;
  return (
    <section class="panel">
      <h2 class="panel-title">{t.winter.title}</h2>
      <label class="toggle">
        <input
          type="checkbox"
          checked={on}
          onChange={(event) => updateSettings({ winterOff: event.currentTarget.checked ? null : winter })}
        />
        <span>{t.winter.toggle}</span>
      </label>
      <p class="hint-text">{t.winter.help}</p>
      <label class="toggle">
        <input
          type="checkbox"
          checked={bellsOn}
          disabled={!on}
          onChange={(event) => updateSettings({ bellsOn: event.currentTarget.checked })}
        />
        <span>{t.winter.bellsToggle}</span>
      </label>
      <p class="hint-text">{t.winter.bellsHelp}</p>
      <div class="sound-buttons">
        {WINTER_SOUND_NAMES.map((name) => (
          <button key={name} type="button" class="button" onClick={() => playSound(winterSound(name), ASKED_FOR_MS)}>
            {t.winter.sounds[name]}
          </button>
        ))}
      </div>
    </section>
  );
}
