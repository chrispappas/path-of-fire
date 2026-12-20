// What lives on each map: named places, camp dens, where each cat stands at each story step, prey.
import { MAPS, type MapId } from './maps';
import { S } from './state';
import { T, tp } from './util';
import { GROOM_STEP_MS, groomFrame } from './sprites';
import { here } from './story/steps';

export interface Marker { id: string; name: string; x: number; y: number; r: number }
export const MARKERS: Record<MapId, Marker[]> = {
  forest: [
    { id: 'sandy', name: 'Sandy Hollow', x: 30, y: 34, r: 3 }, { id: 'snake', name: 'Snakerocks', x: 14, y: 9, r: 4 },
    { id: 'sunning', name: 'Sunningrocks', x: 53, y: 22, r: 4 }, { id: 'gorge', name: 'The gorge', x: 55, y: 6, r: 2.5 }, { id: 'tallpines', name: 'Tallpines', x: 13, y: 37, r: 3 },
    { id: 'fourtrees', name: 'Fourtrees', x: 36, y: 7, r: 3 }, { id: 'shadowborder', name: 'ShadowClan border', x: 20, y: 42, r: 3 },
    { id: 'campgate', name: 'ThunderClan camp', x: 32, y: 24, r: 1.5 },
  ],
  garden: [{ id: 'woods', name: 'The woods', x: 16, y: 11, r: 2 }, { id: 'fence', name: 'The garden fence', x: 12, y: 11, r: 2 }],
  camp: [],
  highstones: [{ id: 'moonstone', name: 'The Moonstone', x: 12, y: 7, r: 2.5 }],
  moor: [
    { id: 'windcamp', name: 'WindClan’s old camp', x: 16, y: 14, r: 3 },
    { id: 'tunnel', name: 'The Thunderpath tunnel', x: 41, y: 24, r: 2.5 },
    { id: 'barn', name: 'Barley’s barn', x: 51, y: 19, r: 2.5 },
  ],
};

/** Ways off each map: stepping into a tile rectangle (x0..x1, y0..y1) takes you to another map. `mark` is where the guide arrow points. */
export interface Exit { /** A secret way: usable only once the story has shown it to you (S.flags.backway). */ secret?: boolean; from: MapId; to: MapId; x0: number; y0: number; x1: number; y1: number; at: [number, number]; mark: [number, number]; back: [number, number] }
export const EXITS: Exit[] = [
  { from: 'garden', to: 'forest', x0: 33, y0: 0, x1: 99, y1: 99, at: [1.6, 20], mark: [33, 11], back: [-10, 0] },
  { from: 'forest', to: 'garden', x0: -9, y0: 0, x1: 0, y1: 99, at: [32, 11], mark: [0, 20], back: [10, 0] },
  { from: 'forest', to: 'camp', x0: 31, y0: 18, x1: 33, y1: 20, at: [15, 18], mark: [32, 20], back: [0, 10] },
  { from: 'forest', to: 'moor', x0: 34, y0: -9, x1: 38, y1: 0, at: [1.6, 17], mark: [36, 0], back: [0, 10] },
  { from: 'camp', to: 'forest', x0: 0, y0: 20, x1: 99, y1: 99, at: [32, 25], mark: [15, 21], back: [0, -10] },
  // The back way out, through the ferns behind the nursery and past the dirtplace; it comes out above the ravine, east of the camp.
  { secret: true, from: 'camp', to: 'forest', x0: 29, y0: 5, x1: 99, y1: 8, at: [38, 19], mark: [29, 6], back: [-10, 0] },
  // ...and back in the same way, through a shadowy gap in the undergrowth above the ravine, into the dirtplace.
  { secret: true, from: 'forest', to: 'camp', x0: 37, y0: 17, x1: 37, y1: 17, at: [27, 7], mark: [37, 17], back: [10, 10] },
  { from: 'moor', to: 'highstones', x0: 27, y0: -9, x1: 31, y1: 0, at: [12, 27.4], mark: [29, 0], back: [0, 10] },
  { from: 'highstones', to: 'moor', x0: 0, y0: 29, x1: 99, y1: 99, at: [29, 1.6], mark: [12, 29], back: [0, -10] },
  { from: 'moor', to: 'forest', x0: -9, y0: 0, x1: 0, y1: 99, at: [36, 1.6], mark: [0, 17], back: [10, 0] },
];
/** The exit to take from `from` toward `to`, through other maps if needed. */
export function exitToward(from: MapId, to: MapId): Exit | null {
  const first = new Map<MapId, Exit>(), queue: MapId[] = [from];
  while (queue.length) {
    const m = queue.shift()!;
    // The guide never sends you the secret way: Clan cats use the main entrance.
    for (const e of EXITS.filter((x) => !x.secret && x.from === m && x.to !== from && !first.has(x.to))) {
      first.set(e.to, m === from ? e : first.get(m)!);
      queue.push(e.to);
    }
  }
  return first.get(to) ?? null;
}

export interface Den { n: string; x: number; y: number; d: string; lore?: string }
export const DENS: Den[] = [
  { n: 'Warriors’ den', x: 20, y: 6.4, d: 'A thornbush with branches that sweep the ground, a few paces from the Highrock. The senior warriors sleep in the warm middle; the youngest get the drafty edge.' },
  { n: 'Elders’ den', x: 5, y: 7.4, d: 'Lush grass under the tangled branches of a fallen tree, reached through a maze of twigs. It smells of old fur and good stories.' },
  { n: 'Prisoner’s nest', x: 8.5, y: 7.4, d: 'At the root end of the fallen tree, far from the elders’ ears but in plain sight of the warriors’ den.' },
  { n: 'Nursery', x: 23.5, y: 8, d: 'A bramble bush so thick it looks like nothing could get in. One small gap leads inside, where the queens raise their kits.' },
  { n: 'Apprentices’ den', x: 8.5, y: 16, d: 'A clump of ferns in the corner, with a mossy stump out front where apprentices share their prey. Crowded, and full of snoring.' },
  { n: 'Medicine den', x: 26, y: 11, d: 'Through a tunnel of ferns, a quiet grassy clearing with a little pool, and a big rock split down the middle where the herbs are kept. It smells of marigold and mint.' },
  { n: 'Highrock', x: 15, y: 3.5, d: 'The great rock from which the leader speaks to the Clan.', lore: 'highrock' },
  { n: 'Leader’s den', x: 16, y: 4.6, d: 'Bluestar’s den: a hollow in a crack at the foot of the Highrock, its entrance curtained with trailing lichen.' },
  { n: 'Dirtplace', x: 27.5, y: 6.5, d: 'A sandy patch behind the nursery, fenced in by nettles. Beyond it, a wall of ferns: the easiest way to slip out of camp unseen.' },
  { n: 'Fresh-kill pile', x: 12, y: 12, d: 'Prey caught for the Clan. Elders and queens eat first.', lore: 'freshkill' },
];

export interface NpcDef { id: string; map: MapId; p: [number, number] | (() => [number, number]); when: () => boolean; /** Held in this pose (e.g. lying still). */ pose?: Npc['pose'] }
const s = () => S.step;
const onHighrock = () => s() === 10 || s() === 70;
export const NPCS: NpcDef[] = [
  // Tallpines (step 31): Yellowfang is there before you arrive; the patrol appears partway through the scene.
  { id: 'smudge', map: 'garden', p: [10, 16], when: () => s() < 10 },
  { id: 'graypaw', map: 'garden', p: [25, 10], when: () => !!S.flags.gpMet && s() < 10 },
  { id: 'bluestar', map: 'garden', p: [27, 12], when: () => !!S.flags.bsMet && s() < 10 },
  { id: 'lionheart', map: 'garden', p: [27, 9], when: () => !!S.flags.bsMet && s() < 10 },
  // Usually sitting in her den, the crack under the Highrock; standing on its ledge to speak to the Clan (10, 70).
  { id: 'bluestar', map: 'camp', p: () => (onHighrock() ? [15, 4] : [15.45, 4.25]), when: () => s() < 433 }, // dies at the gorge at 433
  { id: 'lionheart', map: 'camp', p: [11, 8], when: () => s() !== 20 && s() < 40 }, // killed by ShadowClan at the end of 32
  { id: 'tigerclaw', map: 'camp', p: [19, 9], when: () => s() < 243 }, // exiled at 243
  { id: 'graypaw', map: 'camp', p: [10, 13], when: () => s() >= 512 }, // home from RiverClan in book 6
  { id: 'graypaw', map: 'camp', p: [10, 13], when: () => s() < 213 && ((s() !== 41 && s() !== 20 && s() < 50) || s() > 70 || !!S.flags.vigil) }, // from 213 he lives in RiverClan
  { id: 'ravenpaw', map: 'camp', p: [12, 15], when: () => s() < 41 },
  { id: 'spottedleaf', map: 'camp', p: [24, 11], when: () => s() < 42 || !!S.flags.ghost },
  { id: 'yellowfang', map: 'camp', p: () => (s() >= 70 ? [24, 11] : [9, 8]), when: () => (s() >= 32 && s() < 42) || (s() >= 70 && s() < 333) }, // a prisoner by the fallen tree at first; lost in the fire at 333
  { id: 'elders', map: 'camp', p: [6, 9], when: () => true },
  { id: 'halftail', map: 'camp', p: [4, 10], when: () => true },
  { id: 'oneeye', map: 'camp', p: [7, 10], when: () => true },
  { id: 'longtail', map: 'camp', p: [19, 14], when: () => true },
  { id: 'whitestorm', map: 'camp', p: [21, 8], when: () => true },
  { id: 'sandpaw', map: 'camp', p: [16, 15], when: () => true },
  { id: 'dustpaw', map: 'camp', p: [18, 17], when: () => true },
  { id: 'frostfur', map: 'camp', p: [20, 17], when: () => true },
  { id: 'cloudkit', map: 'camp', p: () => (s() >= 402 ? [9, 17] : [22, 10]), when: () => (s() >= 303 && s() < 312) || s() >= 402 }, // carried off by Twolegs at 312, home at 402
  { id: 'brindleface', map: 'camp', p: [22, 9], when: () => s() >= 303 && s() < 410 },
  // Book 2: the new apprentices.
  { id: 'cinderpaw', map: 'camp', p: () => (s() >= 152 ? [24, 11] : [11, 17]), when: () => s() >= 100 }, // in the medicine den once she trains there
  { id: 'brackenpaw', map: 'camp', p: [12, 18], when: () => s() >= 100 },
];
export interface Npc { id: string; x: number; y: number; walking?: boolean; left?: boolean; ghost?: boolean; pose?: 'stand' | 'stretch' | 'arch' | RestPose | Act; /** Animation frame, for grooming poses. */ frame?: number }
type RestPose = 'stand' | 'sit' | 'loaf' | 'side' | 'sphinx';
/** Little things a resting cat does now and then: lick a paw and wash, or (sitting) curl its tail up and drop it. */
type Act = 'standlick' | 'sitlick' | 'sittail';
const ACT_STEPS: Record<Act, number> = { standlick: 20, sitlick: 32, sittail: 8 };
/** How a cat settles while it waits. Elders mostly loaf and doze on their sides; the rest mostly sit. */
const restPose = (id: string): RestPose => {
  const r = Math.random();
  if (ELDERS.has(id)) return r < 0.35 ? 'side' : r < 0.7 ? 'loaf' : r < 0.85 ? 'sphinx' : 'sit';
  return r < 0.4 ? 'sit' : r < 0.55 ? 'loaf' : r < 0.7 ? 'sphinx' : r < 0.8 ? 'side' : 'stand';
};
const ELDERS = new Set(['elders', 'halftail', 'oneeye']);
/** Where the camera looks while a cat is speaking; null follows the player. */
export const camFocus = { at: null as { x: number; y: number } | null };
/** Scenes can move cats by hand: a pixel position that overrides where a cat normally stands. */
export const scripted = new Map<string, { x: number; y: number; walking: boolean; left: boolean; pose?: Npc['pose']; ghost?: boolean }>();
/** Where a cat stands on a map right now (the entry whose `when` holds), in pixels. */
export function npcHome(id: string, map: MapId = S.map): [number, number] | null {
  const n = present(map).find((c) => c.id === id);
  return n ? tp(...(typeof n.p === 'function' ? n.p() : n.p)) : null;
}

/** Every cat that may stand on a map now: its usual spots, plus the current step's scene cats, minus cats walking behind you. */
function present(map: MapId): NpcDef[] {
  const st = here(), trailing = new Set((st.followers?.(map) ?? []).map(([id]) => id)), away = new Set(st.away ?? []);
  const extra = (st.cats ?? []).filter((c) => c.map === map && (c.when?.() ?? true)).map((c) => ({ ...c, when: () => true }));
  // A scene cat replaces that cat's usual spot on the same map.
  const base = NPCS.filter((n) => n.map === map && n.when() && !away.has(n.id) && !extra.some((e) => e.id === n.id));
  return [...base, ...extra].filter((n) => !trailing.has(n.id));
}

export function npcList(map: MapId = S.map): Npc[] {
  return present(map).map((n) => {
    const o = scripted.get(n.id);
    if (o) return { id: n.id, x: o.x, y: o.y, walking: o.walking, left: o.left, pose: o.pose ?? 'stand', ghost: o.ghost };
    if (n.pose) { const [x, y] = tp(...(typeof n.p === 'function' ? n.p() : n.p)); return { id: n.id, x, y, pose: n.pose }; }
    const seat = here().sit?.[n.id];
    if (seat) { const [x, y] = tp(seat[0], seat[1]); return { id: n.id, x, y, pose: 'sit' as const }; }
    const [x, y] = tp(...(typeof n.p === 'function' ? n.p() : n.p));
    const t = map === 'camp' && tenseNow() ? tense.get(n.id) : undefined;
    if (t) { const [x, y] = tp(...(typeof n.p === 'function' ? n.p() : n.p)); return { id: n.id, x, y, pose: t.pose }; }
    // Bluestar keeps still: standing on the Highrock, or sitting in her den. She doesn't wander or lie about.
    if (n.id === 'bluestar' && map === 'camp') return { id: n.id, x, y, pose: onHighrock() ? 'stand' as const : 'sit' as const, left: true };
    const w = map === 'camp' ? wander.get(n.id) : undefined;
    const act = w && !w.walking && w.act ? w.act : null;
    if (act) return { id: n.id, x: x + w!.ox, y: y + w!.oy, left: w!.left, pose: act.pose, frame: groomFrame(act.pose, performance.now() - act.t0) };
    return { id: n.id, x: x + (w?.ox ?? 0), y: y + (w?.oy ?? 0), walking: !!w?.walking, left: w?.left, pose: !w || w.walking ? 'stand' : w.stretch > 0 ? 'stretch' : w.pose };
  });
}

/** The night Spottedleaf is found (step 42): the Clan stands on edge, bristling now and then, sitting only briefly. */
const tenseNow = () => !!here().tense && S.map === 'camp';
const tense = new Map<string, { pose: 'stand' | 'arch' | 'sit'; left: number }>();
export function tenseTick(dt: number) {
  if (!tenseNow()) return;
  for (const n of NPCS) {
    if (n.map !== 'camp' || !n.when()) continue;
    let t = tense.get(n.id);
    if (!t) tense.set(n.id, (t = { pose: 'stand', left: Math.random() * 3 }));
    t.left -= dt;
    if (t.left > 0) continue;
    // After bristling or sitting, always stand again for a while.
    if (t.pose !== 'stand') { t.pose = 'stand'; t.left = 2 + Math.random() * 3; continue; }
    const r = Math.random();
    if (r < 0.55) { t.pose = 'arch'; t.left = 0.8 + Math.random() * 0.8; }
    else if (r < 0.8) { t.pose = 'sit'; t.left = 1 + Math.random() * 1.2; }
    else t.left = 1 + Math.random() * 2;
  }
}

/** Camp cats pad about near their spot: offsets from home, in pixels. shouldStretch is decided when a rest begins. */
interface Wander { ox: number; oy: number; tx: number; ty: number; wait: number; walking: boolean; left?: boolean; pose: RestPose; stretch: number; shouldStretch: boolean; act?: { pose: Act; t0: number; left: number } }
const wander = new Map<string, Wander>();
const ROAM = 14, PACE = 12;
// Rests, in seconds. Only a long, settled rest (sitting or loafing) can end in a stretch.
const MIN_REST = 1.5, MAX_REST = 9;
const LONG_REST = 6;
const LONG_REST_STRETCH_PROB = 0.35;
const STRETCH_SECS = 0.9;

/** Start a rest: how long, how the cat settles, and whether it will stretch when it gets up. */
function rest(w: Wander, id: string, len = MIN_REST + Math.random() * (MAX_REST - MIN_REST)) {
  w.wait = len; w.walking = false; w.pose = restPose(id);
  w.shouldStretch = w.pose !== 'stand' && len >= LONG_REST && Math.random() < LONG_REST_STRETCH_PROB;
}

/** Move the camp cats a little. `free(x, y)` says whether a spot is walkable and clear of the player. */
export function wanderTick(dt: number, free: (x: number, y: number) => boolean) {
  if (S.map !== 'camp') return;
  for (const n of NPCS) {
    if (n.map !== 'camp' || !n.when() || n.id === 'bluestar') continue;
    let w = wander.get(n.id);
    if (!w) {
      wander.set(n.id, (w = { ox: 0, oy: 0, tx: (Math.random() - 0.5) * ROAM, ty: (Math.random() - 0.5) * ROAM * 0.6, wait: 0, walking: false, pose: 'stand', stretch: 0, shouldStretch: false }));
      rest(w, n.id, Math.random() * MAX_REST); // stagger the first rests so cats don't all move at once
    }
    if (w.wait > 0) {
      w.wait -= dt; w.walking = false;
      // Now and then, a cat sitting or standing still grooms, or a sitting cat flicks its tail up.
      if (w.act && (w.act.left -= dt) <= 0) w.act = undefined;
      if (!w.act && (w.pose === 'sit' || w.pose === 'stand') && w.wait > 2 && Math.random() < dt * 0.12) {
        const pose: Act = w.pose === 'stand' ? 'standlick' : Math.random() < 0.5 ? 'sittail' : 'sitlick';
        const secs = (ACT_STEPS[pose] * GROOM_STEP_MS) / 1000;
        w.act = { pose, t0: performance.now(), left: secs };
        w.wait = Math.max(w.wait, secs + 0.5);
      }
      // Settled cats stretch for a moment before getting up.
      if (w.wait <= 0) w.act = undefined;
      if (w.wait <= 0 && w.pose !== 'stand') { w.pose = 'stand'; w.stretch = w.shouldStretch ? STRETCH_SECS : 0; }
      continue;
    }
    if (w.stretch > 0) { w.stretch -= dt; continue; }
    const [hx, hy] = tp(...(typeof n.p === 'function' ? n.p() : n.p));
    const dx = w.tx - w.ox, dy = w.ty - w.oy, d = Math.hypot(dx, dy), step = PACE * dt;
    if (d <= step) {
      // Arrived: sit a while, then pick a new spot near home.
      w.ox = w.tx; w.oy = w.ty; rest(w, n.id);
      const a = Math.random() * Math.PI * 2, r = Math.random() * ROAM;
      w.tx = Math.cos(a) * r; w.ty = Math.sin(a) * r * 0.6;
      if (!free(hx + w.tx, hy + w.ty)) { w.tx = w.ox; w.ty = w.oy; }
      continue;
    }
    const nx = w.ox + (dx / d) * step, ny = w.oy + (dy / d) * step;
    if (!free(hx + nx, hy + ny)) { w.tx = w.ox; w.ty = w.oy; w.wait = 1; continue; }
    w.ox = nx; w.oy = ny; w.walking = true; w.left = dx < 0;
  }
}

export const PREY = {
  mouse: { n: 'mouse', c: '#8a6a4a' }, vole: { n: 'vole', c: '#6a5038' },
  squirrel: { n: 'squirrel', c: '#b0582a' }, thrush: { n: 'thrush', c: '#9a7a54' },
  rabbit: { n: 'rabbit', c: '#a08a70' }, blackbird: { n: 'blackbird', c: '#2a2622' },
} as const;
export type PreyKind = keyof typeof PREY;
export interface Prey { map: MapId; kind: PreyKind; x: number; y: number; t: number }
/** Dogs on screen in a scene (not saved). The first one with `lead` is the pack leader. */
export interface Dog { x: number; y: number; left: boolean; running: boolean; lead?: boolean }
/** Herbs growing wild that you can pick (not saved: new ones sprout each time you come back). */
export interface Herb { map: MapId; name: string; x: number; y: number }
export const HERBS = ['marigold', 'chervil', 'borage', 'comfrey', 'tansy', 'yarrow'];
export const world = { prey: [] as Prey[], dogs: [] as Dog[], herbs: [] as Herb[] };

/** Fresh-kill buried where you caught it, waiting to be dug up (kept in the save, in flags). */
export interface Cache { map: MapId; x: number; y: number; name: string }
export const caches = (): Cache[] => { try { return JSON.parse(String(S.flags.buried ?? '[]')) as Cache[]; } catch { return []; } };
export const setCaches = (c: Cache[]) => { if (c.length) S.flags.buried = JSON.stringify(c); else delete S.flags.buried; };
/** How much fresh-kill a cat can carry in its jaws at once. */
export const CARRY_MAX = 3;
export const carrying = () => Number(S.flags.carry ?? 0);

/** Once you're an apprentice out in the territory, prey is always about in the forest, whatever the story is doing. */
const freeHunting = () => S.step >= 20 && S.map === 'forest' && !here().night;
function wantPrey(): number {
  return here().prey?.(S.map) ?? (freeHunting() ? 3 : 0);
}
/** Keep the right amount of prey on the current map for the current step. */
export function syncPrey() {
  const n = wantPrey();
  world.prey = world.prey.filter((p) => p.map === S.map).slice(0, n);
  const m = MAPS[S.map];
  for (let tries = 0; world.prey.length < n && tries < 500; tries++) {
    const garden = S.map === 'garden';
    const x = garden ? 26 : 3 + ((Math.random() * (m.w - 6)) | 0), y = garden ? 9 : 3 + ((Math.random() * (m.h - 6)) | 0);
    if (!'GYVE'.includes(m.get(x, y))) continue;
    if (!garden && Math.hypot(x * T - S.x, y * T - S.y) < 90) continue;
    const kinds = Object.keys(PREY) as PreyKind[];
    world.prey.push({ map: S.map, kind: garden ? 'mouse' : kinds[(Math.random() * kinds.length) | 0]!, x: x * T + 8, y: y * T + 10, t: Math.random() * 9 });
  }
  // A couple of herbs to find in the forest, once Spottedleaf has taught you what they are.
  world.herbs = world.herbs.filter((h) => h.map === S.map);
  const herbs = S.map === 'forest' && S.step >= 11 ? 2 : 0;
  for (let tries = 0; world.herbs.length < herbs && tries < 500; tries++) {
    const x = 3 + ((Math.random() * (m.w - 6)) | 0), y = 3 + ((Math.random() * (m.h - 6)) | 0);
    if (!'GY'.includes(m.get(x, y)) || Math.hypot(x * T - S.x, y * T - S.y) < 90) continue;
    world.herbs.push({ map: S.map, name: HERBS[(Math.random() * HERBS.length) | 0]!, x: x * T + 8, y: y * T + 10 });
  }
}
