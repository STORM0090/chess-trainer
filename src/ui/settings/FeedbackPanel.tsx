import { SOUND_NAMES } from '../../core/sound-synthesis';
import { t } from '../../i18n';
import { playSound } from '../../platform/sound';
import { canVibrate, vibrate } from '../../platform/vibration';
import { updateSettings, useStore } from '../../storage/store';

/** Sounds and vibration: two switches and a list to hear every sound. */
export function FeedbackPanel() {
  const { soundOn, vibrationOn } = useStore().data.settings;
  return (
    <section class="panel">
      <h2 class="panel-title">{t.sounds.title}</h2>
      <label class="toggle">
        <input
          type="checkbox"
          checked={soundOn}
          onChange={(event) => {
            const on = event.currentTarget.checked;
            updateSettings({ soundOn: on });
            if (on) playSound('move');
          }}
        />
        <span>{t.sounds.soundToggle}</span>
      </label>
      {canVibrate() && (
        <label class="toggle">
          <input
            type="checkbox"
            checked={vibrationOn}
            onChange={(event) => {
              const on = event.currentTarget.checked;
              updateSettings({ vibrationOn: on });
              if (on) vibrate(30);
            }}
          />
          <span>{t.sounds.vibrationToggle}</span>
        </label>
      )}
      <details class="sound-list">
        <summary>{t.sounds.listTitle}</summary>
        <div class="sound-buttons">
          {SOUND_NAMES.map((name) => (
            // Plays with the switch off as well: this is where one listens before deciding.
            <button key={name} type="button" class="button" onClick={() => playSound(name)}>
              {t.sounds.names[name]}
            </button>
          ))}
        </div>
      </details>
      <p class="hint-text">{t.sounds.help}</p>
    </section>
  );
}
