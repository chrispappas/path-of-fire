// Game controller support (Xbox and similar) through the browser Gamepad API.
// Rather than teach every screen about controllers, the pad pretends to be the keyboard:
// buttons send the same key presses the screens already listen for. Screens that are
// only clickable buttons (title, menus, battle) get a highlighted button the D-pad moves.
import { eng } from '../game/engine';
import { store } from './store';

// Standard mapping indices.
const A = 0, B = 1, X = 2, START = 9, UP = 12, DOWN = 13, LEFT = 14, RIGHT = 15;
const DEAD = 0.25;

let prev: boolean[] = [];
let stickOwned = false; // true while our stick, not the touch stick, is driving eng.stick
let held: Record<string, boolean> = {}; // keys we are holding down for overworld walking
let repeatAt: Record<number, number> = {};

const key = (type: 'keydown' | 'keyup', k: string) =>
  dispatchEvent(new KeyboardEvent(type, { key: k, bubbles: true, cancelable: true }));

/** True when the screen in front is plain buttons and wants focus navigation. */
function buttonMode() {
  return store.screen !== 'play' || !!store.menu || !!store.battle || !!store.interlude;
}

function buttons(): HTMLElement[] {
  // The topmost overlay holds the buttons that matter; fall back to the whole page.
  const ovs = document.querySelectorAll('.ov');
  const root = ovs[ovs.length - 1] ?? document.body;
  return [...root.querySelectorAll<HTMLElement>('button:not([disabled])')].filter(
    (b) => b.offsetParent !== null && b.id !== 'menuBtn' && !b.closest('.devbar'),
  );
}

function moveFocus(dx: number, dy: number) {
  const list = buttons();
  if (!list.length) return;
  const cur = document.activeElement as HTMLElement;
  if (!list.includes(cur)) { list[0].focus(); return; }
  const c = cur.getBoundingClientRect(), cx = c.left + c.width / 2, cy = c.top + c.height / 2;
  let best: HTMLElement | null = null, bestD = Infinity;
  for (const b of list) {
    if (b === cur) continue;
    const r = b.getBoundingClientRect(), x = r.left + r.width / 2 - cx, y = r.top + r.height / 2 - cy;
    const along = x * dx + y * dy, across = Math.abs(x * dy - y * dx);
    if (along <= 1) continue;
    const d = along + across * 2;
    if (d < bestD) { bestD = d; best = b; }
  }
  // Nothing that way: wrap to the far end of the list.
  (best ?? (dx + dy > 0 ? list[0] : list[list.length - 1])).focus();
}

function press(i: number, now: number) {
  const dir = { [UP]: [0, -1], [DOWN]: [0, 1], [LEFT]: [-1, 0], [RIGHT]: [1, 0] }[i];
  if (buttonMode()) {
    document.body.classList.add('pad');
    if (dir) moveFocus(dir[0], dir[1]);
    else if (i === A) {
      const el = document.activeElement as HTMLElement;
      if (buttons().includes(el)) el.click(); else moveFocus(0, 1);
    } else if (i === B || i === START) key('keydown', 'Escape');
    return;
  }
  const arrow = { [UP]: 'ArrowUp', [DOWN]: 'ArrowDown', [LEFT]: 'ArrowLeft', [RIGHT]: 'ArrowRight' }[i];
  if (arrow) {
    key('keydown', arrow);
    if (!store.dialog) held[arrow] = true; // walking, or creeping in a hunt
    repeatAt[i] = now + 350;
  } else if (i === A || i === X) key('keydown', ' ');
  else if (i === START || (i === B && !store.dialog)) key('keydown', 'm');
}

function release(i: number) {
  const arrow = { [UP]: 'ArrowUp', [DOWN]: 'ArrowDown', [LEFT]: 'ArrowLeft', [RIGHT]: 'ArrowRight' }[i];
  if (arrow && held[arrow]) { held[arrow] = false; key('keyup', arrow); }
}

function poll(now: number) {
  requestAnimationFrame(poll);
  const pad = [...(navigator.getGamepads?.() ?? [])].find((p) => p && p.connected);
  if (!pad) return;
  const down = pad.buttons.map((b) => b.pressed);
  // Left stick as extra D-pad presses for menus and choices.
  const [ax, ay] = [pad.axes[0] ?? 0, pad.axes[1] ?? 0];
  const walking = store.screen === 'play' && !buttonMode() && !store.dialog && !store.hunt;
  if (!walking) {
    down[UP] ||= ay < -0.6; down[DOWN] ||= ay > 0.6;
    down[LEFT] ||= ax < -0.6; down[RIGHT] ||= ax > 0.6;
  }
  for (let i = 0; i < down.length; i++) {
    if (down[i] && !prev[i]) press(i, now);
    else if (!down[i] && prev[i]) release(i);
    // Held direction repeats in menus and choices.
    else if (down[i] && i >= UP && i <= RIGHT && !held[['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'][i - UP]] && now > (repeatAt[i] ?? Infinity)) {
      press(i, now); repeatAt[i] = now + 160;
    }
  }
  prev = down;
  // Analog walking.
  if (walking && !eng.busy && Math.hypot(ax, ay) > DEAD) {
    const len = Math.min(1, Math.hypot(ax, ay));
    const k = (len - DEAD) / (1 - DEAD) / Math.hypot(ax, ay);
    eng.stick = { x: ax * k, y: ay * k }; eng.route = []; stickOwned = true;
  } else if (stickOwned) { eng.stick = { x: 0, y: 0 }; stickOwned = false; }
}

export function startGamepad() {
  addEventListener('gamepadconnected', () => {
    document.body.classList.add('pad');
    store.flash('Controller connected');
  });
  addEventListener('pointerdown', () => document.body.classList.remove('pad'));
  requestAnimationFrame(poll);
}
