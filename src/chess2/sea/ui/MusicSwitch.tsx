import { sea } from '../../../i18n/chess2-sea.ru';

interface MusicSwitchProps {
  on: boolean;
  /** The general switch of the sounds in the settings of the trainer. */
  soundOn: boolean;
  toggle: () => void;
}

/** A small button with a note, crossed out when there is no music. */
export function MusicSwitch({ on, soundOn, toggle }: MusicSwitchProps) {
  const name = soundOn ? sea.music.name : sea.music.noSound;
  return (
    <button type="button" class="deep-button deep-music" aria-label={name} title={name} aria-pressed={on && soundOn} disabled={!soundOn} onClick={toggle}>
      <svg viewBox="0 0 24 24" width={24} height={24} aria-hidden="true">
        <path d="M9 17.5V5.5L19 3.5V15.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" />
        <ellipse cx="6.5" cy="17.7" rx="2.9" ry="2.3" fill="currentColor" />
        <ellipse cx="16.5" cy="15.7" rx="2.9" ry="2.3" fill="currentColor" />
        {!(on && soundOn) && <path d="M3 3L21 21" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" />}
      </svg>
    </button>
  );
}
