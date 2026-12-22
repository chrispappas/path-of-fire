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
/** What one side is acting out, for the battle scene (battleart.ts). Times are performance.now(), and may be a moment ahead. */
export interface Side {
  /** The move it's making. */ act: { m: string; at: number } | null;
  /** How it takes the blow: rocked back, bowled over, or out of the way. `by` is the move and `d` the damage. */
  react: { how: 'hurt' | 'roll' | 'evade'; by: string; d: number; at: number } | null;
  /** It flashes white until then. */ flash: number;
}
/** How long each move takes to act out, and when in it the blow lands, in ms. */
export const TIMING: Record<string, { hit: number; ms: number }> = {
  scratch: { hit: 300, ms: 740 }, tackle: { hit: 320, ms: 720 }, pounce: { hit: 440, ms: 980 }, bellyrake: { hit: 330, ms: 980 }, crush: { hit: 450, ms: 890 },
  hiss: { hit: 230, ms: 880 }, taunt: { hit: 0, ms: 1100 }, herb: { hit: 350, ms: 1100 }, ally: { hit: 340, ms: 900 },
};
/** Blows that knock a cat off its paws. */
const HEAVY = new Set(['pounce', 'crush']);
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
  fx = {
    p: { act: null, react: null, flash: 0 } as Side, f: { act: null, react: null, flash: 0 } as Side,
    ally: null as { id: string; at: number } | null,
    /** A shake of the whole view. */ jolt: { by: 0, till: 0 },
    /** The fight is decided. */ over: null as { win: boolean; at: number } | null,
  };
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

  /** Acts out a move and waits for the moment it lands. If it's going to miss, the other side is already on its way out. */
  private async act(who: 'p' | 'f', m: string, misses = false) {
    const at = performance.now(), { hit } = TIMING[m]!;
    this.fx[who].act = { m, at };
    if (misses) this.fx[who === 'p' ? 'f' : 'p'].react = { how: 'evade', by: m, d: 0, at: at + hit - 130 };
    store.emit();
    await wait(hit);
  }
  /** Shows a blow landing on one side. */
  private struck(who: 'p' | 'f', by: string, d: number, hard = HEAVY.has(by)) {
    const now = performance.now();
    this.fx[who].react = { how: hard ? 'roll' : 'hurt', by, d, at: now };
    this.fx[who].flash = now + 130;
    this.fx.jolt = { by: hard ? 5 : 2.5, till: now + 240 };
  }
  /** Lets the rest of a move play out before the next one. */
  private rest(m: string) { return wait(Math.max(700, TIMING[m]!.ms - TIMING[m]!.hit + 80)); }

  private say(t: string) { this.log = t; store.emit(); }

  /** The player's move (a move id or 'herb'), then the foe's reply. */
  async turn(m: string) {
    if (this.lock || this.lost) return;
    this.lock = true;
    const { F, pB, fB, fx } = this;
    pB.ev = false;
    if (m === 'herb') {
      if (!S.herbs) { this.lock = false; return; }
      S.herbs--;
      await this.act('p', m);
      S.hp = Math.min(S.max, S.hp + HERB_HEAL);
      this.say('You press chewed marigold into your wounds. You feel better.');
      await this.rest(m);
    } else if (m === 'dodge') {
      pB.ev = true; S.hp = Math.min(S.max, S.hp + 3);
      this.say('You crouch low, ready to duck and twist away.');
      await wait(650);
    } else if (m === 'hiss') {
      await this.act('p', m);
      fB.weak = true;
      this.say(`You fluff out your fur and hiss. ${this.Name} hesitates!`);
      await this.rest(m);
    } else {
      const mv = MOVES[m]!, n = this.moveName(m).toLowerCase();
      // A foe still stretched out from its lunge can't dodge a belly rake, and takes it hard.
      const open = m === 'bellyrake' && !!fB.lunged, hit = open || this.hits(S, F, mv.acc!, fB);
      await this.act('p', m, !hit);
      if (hit) {
        let d = this.dmg(mv.pow!, S, F, pB.weak), pre = '';
        if (open) { d = Math.round(d * 1.75); pre = 'Its belly is wide open! '; fB.lunged = false; }
        F.hp -= d; this.struck('f', m, d, open || HEAVY.has(m));
        this.say(`${pre}Your ${n} hits for ${d}!`);
      } else this.say(`${this.Name} dodges your ${n}!`);
      pB.weak = false; pB.lunged = m === 'pounce';
      await this.rest(m);
    }
    const allies = this.opt.ally ?? [];
    if (F.hp > 0 && allies.length && Math.random() < 0.45) {
      const a = allies[(Math.random() * allies.length) | 0]!, d = 3 + ((Math.random() * 4) | 0);
      fx.ally = { id: a, at: performance.now() };
      await wait(TIMING.ally!.hit);
      F.hp -= d; this.struck('f', 'bite', d);
      this.say(`${CATS[a]!.n} darts in and bites! (${d})`);
      await this.rest('ally');
    }
    if (F.hp <= 0) return this.finish(true);

    const fm = F.moves[(Math.random() * F.moves.length) | 0]!, mv = MOVES[fm]!, hit = !!mv.pow && this.hits(F, S, mv.acc!, pB);
    F.last = fm; fB.ev = false;
    await this.act('f', fm, !!mv.pow && !hit);
    // A lunge leaves the foe stretched out until you answer it (a belly rake punishes it).
    if (fm === 'pounce') fB.lunged = true;
    if (fm === 'hiss') { pB.weak = true; this.say(`${this.Name} arches and spits. You flinch: your next attack will be weaker.`); }
    else if (fm === 'taunt') this.say(`${this.Name} sneers: “Is that all, kittypet?”`);
    else if (hit) {
      const d = this.dmg(mv.pow!, F, S, fB.weak);
      S.hp -= d; this.struck('p', fm, d);
      this.say(`${this.Name} uses ${this.moveName(fm).toLowerCase()}! You take ${d}.`);
    } else this.say(`${this.Name}’s ${this.moveName(fm).toLowerCase()} misses${pB.ev ? ' as you twist away!' : '!'}`);
    fB.weak = false;
    await this.rest(fm);
    if (S.hp <= 0) return this.finish(false);
    this.lock = false;
    this.say(fB.lunged && S.moves.includes('bellyrake') ? `${this.Name} is still stretched out from that lunge. Its belly is exposed!` : 'Your move.');
  }

  private finish(win: boolean) {
    this.fx.over = { win, at: performance.now() };
    if (!win) { this.lost = true; this.lock = false; this.say('You are knocked off your paws...'); return; }
    this.say(`${this.Name} backs away. You win!`);
    setTimeout(async () => {
      store.set({ battle: null });
      S.hp = S.max;
      await gainXP(this.F.xp);
      this.done('win');
    }, 1700);
  }

  retry() {
    this.F.hp = this.F.max; S.hp = S.max; this.pB = {}; this.fB = {}; this.lost = false; this.lock = false;
    Object.assign(this.fx, { p: { act: null, react: null, flash: 0 }, f: { act: null, react: null, flash: 0 }, ally: null, over: null });
    this.say(`You shake out your fur and face ${this.name} again.`);
  }
  giveUp() { S.hp = S.max; store.set({ battle: null }); this.done('lose'); }
}

/** Fight a foe from data/combat.ts. Losing never stops the story: the caller gets 'lose' and carries on. */
export function battle(foeId: string, opt: BattleOpts = {}): Promise<Result> {
  if (store.auto) return gainXP(FOES[foeId]!.xp).then(() => 'win' as const);
  return new Promise((res) => store.set({ battle: new BattleSession(foeId, opt, res) }));
}
