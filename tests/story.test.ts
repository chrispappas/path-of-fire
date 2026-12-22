// Plays book 1 from start to finish with every dialog, battle and hunt answered instantly.
import { beforeEach, describe, expect, test } from 'vitest';
import { findPath } from '../src/game/movement';
import { goal } from '../src/game/progress';
import { MAPS, SOLID, type MapId } from '../src/game/maps';
import { S, fresh, reset } from '../src/game/state';
import { book2 } from '../src/game/story/book2/ch1';
import { onEnter, onMarker, stalk } from '../src/game/story/scenes';
import { talk } from '../src/game/story/talk';
import { setSpeed, tp } from '../src/game/util';
import { EXITS, MARKERS, NPCS, npcList, syncPrey, world } from '../src/game/world';
import { here, stepIds } from '../src/game/story/steps';
import { store } from '../src/ui/store';

beforeEach(() => {
  setSpeed(0);
  store.auto = true;
  store.transcript = [];
  world.prey = [];
  reset(fresh());
});

/** Walk the whole story the way a player would, choosing answers with `pickChoice`. */
async function playBook1(pickChoice: (c: string[]) => number) {
  store.autoChoice = pickChoice;
  const at = (map: MapId) => { S.map = map; };
  await talk('smudge'); expect(S.step).toBe(1);
  await onMarker('woods'); expect(S.step).toBe(2);
  await stalk(world.prey[0]!); expect([S.step, S.map, S.name]).toEqual([11, 'camp', 'Firepaw']);
  for (const id of ['graypaw', 'ravenpaw', 'spottedleaf', 'tigerclaw', 'elders']) await talk(id);
  expect(S.step).toBe(12);
  await talk('lionheart'); expect(S.step).toBe(20);
  at('forest'); await talk('lionheart');
  for (const m of ['snake', 'sunning', 'tallpines', 'fourtrees', 'sandy']) await onMarker(m);
  expect(S.step).toBe(21);
  at('camp'); await talk('ravenpaw');
  if (S.step === 21) await talk('bluestar'); // the "tell Bluestar" branch
  expect(S.step).toBe(30);
  S.caught = 3; S.flags.carry = 3; await talk('elders'); expect(S.step).toBe(31);
  at('forest'); await onMarker('tallpines'); expect([S.step, S.map]).toEqual([32, 'camp']);
  await talk('spottedleaf'); S.flags.ygPrey = 1; await talk('yellowfang'); expect(S.step).toBe(40);
  await talk('graypaw'); expect(S.step).toBe(41);
  at('forest'); await onMarker('fourtrees'); expect(S.step).toBe(41);
  at('moor'); await onMarker('barn'); expect(S.step).toBe(41);
  at('highstones'); await onMarker('moonstone'); expect([S.step, S.map]).toEqual([42, 'forest']);
  at('camp'); await onEnter(); expect(S.step).toBe(50);
  at('forest'); await onMarker('shadowborder'); expect([S.step, S.map]).toEqual([70, 'camp']);
  await talk('bluestar');
  expect([S.step, S.name, S.flags.graystripe]).toEqual([80, 'Fireheart', 1]);
  expect(S.moves).toEqual(expect.arrayContaining(['pounce', 'hiss', 'bellyrake']));
}

describe('book 1', () => {
  test('plays through taking the first answer every time', async () => {
    await playBook1(() => 0);
    expect(S.flags.told).toBe('blue');
    const at = store.transcript.indexOf('* ember');
    expect(store.transcript[at + 1]).toContain('Firepaw'); // the interlude leads into the naming
  });
  test('plays through taking the last answer every time', async () => {
    await playBook1((c) => c.length - 1);
    expect(S.flags.told).toBe('gray');
  });
});

describe('book 2', () => {
  test('chapter 1: new apprentices', async () => {
    store.autoChoice = () => 0;
    await book2(); expect([S.step, S.map]).toEqual([100, 'camp']);
    await talk('bluestar'); expect(S.step).toBe(101);
    S.map = 'forest'; await onMarker('sandy'); expect(S.step).toBe(102);
    expect(world.prey.length).toBe(1);
    await stalk(world.prey[0]!); expect(S.step).toBe(103);
    S.map = 'camp'; await talk('bluestar'); expect(S.step).toBe(110);
  });
  test('chapter 2: bringing WindClan home', async () => {
    store.autoChoice = (c) => c.length - 1; // the fighting answers
    S.step = 110; S.name = 'Fireheart'; S.map = 'moor';
    await onEnter(); expect(S.step).toBe(111);
    await onMarker('windcamp'); expect(S.step).toBe(112);
    await onMarker('tunnel'); expect(S.step).toBe(113);
    expect(goal()?.map).toBe('moor'); // the guide points at prey on the moor, not back in the forest
    expect(world.prey.length).toBe(1);
    await stalk(world.prey[0]!); expect(S.step).toBe(114);
    await onMarker('windcamp'); expect(S.step).toBe(115);
    S.map = 'camp'; await talk('bluestar'); expect(S.step).toBe(120);
  });
  test('chapter 3: the river', async () => {
    store.autoChoice = () => 0;
    S.step = 120; S.name = 'Fireheart'; S.map = 'forest';
    await onMarker('sunning'); expect(S.step).toBe(121);
    S.map = 'camp'; await onEnter(); expect(S.step).toBe(122);
    expect(npcList('camp').some((n) => n.id === 'graypaw')).toBe(false); // missing from camp
    expect(npcList('forest').some((n) => n.id === 'graypaw')).toBe(true); // at the river
    S.map = 'forest'; await onMarker('sunning'); expect([S.step, S.flags.gsSecret]).toEqual([123, 'kept']);
    await stalk(world.prey[0]!); await stalk(world.prey[0]!); expect(S.flags.gsPrey).toBe(2);
    S.map = 'camp'; await talk('tigerclaw'); expect(S.step).toBe(124);
    await talk('graypaw'); expect(S.step).toBe(130);
  });
  test('chapter 4: leaf-bare', async () => {
    store.autoChoice = () => 0;
    S.step = 130; S.name = 'Fireheart'; S.map = 'forest'; syncPrey();
    for (let i = 0; i < 3; i++) await stalk(world.prey[0]!);
    expect(S.step).toBe(131);
    S.map = 'camp'; await talk('frostfur'); expect(S.step).toBe(132);
    await talk('bluestar'); expect(S.step).toBe(133);
    S.map = 'forest'; await onMarker('fourtrees'); expect(S.step).toBe(134);
    S.map = 'camp'; await onEnter(); expect(S.step).toBe(140);
  });
  test('chapter 5: the attack on WindClan', async () => {
    store.autoChoice = () => 0;
    S.step = 140; S.name = 'Fireheart'; S.map = 'camp';
    await talk('onewhisker'); expect(S.step).toBe(141);
    S.map = 'moor'; await onMarker('windcamp'); expect(S.step).toBe(142);
    S.map = 'camp'; await talk('bluestar'); expect(S.step).toBe(143);
    await talk('graypaw'); expect(S.step).toBe(150);
  });
  test('chapter 6: Tigerclaw\'s plot', async () => {
    store.autoChoice = () => 0;
    S.step = 150; S.name = 'Fireheart'; S.map = 'camp';
    await talk('bluestar'); expect(S.step).toBe(151);
    S.map = 'forest'; await onMarker('shadowborder'); expect(S.step).toBe(152);
    S.map = 'camp'; await talk('cinderpaw'); expect(S.step).toBe(153);
    await talk('bluestar'); expect(S.step).toBe(154);
  });
  test('book 3 chapter 1: Silverstream', async () => {
    store.autoChoice = () => 0;
    S.step = 200; S.name = 'Fireheart'; S.map = 'camp';
    await talk('graypaw'); expect(S.step).toBe(201);
    S.map = 'forest'; await onMarker('sunning'); expect(S.step).toBe(202);
    S.map = 'camp'; await talk('bluestar'); expect(S.step).toBe(203);
    S.map = 'forest'; await onMarker('sunning'); expect(S.step).toBe(210);
  });
  test('book 3 chapter 2: Graystripe\'s choice', async () => {
    store.autoChoice = () => 0;
    S.step = 210; S.name = 'Fireheart'; S.map = 'camp';
    await talk('bluestar'); expect(S.step).toBe(211);
    await talk('graypaw'); expect(S.step).toBe(212);
    S.map = 'forest'; await onMarker('sunning'); expect(S.step).toBe(213);
    S.map = 'camp'; await onEnter(); expect(S.step).toBe(220);
    expect(npcList('camp').some((n) => n.id === 'graypaw')).toBe(false); // he lives in RiverClan now
  });
  test('book 3 chapter 3: Ravenpaw\'s story', async () => {
    store.autoChoice = () => 0;
    S.step = 220; S.name = 'Fireheart'; S.map = 'camp';
    await talk('bluestar'); expect(S.step).toBe(221);
    S.map = 'moor'; await onMarker('barn'); expect(S.step).toBe(222);
    S.map = 'camp'; await talk('bluestar'); expect(S.step).toBe(230);
  });
  test('book 3 chapter 4: Mothermouth', async () => {
    store.autoChoice = () => 0;
    S.step = 230; S.name = 'Fireheart'; S.map = 'camp';
    await talk('bluestar'); expect(S.step).toBe(231);
    S.map = 'highstones'; await onMarker('moonstone'); expect(S.step).toBe(232);
    S.map = 'camp'; await onEnter(); expect(S.step).toBe(240);
  });
  test('book 3 chapter 5: Tigerclaw\'s attack', async () => {
    store.autoChoice = () => 0;
    S.step = 240; S.name = 'Fireheart'; S.map = 'forest';
    await onMarker('sandy'); expect(S.step).toBe(241);
    S.map = 'camp'; await onEnter(); expect(S.step).toBe(242);
    await talk('bluestar'); expect(S.step).toBe(243);
    await talk('bluestar'); expect(S.step).toBe(244);
  });
  test('book 4 chapter 1: the new deputy', async () => {
    store.autoChoice = () => 0;
    S.step = 300; S.name = 'Fireheart'; S.map = 'camp';
    for (const id of ['whitestorm', 'sandpaw', 'dustpaw']) await talk(id);
    expect(S.step).toBe(301);
    S.map = 'garden'; await onMarker('fence'); expect(S.step).toBe(302);
    S.map = 'camp'; await onEnter(); expect(S.step).toBe(303);
    await talk('bluestar'); expect(S.step).toBe(310);
  });
  test('book 4 chapters 2-5', async () => {
    store.autoChoice = () => 0;
    S.step = 310; S.name = 'Fireheart'; S.map = 'camp';
    await talk('bluestar'); expect(S.step).toBe(311);
    S.map = 'forest'; syncPrey(); await stalk(world.prey[0]!); expect(S.step).toBe(312);
    expect(npcList('camp').some((n) => n.id === 'cloudkit')).toBe(false);
    S.map = 'garden'; await onMarker('fence'); expect(S.step).toBe(313);
    S.map = 'camp'; await talk('bluestar'); expect(S.step).toBe(320);
    await talk('bluestar'); expect(S.step).toBe(321);
    S.map = 'forest'; await onMarker('snake'); expect(S.step).toBe(322);
    S.map = 'camp'; await talk('bluestar'); expect(S.step).toBe(330);
    S.map = 'forest'; await onMarker('sunning'); expect(S.step).toBe(331);
    S.map = 'camp'; await onEnter(); expect(S.step).toBe(332);
    S.map = 'forest'; await onMarker('sunning'); expect(S.step).toBe(333);
    S.map = 'camp'; await onEnter(); expect(S.step).toBe(334);
    expect(npcList('camp').some((n) => n.id === 'yellowfang')).toBe(false);
    S.map = 'forest'; await onMarker('sunning'); expect(S.step).toBe(340);
    await onMarker('fourtrees'); expect(S.step).toBe(341);
    S.map = 'camp'; await onEnter(); expect(S.step).toBe(342);
  });
  test('book 5: a dangerous path', async () => {
    store.autoChoice = () => 0;
    S.step = 400; S.name = 'Fireheart'; S.map = 'camp';
    await talk('sandpaw'); expect(S.step).toBe(401);
    S.map = 'garden'; await talk('cloudkit'); expect(S.step).toBe(402);
    S.map = 'camp'; await onEnter(); expect(S.step).toBe(410);
    expect(npcList('camp').some((n) => n.id === 'cloudkit')).toBe(true);
    S.map = 'forest'; await onMarker('snake'); expect(S.step).toBe(412);
    S.map = 'camp'; await talk('bluestar'); expect(S.step).toBe(420);
    S.map = 'forest'; await onMarker('fourtrees'); expect(S.step).toBe(421);
    S.map = 'camp'; await onEnter(); expect(S.step).toBe(430);
    await talk('bluestar'); expect(S.step).toBe(431);
    S.map = 'forest'; await onMarker('snake'); expect(S.step).toBe(433);
    await talk('bluestar'); expect(S.step).toBe(434);
    S.map = 'camp'; await onEnter(); expect(S.step).toBe(435);
  });
  test('book 6: the darkest hour', async () => {
    store.autoChoice = () => 0;
    S.step = 500; S.name = 'Fireheart'; S.map = 'camp';
    await talk('cinderpaw'); expect(S.step).toBe(501);
    S.map = 'highstones'; await onMarker('moonstone'); expect(S.step).toBe(502);
    expect(S.name).toBe('Firestar');
    S.map = 'camp'; await onEnter(); expect(S.step).toBe(510);
    S.map = 'forest'; await onMarker('sunning'); expect(S.step).toBe(511);
    S.map = 'camp'; await onEnter(); expect(S.step).toBe(520);
    expect(npcList('camp').some((n) => n.id === 'graypaw')).toBe(true);
    S.map = 'forest'; await onMarker('fourtrees'); expect(S.step).toBe(521);
    S.map = 'camp'; await onEnter(); expect(S.step).toBe(530);
    S.map = 'forest'; await onMarker('fourtrees'); expect(S.step).toBe(531);
    S.map = 'camp'; await onEnter(); expect(S.step).toBe(540);
    S.map = 'forest'; await onMarker('fourtrees'); expect(S.step).toBe(541);
    S.map = 'camp'; await onEnter(); expect(S.step).toBe(542);
  });
});

describe('maps', () => {
  const spawn: Record<MapId, [number, number]> = { garden: [8, 7], forest: [32, 25], camp: [15, 18], moor: [2, 17], highstones: [12, 27] };
  test('every place and every cat can be walked to', () => {
    for (const map of Object.keys(MAPS) as MapId[]) {
      const [sx, sy] = spawn[map];
      const cats = [...NPCS, ...stepIds().flatMap((s) => (here(s).cats ?? []).filter((c) => !c.far))];
      const seats = stepIds().flatMap((s) => (map === 'camp' ? Object.values(here(s).sit ?? {}) : []));
      const targets = [...MARKERS[map].map((m) => [m.x, m.y]), ...seats, ...cats.filter((n) => n.map === map && typeof n.p !== 'function').map((n) => n.p as [number, number])];
      for (const [x, y] of targets) expect(findPath(map, sx, sy, Math.floor(x!), Math.floor(y!)), `${map} ${x},${y}`).not.toBeNull();
    }
    expect(tp(0, 0)).toEqual([8, 8]);
  });
  // findPath settles for the nearest open spot, so also check the tiles themselves aren't inside a wall, a tree or a den.
  test('every place, cat and way between maps is on open ground', () => {
    const spots: [string, MapId, number, number][] = [], cats: typeof spots = [];
    for (const map of Object.keys(MAPS) as MapId[]) for (const m of MARKERS[map]) spots.push([m.id, map, m.x, m.y]);
    for (const e of EXITS) spots.push([`exit to ${e.to}`, e.from, ...e.mark], [`arriving from ${e.from}`, e.to, ...e.at]);
    for (const step of stepIds()) {
      S.step = step; // some cats' spots depend on the step
      for (const n of [...NPCS, ...(here().cats ?? []).filter((c) => !c.far)]) cats.push([n.id, n.map, ...(typeof n.p === 'function' ? n.p() : n.p)]);
      for (const [id, [x, y]] of Object.entries(here().sit ?? {})) cats.push([`${id}'s seat`, 'camp', x, y]);
    }
    const tile = (map: MapId, x: number, y: number) => MAPS[map].get(Math.floor(x), Math.floor(y));
    const bad = [
      ...spots.filter(([, map, x, y]) => SOLID.has(tile(map, x, y))),
      ...cats.filter(([, map, x, y]) => SOLID.has(tile(map, x, y)) && !'hg'.includes(tile(map, x, y))), // leaders stand on the Highrock and the Great Rock
    ].map(([id, map, x, y]) => `${id}: ${map} ${x},${y} is ${tile(map, x, y)}`);
    expect([...new Set(bad)]).toEqual([]);
  });
});
