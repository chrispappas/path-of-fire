// The battle rules played through, and every moment of every move given a picture that exists.
import { beforeEach, expect, test } from 'vitest';
import { BattleSession, TIMING } from '../src/game/battle';
import { poseOf } from '../src/game/battleart';
import { FRAMES } from '../src/game/catart';
import { FOES, MOVES } from '../src/game/data/combat';
import { S, fresh, reset } from '../src/game/state';
import { setSpeed } from '../src/game/util';

beforeEach(() => { reset(fresh()); setSpeed(0); });

test('every foe can be fought to an end', async () => {
  for (const id of Object.keys(FOES)) {
    const b = new BattleSession(id, { ally: ['graypaw'] }, () => {});
    for (let i = 0; i < 200 && !b.fx.over; i++) await b.turn(['scratch', 'pounce', 'bellyrake', 'dodge', 'hiss'][i % 5]!);
    expect(b.fx.over, id).toBeTruthy();
    expect(b.fx.over!.win).toBe(b.F.hp <= 0);
    if (b.lost) { b.retry(); expect(b.fx.over).toBeNull(); expect(b.F.hp).toBe(b.F.max); }
  }
});

test('every move is animated, for both sides, however it lands', () => {
  for (const m of [...Object.keys(MOVES).filter((m) => m !== 'dodge'), 'herb']) {
    expect(TIMING[m], m).toBeTruthy();
    for (const who of ['p', 'f'] as const) for (const how of ['hurt', 'roll', 'evade'] as const) for (const win of [null, true, false]) {
      const b = new BattleSession('tigerclaw', {}, () => {});
      b.fx[who].act = { m, at: 1000 };
      b.fx[who === 'p' ? 'f' : 'p'].react = { how, by: m, d: 5, at: 1000 + TIMING[m]!.hit };
      if (win !== null) b.fx.over = { win, at: 2000 };
      for (let now = 990; now < 4000; now += 7) for (const side of ['p', 'f'] as const) {
        const p = poseOf(b, side, now);
        expect(Number.isInteger(p.i) && p.i >= 0 && p.i < FRAMES[p.act] && Number.isFinite(p.x) && p.y >= -0.001, `${m} ${who} ${how} at ${now}: ${JSON.stringify(p)}`).toBe(true);
      }
      expect(poseOf(b, who, 1010).act, m).not.toBe('guard');
    }
  }
  expect(S.hp).toBe(S.max);
});
