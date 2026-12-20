// Turn-based battle rules. A BattleSession is shown by ui/Battle.tsx; story code awaits battle().
import { CATS } from './data/cats';
import { FOES, MOVES, type Foe } from './data/combat';
import { gainXP, knows } from './progress';
import { S } from './state';
import { wait } from './util';
import { store } from '../ui/store';

export interface BattleOpts { intro?: string; ally?: string[]; night?: boolean; marsh?: boolean; /** Training: claws sheathed. */ spar?: boolean }
/** lunged: this side just leapt and is still stretched out, belly exposed, until the other side acts on it. */
interface Buffs { ev?: boolean; weak?: boolean; lunged?: boolean }
/** Which move each side is acting out right now, for the battle scene. */
export interface MoveFx { m: string; at: number }
const ANIM_MS = 600;
type Result = 'win' | 'lose';

const HERB_HEAL = 18;
const dodgeChance = 45;

export class BattleSession {
  F: Foe & { hp: number; last?: string };
  pB: Buffs = {};
  fB: Buffs = {};
  log: string;
  lock = false;
  lost = false;
  /** Animation state read by the battle scene. */
  /** Screen effects. lungeP/lungeF: until when each side shows its lunge (stretch) pose. */
  fx = { shakeP: 0, shakeF: 0, flashP: 0, flashF: 0, lungeP: 0, lungeF: 0, moveP: null as MoveFx | null, moveF: null as MoveFx | null };
  /** A move's name as this fight calls it: in a spar, claws stay sheathed. */
  moveName(m: string) {
    if (this.opt.spar && m === 'scratch') return 'Paw swipe';
    if (this.opt.spar && m === 'bellyrake') return 'Belly kick';
    return MOVES[m]!.n;
  }
  moveHint(m: string) {
    if (this.opt.spar && m === 'scratch') return 'A quick cuff with a soft paw.';
    return MOVES[m]!.d ?? '';
  }

  constructor(foeId: string, public opt: BattleOpts, private done: (r: Result) => void) {
    const f = FOES[foeId]!;
    this.F = { ...f, hp: f.max };
    S.hp = S.max;
    this.log = opt.intro ?? `${this.Name} faces you, fur bristling. Choose your move.`;
  }

  private hits(atk: { agi: number }, def: { agi: number }, acc: number, defBuff: Buffs) {
    return Math.random() * 100 < acc + (atk.agi - def.agi) * 3 - (defBuff.ev ? dodgeChance : 0);
  }
  private dmg(pow: number, a: { str: number }, d: { def: number }, weak?: boolean) {
    return Math.max(1, Math.round((pow + a.str * 0.7) * (8 / (8 + d.def)) * (0.85 + Math.random() * 0.3) * (weak ? 0.5 : 1)));
  }
  /** The foe's name, or a description if you haven't met them; `Name` is for the start of a sentence. */
  get name() { const f = this.F; return f.cat && f.stranger && !knows(f.cat) ? f.stranger : f.name; }
  get Name() { return this.name[0]!.toUpperCase() + this.name.slice(1); }

  private say(t: string) { this.log = t; store.emit(); }

  /** The player's move (a move id or 'herb'), then the foe's reply. */
  async turn(m: string) {
    if (this.lock || this.lost) return;
    this.lock = true;
    const { F, pB, fB, fx } = this;
    pB.ev = false;
    if (m === 'herb') {
      if (!S.herbs) { this.lock = false; return; }
      S.herbs--; S.hp = Math.min(S.max, S.hp + HERB_HEAL);
      this.say('You press chewed marigold into your wounds. You feel better.');
    } else if (m === 'dodge') {
      pB.ev = true; S.hp = Math.min(S.max, S.hp + 3);
      this.say('You crouch low, ready to duck and twist away.');
    } else if (m === 'hiss') {
      fB.weak = true;
      fx.moveP = { m, at: performance.now() };
      this.say(`You fluff out your fur and hiss. ${this.Name} hesitates!`);
    } else {
      const mv = MOVES[m]!, n = this.moveName(m).toLowerCase();
      fx.moveP = { m, at: performance.now() };
      // A foe still stretched out from its lunge can't dodge a belly rake, and takes it hard.
      const open = m === 'bellyrake' && fB.lunged;
      if (open || this.hits(S, F, mv.acc!, fB)) {
        let d = this.dmg(mv.pow!, S, F, pB.weak), pre = '';
        if (open) { d = Math.round(d * 1.75); pre = 'Its belly is wide open! '; fB.lunged = false; }
        F.hp -= d; fx.shakeF = 6; fx.flashF = performance.now() + 400; fx.lungeP = performance.now() + 350;
        this.say(`${pre}Your ${n} hits for ${d}!`);
      } else this.say(`${this.Name} dodges your ${n}!`);
      pB.weak = false; pB.lunged = m === 'pounce';
    }
    await wait(750);
    const allies = this.opt.ally ?? [];
    if (F.hp > 0 && allies.length && Math.random() < 0.45) {
      const a = allies[(Math.random() * allies.length) | 0]!, d = 3 + ((Math.random() * 4) | 0);
      F.hp -= d; fx.shakeF = 4; fx.lungeP = performance.now() + 350;
      this.say(`${CATS[a]!.n} darts in and bites! (${d})`);
      await wait(700);
    }
    if (F.hp <= 0) return this.finish(true);

    const fm = F.moves[(Math.random() * F.moves.length) | 0]!, mv = MOVES[fm]!;
    F.last = fm; fB.ev = false; fx.moveF = { m: fm, at: performance.now() };
    // A lunge leaves the foe stretched out until you answer it (a belly rake punishes it).
    if (fm === 'pounce') fB.lunged = true;
    if (fm === 'hiss') { pB.weak = true; this.say(`${this.Name} arches and spits. You flinch: your next attack will be weaker.`); }
    else if (fm === 'taunt') this.say(`${this.Name} sneers: “Is that all, kittypet?”`);
    else if (this.hits(F, S, mv.acc!, pB)) {
      const d = this.dmg(mv.pow!, F, S, fB.weak);
      S.hp -= d; fx.shakeP = 6; fx.flashP = performance.now() + 400; fx.lungeF = performance.now() + 350;
      this.say(`${this.Name} uses ${this.moveName(fm).toLowerCase()}! You take ${d}.`);
    } else this.say(`${this.Name}’s ${this.moveName(fm).toLowerCase()} misses${pB.ev ? ' as you twist away!' : '!'}`);
    fB.weak = false;
    await wait(750);
    if (S.hp <= 0) return this.finish(false);
    this.lock = false;
    this.say(fB.lunged && S.moves.includes('bellyrake') ? `${this.Name} is still stretched out from that lunge. Its belly is exposed!` : 'Your move.');
  }

  private finish(win: boolean) {
    if (!win) { this.lost = true; this.lock = false; this.say('You are knocked off your paws...'); return; }
    this.say(`${this.Name} backs away. You win!`);
    setTimeout(async () => {
      store.set({ battle: null });
      S.hp = S.max;
      await gainXP(this.F.xp);
      this.done('win');
    }, 1100);
  }

  /** Is this side mid-move (for animation)? */
  acting(f: MoveFx | null, now: number) { return f && now - f.at < ANIM_MS ? f : null; }

  retry() {
    this.F.hp = this.F.max; S.hp = S.max; this.pB = {}; this.fB = {}; this.lost = false; this.lock = false;
    this.say(`You shake out your fur and face ${this.name} again.`);
  }
  giveUp() { S.hp = S.max; store.set({ battle: null }); this.done('lose'); }
}

/** Fight a foe from data/combat.ts. Losing never stops the story: the caller gets 'lose' and carries on. */
export function battle(foeId: string, opt: BattleOpts = {}): Promise<Result> {
  if (store.auto) return gainXP(FOES[foeId]!.xp).then(() => 'win' as const);
  return new Promise((res) => store.set({ battle: new BattleSession(foeId, opt, res) }));
}
