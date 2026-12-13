// Device preferences, kept apart from the save so a new game doesn't reset them.
import { store } from './store';

export type StickSide = 'left' | 'right' | 'off';
const KEY = 'pathOfFire.settings';
interface Prefs { stick?: StickSide; dev?: boolean }
const read = (): Prefs => { try { return JSON.parse(localStorage.getItem(KEY) ?? '{}'); } catch { return {}; } };

/** Touch screens get the joystick by default; mouse-and-keyboard computers don't. */
export const isTouch = () => typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;

export const settings = {
  stick: read().stick ?? (isTouch() ? 'left' : 'off') as StickSide,
  /** Show the chapter picker (dev toolbar) under the game. Always on in local dev. */
  dev: read().dev ?? false,
  setStick(v: StickSide) { this.stick = v; this.write(); },
  setDev(v: boolean) { this.dev = v; this.write(); },
  write() {
    try { localStorage.setItem(KEY, JSON.stringify({ stick: this.stick, dev: this.dev } satisfies Prefs)); } catch { /* storage unavailable */ }
    store.emit();
  },
};
