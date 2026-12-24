import { synthesiseWinter, type WinterSound } from '../../core/winter-sounds';
import type { OwnSound } from '../../platform/sound';

export const winterSound = (name: WinterSound): OwnSound => ({ name, make: (rate) => synthesiseWinter(name, rate) });
