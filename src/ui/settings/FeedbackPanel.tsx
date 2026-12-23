import { SOUND_VOLUMES } from '../../core/progress';
import { BADGE_SOUND_NAMES, SOUND_NAMES } from '../../core/sound-synthesis';
import { t } from '../../i18n';
import { playSound, releaseSpeaker } from '../../platform/sound';
import { canVibrate, vibrate } from '../../platform/vibration';
import { updateSettings, useStore } from '../../storage/store';

/** A sound asked for by a button may wait for a slow speaker. */
export const ASKED_FOR_MS = 1500;

/** Sounds and vibration: two switches, the volume and a list to hear every sound. */
export function FeedbackPanel() {
  const { soundOn, soundVolume, vibrationOn } = useStore().data.settings;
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
            if (on) playSound('move', ASKED_FOR_MS);
            else releaseSpeaker();
          }}
        />
        <span>{t.sounds.soundToggle}</span>
      </label>
      <div class="choice-row" role="radiogroup" aria-label={t.sounds.volumeTitle}>
        {SOUND_VOLUMES.map((volume) => (
          <button
            key={volume}
            type="button"
            role="radio"
            aria-checked={volume === soundVolume}
            class={`button${volume === soundVolume ? ' button-chosen' : ''}`}
            disabled={!soundOn}
            onClick={() => {
              updateSettings({ soundVolume: volume });
              playSound('move', ASKED_FOR_MS);
            }}
          >
            {t.sounds.volumes[volume]}
          </button>
        ))}
      </div>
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
            <button key={name} type="button" class="button" onClick={() => playSound(name, ASKED_FOR_MS)}>
              {t.sounds.names[name]}
            </button>
          ))}
        </div>
        <h3 class="panel-title">{t.sounds.badgeTitle}</h3>
        <div class="sound-buttons">
          {BADGE_SOUND_NAMES.map((name) => (
            <button key={name} type="button" class="button" onClick={() => playSound(name, ASKED_FOR_MS)}>
              {t.analysis.badges[name]}
            </button>
          ))}
        </div>
      </details>
      <p class="hint-text">{t.sounds.help}</p>
    </section>
  );
}
