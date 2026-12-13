// Hunting minigame rules: press while the needle is in the green zone. Shown by ui/Hunt.tsx.
import type { PreyKind } from './world';
import { store } from '../ui/store';

const GRACE = 0.03;

export class HuntSession {
  ok = 0;
  bad = 0;
  pos = 0;
  dir = 1;
  w: number;
  zs = 0;
  spd: number;
  msg = '';
  msgUntil = 0;
  over = false;

  constructor(public kind: PreyKind, public tut: boolean, private done: (caught: boolean) => void) {
    this.w = tut ? 0.38 : 0.32;
    this.spd = tut ? 0.55 : 0.7;
    this.place();
  }
  private place() { this.zs = 0.1 + Math.random() * (0.8 - this.w); }

  /** Move the needle; dt in seconds. */
  tick(dt: number) {
    this.pos += this.dir * this.spd * dt;
    if (this.pos > 1) { this.pos = 1; this.dir = -1; }
    if (this.pos < 0) { this.pos = 0; this.dir = 1; }
  }

  press(now = performance.now()) {
    if (this.over) return;
    // A little forgiveness at each edge of the green zone (GRACE), since presses land a frame or two late.
    if (this.pos >= this.zs - GRACE && this.pos <= this.zs + this.w + GRACE) {
      this.ok++; this.msg = 'Silent paws...'; this.w = Math.max(0.22, this.w - 0.03); this.spd += 0.08;
    } else { this.bad++; this.msg = 'Crunch! A twig snaps!'; }
    this.msgUntil = now + 700;
    this.place();
    if (this.ok >= 3) { this.msg = 'POUNCE! Caught it!'; this.msgUntil = now + 900; this.end(true); }
    else if (this.bad >= 4) this.end(false);
    store.emit();
  }
  private end(r: boolean) {
    this.over = true;
    setTimeout(() => { store.set({ hunt: null }); this.done(r); }, 500);
  }
}

export function hunt(kind: PreyKind, tut: boolean): Promise<boolean> {
  if (store.auto) return Promise.resolve(true);
  return new Promise((res) => store.set({ hunt: new HuntSession(kind, tut, res) }));
}
