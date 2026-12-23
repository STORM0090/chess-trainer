import { render } from 'preact';
import { App } from './app';
import { initSchedule } from './core/schedule';
import { isNativeApp } from './platform/native';
import { startReminders } from './platform/notifications';
import { initSound } from './platform/sound';
import { initPwa } from './pwa';
import { getStore, loadStore } from './storage/store';
import { startStyle } from './ui/board/style';
import './styles.css';

const root = document.getElementById('app');
if (!root) throw new Error('Missing #app element');

// Saved progress and the review scheduler are needed by the very first screen. The
// scheduler comes first: records of an older build are brought up to date while they are
// read, and a failed puzzle gets its review card there.
await initSchedule();
await loadStore();
await startStyle();
initSound(
  () => getStore().data.settings.soundOn,
  () => getStore().data.settings.soundVolume,
);
render(<App />, root);
if (isNativeApp()) startReminders();
else initPwa();
