// Device preferences, kept apart from the save so a new game doesn't reset them.
import { store } from './store';

export type StickSide = 'left' | 'right' | 'off';
const KEY = 'pathOfFire.settings';
const read = (): { stick?: StickSide } => { try { return JSON.parse(localStorage.getItem(KEY) ?? '{}'); } catch { return {}; } };

/** Touch screens get the joystick by default; mouse-and-keyboard computers don't. */
export const isTouch = () => typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;

export const settings = {
  stick: read().stick ?? (isTouch() ? 'left' : 'off') as StickSide,
  setStick(v: StickSide) {
    this.stick = v;
    try { localStorage.setItem(KEY, JSON.stringify({ stick: v })); } catch { /* storage unavailable */ }
    store.emit();
  },
};
