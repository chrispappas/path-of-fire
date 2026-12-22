// Plays the hunting game's rules with simple stand-in players, without drawing anything.
import { describe, expect, test } from 'vitest';
import { HuntSession, TEMPER } from '../src/game/hunt';
import type { PreyKind } from '../src/game/world';

const KINDS = Object.keys(TEMPER) as PreyKind[];
/** Play one hunt; `player` presses the buttons before each frame. */
function play(kind: PreyKind, tut: boolean, player: (s: HuntSession) => void, secs = 90) {
  let caught: boolean | null = null, chased = false, time = 0;
  const s = new HuntSession(kind, tut, (c) => { caught = c; });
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
    expect(rate(60, () => play(kind, false, (s) => { s.holding = true; }).caught)).toBe(0);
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
