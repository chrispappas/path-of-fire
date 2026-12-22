// Hunting rules: creep up while the prey feeds, freeze when it looks up, then pounce. Drawn by huntart.ts, played in ui/Hunt.tsx.
// Everything is seen from the side and measured in canvas pixels along the ground.
import type { HuntSkill } from './data/hunting';
import { S } from './state';
import type { PreyKind } from './world';
import { clamp } from './util';
import { store } from '../ui/store';

/** How each kind of prey behaves. Times in seconds, speeds in pixels a second. */
export interface Temper {
  /** Shortest and longest time it feeds between looks. */ feed: [number, number];
  /** How long its ears prick before it looks up. */ warn: number;
  /** How long it looks around. */ look: number;
  /** Alarm a second when it sees you move in the open (1 and it bolts). */ sight: number;
  /** Alarm a second while you move over dry leaves. */ hearing: number;
  /** Alarm a second when it looks at you frozen in the open. Tall grass hides you completely. */ wary: number;
  /** How long it takes to bolt when you leap. */ react: number;
  flee: number;
  /** After a near miss: seconds between chances to catch it, and how many it gives you. Birds fly off instead. */ chase?: { swing: number; chances: number };
}
export const TEMPER: Record<PreyKind, Temper> = {
  mouse: { feed: [2, 3.4], warn: 0.75, look: 1, sight: 1.2, hearing: 0.2, wary: 0, react: 0.3, flee: 90, chase: { swing: 1.5, chances: 3 } },
  vole: { feed: [1.6, 2.8], warn: 0.65, look: 1.1, sight: 1.3, hearing: 0.25, wary: 0, react: 0.29, flee: 95, chase: { swing: 1.4, chances: 2 } },
  rabbit: { feed: [1.6, 3], warn: 0.55, look: 1.4, sight: 1.6, hearing: 0.35, wary: 0.1, react: 0.26, flee: 150, chase: { swing: 1.25, chances: 3 } },
  squirrel: { feed: [1.3, 2.6], warn: 0.5, look: 1, sight: 1.6, hearing: 0.35, wary: 0.05, react: 0.26, flee: 140, chase: { swing: 1.2, chances: 2 } },
  thrush: { feed: [1.1, 2.1], warn: 0.5, look: 0.8, sight: 1.4, hearing: 0.3, wary: 0.05, react: 0.26, flee: 110 },
  blackbird: { feed: [1.1, 2.1], warn: 0.5, look: 0.8, sight: 1.4, hearing: 0.3, wary: 0.05, react: 0.26, flee: 110 },
};
/** The very first hunt is slower and kinder. */
const FIRST: Temper = { ...TEMPER.mouse, feed: [2.6, 3.6], warn: 1, sight: 0.6, react: 0.42 };

const CREEP = 25, START = 58, PREY_AT = 214;
/** The farthest you can leap, and how close you must land. */
const LEAP = 50, GRAB = 12;
const WINDUP = 0.28;
/** Creep this close without pouncing and it feels you there. */
const TOO_CLOSE = 15;
/** Miss by less than this and you're close enough to give chase. */
const NEAR_MISS = 48;
/** Running speed, and how close the prey must be to grab it on the run. */
const RUN = 125, CHASE_REACH = 26;
/** With Long Leap: farther and faster. */
const LONG = { leap: 70, crouch: 0.15, speed: 340 }, SHORT = { leap: LEAP, crouch: 0.2, speed: 260 };
/** With Scent the Wind: how long a gust lasts and the lull between, and how much of what the prey would see gets through. */
const GUST = 2.4, LULL: [number, number] = [2.5, 4.5], GUST_SIGHT = 0.3;
/** With Hunter's Crouch: speed over dry leaves. */
const HUSH = 16;

export type Phase = 'stalk' | 'windup' | 'leap' | 'chase' | 'caught' | 'escaped';
export type Mood = 'feed' | 'warn' | 'look' | 'flee' | 'caught';
export interface Patch { x0: number; x1: number; kind: 'grass' | 'leaves' }

export class HuntSession {
  readonly temper: Temper;
  phase: Phase = 'stalk';
  /** Seconds since the phase began. */
  t = 0;
  /** The cat's nose, its height off the ground, and its speed. */
  x = START; y = 0; v = 0;
  /** Distance walked, which drives the leg animation. */
  gone = 0;
  holding = false;
  prey = { x: PREY_AT, y: 0, mood: 'feed' as Mood };
  /** Seconds since the prey's mood changed, and until it changes again. */
  moodT = 0; private moodLeft: number;
  /** 0 calm, 1 gone. */
  alarm = 0;
  patches: Patch[];
  msg = '';
  private leap = { from: 0, to: 0, time: 0, react: 0, sure: false };
  private startGap = 0;
  private chased = false;
  /** Is the wind blowing from the prey to you? Only a cat who can scent the wind makes use of it. */
  gusting = false; private gustLeft = 1.6;
  /** Up a tree, after a squirrel: `x` is then how far up you are. */
  inTree = false;
  private retried = false; private climbed = false;
  private rule = { swing: 1, chances: 1 };
  private finished = false;

  constructor(public kind: PreyKind, public tut: boolean, private done: (caught: boolean) => void, readonly skills: readonly HuntSkill[] = []) {
    this.temper = tut ? FIRST : TEMPER[kind];
    this.moodLeft = this.temper.feed[1];
    this.patches = layPatches(tut);
  }

  has(k: HuntSkill) { return this.skills.includes(k); }
  get gap() { return this.prey.x - this.x; }
  /** Has it pounced yet? And how far through the leap is it (0 to 1)? */
  get leapt() { return this.leap.time > 0; }
  get leapDone() { return Math.min(1, this.t / (this.leap.time || 1)); }
  /** What the cat's chest is over. */
  get ground(): Patch['kind'] | null { const c = this.x - 12; return this.patches.find((p) => c >= p.x0 && c <= p.x1)?.kind ?? null; }
  get hidden() { return this.ground === 'grass'; }
  get moving() { return this.v > 4; }
  /** Would a pounce right now surely land? (A little farther might, too.) */
  get inReach(): boolean {
    if (this.phase === 'chase') return this.gap <= CHASE_REACH;
    if (this.phase !== 'stalk') return false;
    const l = this.aim();
    return this.prey.x + Math.max(0, l.time - l.react) * this.temper.flee - l.to <= GRAB - 3;
  }

  private go(p: Phase, msg = '') { this.phase = p; this.t = 0; this.msg = msg; }
  private feel(m: Mood, secs = Infinity) { this.prey.mood = m; this.moodT = 0; this.moodLeft = secs; }

  /** Watching prey reacts fastest, feeding prey slowest. */
  private aim() {
    const by = this.has('longleap') ? LONG : SHORT, from = this.x, to = Math.min(this.prey.x, from + by.leap);
    const m = this.prey.mood, react = this.temper.react * (m === 'look' ? 0.5 : m === 'warn' ? 0.75 : 1);
    return { from, to, time: by.crouch + (to - from) / by.speed, react, sure: false };
  }

  pounce() {
    if (this.phase === 'stalk') { this.v = 0; this.go('windup'); }
    else if (this.phase === 'chase') {
      const sure = this.inReach;
      this.leap = { from: this.x, to: sure ? this.prey.x + 26 : this.x + 40, time: 0.24, react: 0, sure };
      this.go('leap');
    }
  }

  /** Move everything on; dt in seconds. */
  tick(dt: number) {
    if (this.finished) return;
    this.t += dt; this.moodT += dt;
    switch (this.phase) {
      case 'stalk': this.stalk(dt); break;
      case 'windup':
        // The prey stays as it was while you gather yourself, so what you saw when you pressed is what counts.
        if (this.t >= WINDUP) { this.leap = this.aim(); this.go('leap'); }
        break;
      case 'leap': this.fly(dt); break;
      case 'chase': this.run(dt); break;
      case 'caught': if (this.t > 1.5) this.finish(true); break;
      case 'escaped':
        this.v = Math.max(0, this.v - 220 * dt); this.x += this.v * dt; this.gone += this.v * dt;
        this.bolt(dt);
        if (this.t > 1.3) this.finish(false);
    }
  }

  private stalk(dt: number) {
    const hush = this.ground === 'leaves' && this.has('crouch'), want = this.holding ? (hush ? HUSH : CREEP) : 0;
    if (this.has('wind') && (this.gustLeft -= dt) <= 0) { this.gusting = !this.gusting; this.gustLeft = this.gusting ? GUST : LULL[0] + Math.random() * (LULL[1] - LULL[0]); }
    this.v = this.v < want ? Math.min(want, this.v + 100 * dt) : Math.max(want, this.v - 160 * dt);
    this.x += this.v * dt; this.gone += this.v * dt;
    if (this.gap <= TOO_CLOSE) return this.lose('Too close! It felt your whiskers!');
    this.minds(dt);
    const { sight, hearing, wary } = this.temper, m = this.prey.mood;
    let up = 0;
    // A moment's grace as its head comes up, so letting go in time is enough.
    if (m === 'look' && this.moodT > 0.2) up += (this.moving ? sight : wary) * (this.hidden ? (this.moving ? 0.3 : 0) : 1) * (this.gusting ? GUST_SIGHT : 1);
    if (this.moving && this.ground === 'leaves' && !hush && !this.gusting) { up += hearing; if (m === 'feed') this.moodLeft -= dt * 0.8; }
    if (!up && m === 'feed') up = -0.08;
    this.alarm = clamp(this.alarm + up * dt, 0, 1);
    if (this.alarm >= 1) this.lose('It saw you!');
  }

  /** Feeding, pricking up its ears, looking round, feeding again. */
  private minds(dt: number) {
    if ((this.moodLeft -= dt) > 0) return;
    const { feed, warn, look } = this.temper, m = this.prey.mood;
    if (m === 'feed') this.feel('warn', warn);
    else if (m === 'warn') this.feel('look', look);
    else if (m === 'look') this.feel('feed', feed[0] + Math.random() * (feed[1] - feed[0]));
  }

  private fly(dt: number) {
    const l = this.leap, k = Math.min(1, this.t / l.time);
    this.x = l.from + (l.to - l.from) * k;
    this.y = Math.sin(k * Math.PI) * (7 + (l.to - l.from) * 0.2);
    if (l.sure) { this.prey.x += (l.to - this.prey.x) * Math.min(1, dt * 12); this.prey.y += (this.y - this.prey.y) * Math.min(1, dt * 12); }
    else if (this.t > l.react) this.bolt(Math.min(dt, this.t - l.react, Math.max(0, l.time - this.t + dt))); // to the exact moment, whatever the frame rate
    if (k < 1) return;
    this.y = 0;
    if (l.sure || Math.abs(this.gap) <= GRAB) {
      this.prey.x = this.x; this.prey.y = 0; this.v = 0; this.inTree = false; this.feel('caught'); this.go('caught', 'Caught it!');
    } else if (!this.chased && this.gap <= NEAR_MISS && this.temper.chase) this.pursue(this.temper.chase, 'So close! After it!');
    else if (!this.retried && this.gap <= NEAR_MISS * 1.3 && this.has('quickpaws')) {
      this.retried = true;
      this.pursue({ swing: this.temper.chase?.swing ?? 1.1, chances: 1 }, 'Quick paws! Try again!');
    } else this.lose(this.chased ? 'It slipped away!' : this.gap > NEAR_MISS ? 'Too far away!' : 'Missed!');
  }

  private pursue(rule: { swing: number; chances: number }, msg: string, gap = this.gap) {
    this.rule = rule; this.chased = true; this.startGap = gap; this.v = RUN; this.go('chase', msg);
  }
  /** Running it down: it jinks, so it comes within reach and pulls away again, a few times over. */
  private run(dt: number) {
    const { swing, chances } = this.rule;
    this.x += RUN * dt; this.gone += RUN * dt;
    if (!this.temper.chase) this.prey.y += (15 + Math.sin(this.t * 9) * 4 - this.prey.y) * Math.min(1, dt * 8); // a bird flapping to get off the ground
    if (this.prey.mood !== 'flee') this.feel('flee');
    this.prey.x = this.x + 34 + 18 * Math.cos((this.t / swing) * Math.PI * 2) + (this.startGap - 52) * Math.exp(-this.t * 4);
    if (this.t > 0.9) this.msg = '';
    if (this.t >= swing * chances) this.lose('It got away!');
  }

  private bolt(dt: number) {
    if (this.prey.mood !== 'flee') this.feel('flee');
    this.prey.x += this.temper.flee * dt;
    if (!this.temper.chase) this.prey.y += 75 * dt;
  }
  /** It gets away, unless it's a squirrel and you can follow it up its tree. */
  private lose(msg: string) {
    if (this.kind === 'squirrel' && this.has('climb') && !this.climbed) {
      this.climbed = this.inTree = true; this.y = 0; this.prey.x = this.x + 52; this.feel('flee');
      this.pursue({ swing: 1.3, chances: 2 }, 'Up the tree! Climb!');
    } else this.go('escaped', this.kind === 'squirrel' && !this.climbed ? 'It’s up a tree!' : msg);
  }
  private finish(caught: boolean) {
    this.finished = true;
    store.set({ hunt: null });
    this.done(caught);
  }
}

/** Tall grass to hide in and dry leaves to avoid lingering on, in a random order. The first hunt has only grass. */
function layPatches(tut: boolean): Patch[] {
  const kinds: Patch['kind'][] = tut ? ['grass', 'grass'] : Math.random() < 0.5 ? ['grass', 'leaves', 'grass'] : ['leaves', 'grass', 'leaves'];
  const from = START + 4, room = (PREY_AT - 40 - from) / kinds.length;
  return kinds.map((kind, i) => {
    const w = Math.min(room - 4, 22 + Math.random() * 10), x0 = from + i * room + Math.random() * (room - w);
    return { x0, x1: x0 + w, kind };
  });
}

export function hunt(kind: PreyKind, tut: boolean): Promise<boolean> {
  if (store.auto) return Promise.resolve(true);
  return new Promise((res) => store.set({ hunt: new HuntSession(kind, tut, res, [...S.skills]) }));
}
