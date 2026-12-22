// Plays the hunting game's rules with simple stand-in players, without drawing anything.
import { describe, expect, test } from 'vitest';
import { HuntSession, TEMPER } from '../src/game/hunt';
import { HUNT_SKILLS, type HuntSkill } from '../src/game/data/hunting';
import { learnSkill, nextSkill } from '../src/game/progress';
import { S, fresh, reset } from '../src/game/state';
import { store } from '../src/ui/store';
import type { PreyKind } from '../src/game/world';

const KINDS = Object.keys(TEMPER) as PreyKind[];
/** Play one hunt; `player` presses the buttons before each frame. */
function play(kind: PreyKind, tut: boolean, player: (s: HuntSession) => void, skills: HuntSkill[] = [], secs = 90) {
  let caught: boolean | null = null, chased = false, time = 0;
  const s = new HuntSession(kind, tut, (c) => { caught = c; }, skills);
  for (; time < secs && caught === null; time += 1 / 60) { player(s); s.tick(1 / 60); chased ||= s.phase === 'chase'; }
  return { caught: caught as boolean | null, chased, time, s };
}
const rate = (n: number, f: () => boolean | null) => Array.from({ length: n }, f).filter(Boolean).length / n;
/** Creeps while it feeds, freezes when its ears prick, and pounces once it's close. */
const careful = (s: HuntSession) => { s.holding = s.prey.mood === 'feed'; if (s.inReach && s.prey.mood === 'feed') s.pounce(); };

describe('hunting', () => {
  test.each(KINDS)('a careful hunter nearly always catches a %s, in reasonable time', (kind) => {
    const runs = Array.from({ length: 60 }, () => play(kind, false, careful));
    expect(runs.filter((r) => r.caught).length / runs.length).toBeGreaterThan(0.85);
    expect(Math.max(...runs.map((r) => r.time))).toBeLessThan(45);
  });
  test.each(KINDS)('walking straight at a %s scares it off', (kind) => {
    for (let i = 0; i < 60; i++) expect(play(kind, false, (s) => { s.holding = true; }).caught).toBe(false); // and it does end
  });
  test('a pounce from the start falls short', () => {
    const r = play('mouse', false, (s) => s.pounce());
    expect([r.caught, r.chased]).toEqual([false, false]);
  });
  test('tall grass hides a frozen cat, and a rabbit grows wary of one in the open', () => {
    const watch = (kind: 'grass' | 'leaves') => {
      const s = new HuntSession('rabbit', false, () => {});
      s.patches = [{ x0: 0, x1: 100, kind }];
      s.prey.mood = 'look';
      for (let i = 0; i < 40; i++) s.tick(1 / 60);
      return s.alarm;
    };
    expect(watch('grass')).toBe(0);
    expect(watch('leaves')).toBeGreaterThan(0);
  });
  test('a near miss starts a chase, which a well-timed pounce wins; birds just fly off', () => {
    const near = (kind: PreyKind, chase: (s: HuntSession) => void) => play(kind, false, (s) => {
      if (s.phase === 'stalk') { s.x = s.prey.x - 52; s.prey.mood = 'look'; s.pounce(); } else if (s.phase === 'chase') chase(s);
    });
    const good = near('rabbit', (s) => { if (s.inReach) s.pounce(); });
    expect([good.caught, good.chased]).toEqual([true, true]);
    expect(near('rabbit', (s) => { if (!s.inReach) s.pounce(); }).caught).toBe(false);
    expect(near('rabbit', () => {}).caught).toBe(false);
    expect(near('thrush', () => {}).chased).toBe(false);
  });
  test('the first hunt forgives a clumsy player who reacts half a second late', () => {
    const clumsy = () => { let seen = 0; return (s: HuntSession) => {
      seen = s.prey.mood === 'look' ? seen + 1 / 60 : 0;
      s.holding = seen < 0.5;
      if (s.gap < 38 && s.prey.mood === 'feed') s.pounce();
    }; };
    expect(rate(60, () => play('mouse', true, clumsy()).caught)).toBeGreaterThan(0.9);
  });
});

describe('hunting skills', () => {
  const ALL = HUNT_SKILLS.map((k) => k.id);
  /** A session with the cat standing on leaves the whole way. */
  const onLeaves = (skills: HuntSkill[]) => { const s = new HuntSession('rabbit', false, () => {}, skills); s.patches = [{ x0: 0, x1: 400, kind: 'leaves' }]; return s; };
  const walk = (s: HuntSession, secs: number) => { s.holding = true; for (let i = 0; i < secs * 60; i++) s.tick(1 / 60); return s; };
  /** Leap at once from `gap` away; then `then` plays on. */
  const leapFrom = (kind: PreyKind, gap: number, skills: HuntSkill[], then: (s: HuntSession) => void = () => {}) =>
    play(kind, false, (s) => { if (s.phase === 'stalk') { s.x = s.prey.x - gap; s.pounce(); } else then(s); }, skills);

  test('are learned one a hunt, in order, once you are an apprentice of high enough level', async () => {
    store.auto = true;
    reset({ ...fresh(), lvl: 9, step: 2 });
    expect(nextSkill()).toBeUndefined();
    S.step = 20;
    for (let i = 1; i <= ALL.length + 1; i++) { await learnSkill(); expect(S.skills).toEqual(ALL.slice(0, i)); }
    reset({ ...fresh(), lvl: 3, step: 20 });
    for (let i = 0; i < 4; i++) await learnSkill();
    expect(S.skills).toEqual(['crouch', 'wind']);
  });
  test('Hunter’s Crouch: dry leaves make no sound, but take longer', () => {
    const [loud, quiet] = [walk(onLeaves([]), 1), walk(onLeaves(['crouch']), 1)];
    expect(loud.alarm).toBeGreaterThan(0);
    expect(quiet.alarm).toBe(0);
    expect(quiet.gone).toBeLessThan(loud.gone);
  });
  test('Scent the Wind: a gust hides your pawsteps, and only skilled cats get gusts', () => {
    const gusty = onLeaves(['wind']); gusty.gusting = true;
    expect(walk(gusty, 1).alarm).toBe(0);
    let seen = false;
    play('mouse', false, (s) => { seen ||= s.gusting; careful(s); });
    expect(seen).toBe(false);
  });
  test('Long Leap: catches from where an ordinary pounce misses', () => {
    expect(leapFrom('mouse', 66, []).caught).toBe(false);
    expect(leapFrom('mouse', 66, ['longleap']).caught).toBe(true);
  });
  test('Quick Paws: one more try after a miss, even at a bird', () => {
    const grab = (s: HuntSession) => { if (s.phase === 'chase' && s.inReach) s.pounce(); };
    expect(leapFrom('thrush', 50, [], grab).caught).toBe(false);
    expect(leapFrom('thrush', 50, ['quickpaws'], grab).caught).toBe(true);
    // Missing every time still ends.
    expect(leapFrom('rabbit', 50, ['quickpaws'], (s) => { if (s.phase === 'chase' && !s.inReach) s.pounce(); }).caught).toBe(false);
  });
  test('Climb: a squirrel that gets away can be caught in its tree', () => {
    const scare = (skills: HuntSkill[]) => { let up = false; const r = play('squirrel', false, (s) => {
      s.holding = true; up ||= s.inTree;
      if (s.inTree && s.phase === 'chase' && s.inReach) s.pounce();
    }, skills); return [up, r.caught]; };
    expect(scare([])).toEqual([false, false]);
    expect(scare(['climb'])).toEqual([true, true]);
  });
  test.each(KINDS)('with every skill, a careful hunter still catches a %s, and a reckless one doesn’t', (kind) => {
    expect(rate(60, () => play(kind, false, careful, ALL).caught)).toBeGreaterThan(0.9);
    for (let i = 0; i < 60; i++) expect(play(kind, false, (s) => { s.holding = true; }, ALL).caught).toBe(false);
  });
});
