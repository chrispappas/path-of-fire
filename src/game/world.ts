// What lives on each map: named places, camp dens, where each cat stands at each story step, prey.
import { MAPS, type MapId } from './maps';
import { S } from './state';
import { T, tp } from './util';

export interface Marker { id: string; name: string; x: number; y: number; r: number }
export const MARKERS: Record<MapId, Marker[]> = {
  forest: [
    { id: 'sandy', name: 'Sandy Hollow', x: 30, y: 34, r: 3 }, { id: 'snake', name: 'Snakerocks', x: 14, y: 9, r: 4 },
    { id: 'sunning', name: 'Sunningrocks', x: 53, y: 22, r: 4 }, { id: 'tallpines', name: 'Tallpines', x: 13, y: 37, r: 3 },
    { id: 'fourtrees', name: 'Fourtrees', x: 36, y: 7, r: 3 }, { id: 'shadowborder', name: 'ShadowClan border', x: 20, y: 42, r: 3 },
    { id: 'campgate', name: 'ThunderClan camp', x: 32, y: 24, r: 1.5 },
  ],
  garden: [{ id: 'woods', name: 'The woods', x: 16, y: 11, r: 2 }],
  camp: [],
};

export interface Den { n: string; x: number; y: number; d: string; lore?: string }
export const DENS: Den[] = [
  { n: 'Warriors’ den', x: 20.5, y: 6, d: 'The senior warriors sleep here, under a low-spreading bush near the Highrock.' },
  { n: 'Elders’ den', x: 5.5, y: 7, d: 'A sheltered nook beside a fallen tree. It smells of old fur and good stories.' },
  { n: 'Nursery', x: 21.5, y: 16, d: 'A thick bramble den, the safest spot in camp, where queens raise their kits.' },
  { n: 'Apprentices’ den', x: 8.5, y: 16, d: 'Your new home. Mossy, crowded, and full of snoring.' },
  { n: 'Medicine den', x: 26, y: 10, d: 'Down a fern tunnel, a rock cleft full of drying herbs. It smells of marigold and mint.' },
  { n: 'Highrock', x: 15, y: 3.5, d: 'The great rock from which the leader speaks to the Clan.', lore: 'highrock' },
  { n: 'Fresh-kill pile', x: 12, y: 12, d: 'Prey caught for the Clan. Elders and queens eat first.', lore: 'freshkill' },
];

interface NpcDef { id: string; map: MapId; p: [number, number] | (() => [number, number]); when: () => boolean }
const s = () => S.step;
export const NPCS: NpcDef[] = [
  // Tallpines (step 31): Yellowfang is there before you arrive; the patrol appears partway through the scene.
  { id: 'yellowfang', map: 'forest', p: [12, 35], when: () => s() === 31 },
  { id: 'bluestar', map: 'forest', p: [15, 33], when: () => s() === 31 && !!S.flags.ypatrol },
  { id: 'tigerclaw', map: 'forest', p: [14, 34], when: () => s() === 31 && !!S.flags.ypatrol },
  { id: 'whitestorm', map: 'forest', p: [17, 34], when: () => s() === 31 && !!S.flags.ypatrol },
  // ShadowClan border (step 50): Yellowfang waits in the marsh grass; Bluestar's patrol comes down from the upper right and stands behind you.
  { id: 'yellowfang', map: 'forest', p: [19, 43], when: () => s() === 50 },
  // Graypaw follows you here (engine followers); once the scene starts he stands at your side (scenes.ts puts him there).
  { id: 'graypaw', map: 'forest', p: [20, 42], when: () => s() === 50 && !!S.flags.gpBeside },
  { id: 'bluestar', map: 'forest', p: [21, 39], when: () => s() === 50 && !!S.flags.bpatrol },
  { id: 'tigerclaw', map: 'forest', p: [23, 38], when: () => s() === 50 && !!S.flags.bpatrol },
  { id: 'lionheart', map: 'forest', p: [20, 38], when: () => s() === 50 && !!S.flags.bpatrol },
  { id: 'whitestorm', map: 'forest', p: [23, 39], when: () => s() === 50 && !!S.flags.bpatrol },
  { id: 'longtail', map: 'forest', p: [24, 39], when: () => s() === 50 && !!S.flags.bpatrol },
  { id: 'smudge', map: 'garden', p: [10, 16], when: () => s() < 10 },
  { id: 'graypaw', map: 'garden', p: [25, 10], when: () => !!S.flags.gpMet && s() < 10 },
  { id: 'bluestar', map: 'garden', p: [27, 12], when: () => !!S.flags.bsMet && s() < 10 },
  { id: 'lionheart', map: 'garden', p: [27, 9], when: () => !!S.flags.bsMet && s() < 10 },
  // Step 70: Bluestar stands on the lower ledge of the Highrock for the ceremony.
  { id: 'bluestar', map: 'camp', p: () => (s() === 70 ? [15, 4] : s() === 10 || s() > 70 ? [15, 5] : [17, 7]), when: () => true },
  { id: 'lionheart', map: 'camp', p: [11, 8], when: () => s() !== 20 },
  { id: 'tigerclaw', map: 'camp', p: [19, 9], when: () => true },
  { id: 'graypaw', map: 'camp', p: [10, 13], when: () => (s() !== 41 && s() !== 20 && s() < 50) || s() > 70 || !!S.flags.vigil },
  { id: 'ravenpaw', map: 'camp', p: [12, 15], when: () => s() < 41 },
  { id: 'spottedleaf', map: 'camp', p: [24, 11], when: () => s() < 42 || !!S.flags.ghost },
  { id: 'yellowfang', map: 'camp', p: () => (s() >= 70 ? [24, 11] : [25, 13]), when: () => (s() >= 32 && s() < 42) || s() >= 70 },
  { id: 'elders', map: 'camp', p: [6, 9], when: () => true },
  { id: 'halftail', map: 'camp', p: [4, 10], when: () => true },
  { id: 'oneeye', map: 'camp', p: [7, 10], when: () => true },
  { id: 'longtail', map: 'camp', p: [19, 14], when: () => true },
  { id: 'whitestorm', map: 'camp', p: [22, 8], when: () => true },
  { id: 'sandpaw', map: 'camp', p: [16, 15], when: () => true },
  { id: 'dustpaw', map: 'camp', p: [18, 17], when: () => true },
  { id: 'frostfur', map: 'camp', p: [20, 17], when: () => true },
  // Book 2: the new apprentices. Cinderpaw follows you (engine followers) while you train her.
  { id: 'cinderpaw', map: 'camp', p: [11, 17], when: () => s() >= 100 && s() !== 101 && s() !== 102 },
  { id: 'brackenpaw', map: 'camp', p: [12, 18], when: () => s() >= 100 },
  { id: 'lionheart', map: 'forest', p: [29, 33], when: () => s() === 20 },
  { id: 'graypaw', map: 'forest', p: [31, 33], when: () => s() === 20 },
];
export interface Npc { id: string; x: number; y: number; walking?: boolean; left?: boolean; ghost?: boolean; pose?: 'stand' | 'stretch' | 'arch' | RestPose }
type RestPose = 'stand' | 'sit' | 'loaf' | 'side';
/** How a cat settles while it waits. Elders mostly loaf and doze on their sides; the rest mostly sit. */
const restPose = (id: string): RestPose => {
  const r = Math.random();
  if (ELDERS.has(id)) return r < 0.4 ? 'side' : r < 0.8 ? 'loaf' : 'sit';
  return r < 0.4 ? 'sit' : r < 0.65 ? 'loaf' : r < 0.8 ? 'side' : 'stand';
};
const ELDERS = new Set(['elders', 'halftail', 'oneeye']);
/** Where the camera looks while a cat is speaking; null follows the player. */
export const camFocus = { at: null as { x: number; y: number } | null };
/** Scenes can move cats by hand: a pixel position that overrides where a cat normally stands. */
export const scripted = new Map<string, { x: number; y: number; walking: boolean; left: boolean; pose?: Npc['pose']; ghost?: boolean }>();
/** Where a cat stands on a map right now (the entry whose `when` holds), in pixels. */
export function npcHome(id: string, map: MapId = S.map): [number, number] | null {
  const n = NPCS.find((c) => c.id === id && c.map === map && c.when());
  return n ? tp(...(typeof n.p === 'function' ? n.p() : n.p)) : null;
}

export function npcList(map: MapId = S.map): Npc[] {
  return NPCS.filter((n) => n.map === map && n.when()).map((n) => {
    const o = scripted.get(n.id);
    if (o) return { id: n.id, x: o.x, y: o.y, walking: o.walking, left: o.left, pose: o.pose ?? 'stand', ghost: o.ghost };
    const [x, y] = tp(...(typeof n.p === 'function' ? n.p() : n.p));
    const t = map === 'camp' && tenseNow() ? tense.get(n.id) : undefined;
    if (t) { const [x, y] = tp(...(typeof n.p === 'function' ? n.p() : n.p)); return { id: n.id, x, y, pose: t.pose }; }
    const w = map === 'camp' ? wander.get(n.id) : undefined;
    return { id: n.id, x: x + (w?.ox ?? 0), y: y + (w?.oy ?? 0), walking: !!w?.walking, left: w?.left, pose: !w || w.walking ? 'stand' : w.stretch > 0 ? 'stretch' : w.pose };
  });
}

/** The night Spottedleaf is found (step 42): the Clan stands on edge, bristling now and then, sitting only briefly. */
const tenseNow = () => S.step === 42 && S.map === 'camp';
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
interface Wander { ox: number; oy: number; tx: number; ty: number; wait: number; walking: boolean; left?: boolean; pose: RestPose; stretch: number; shouldStretch: boolean }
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
    if (n.map !== 'camp' || !n.when()) continue;
    let w = wander.get(n.id);
    if (!w) {
      wander.set(n.id, (w = { ox: 0, oy: 0, tx: (Math.random() - 0.5) * ROAM, ty: (Math.random() - 0.5) * ROAM * 0.6, wait: 0, walking: false, pose: 'stand', stretch: 0, shouldStretch: false }));
      rest(w, n.id, Math.random() * MAX_REST); // stagger the first rests so cats don't all move at once
    }
    if (w.wait > 0) {
      w.wait -= dt; w.walking = false;
      // Settled cats stretch for a moment before getting up.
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
} as const;
export type PreyKind = keyof typeof PREY;
export interface Prey { map: MapId; kind: PreyKind; x: number; y: number; t: number }
export const world = { prey: [] as Prey[] };

function wantPrey(): number {
  if (S.map === 'garden' && S.step === 2) return 1;
  if (S.map !== 'forest') return 0;
  if (S.step === 30 && S.caught < 3) return 3 - S.caught;
  if (S.step === 32 && !S.flags.ygPrey) return 1;
  if (S.step === 102) return 1;
  return 0;
}
/** Keep the right amount of prey on the current map for the current step. */
export function syncPrey() {
  const n = wantPrey();
  world.prey = world.prey.filter((p) => p.map === S.map).slice(0, n);
  const m = MAPS[S.map];
  for (let tries = 0; world.prey.length < n && tries < 500; tries++) {
    const garden = S.map === 'garden';
    const x = garden ? 26 : 4 + ((Math.random() * 52) | 0), y = garden ? 9 : 4 + ((Math.random() * 38) | 0);
    if (!'GY'.includes(m.get(x, y))) continue;
    if (!garden && Math.hypot(x * T - S.x, y * T - S.y) < 90) continue;
    const kinds: PreyKind[] = ['mouse', 'vole', 'squirrel', 'thrush'];
    world.prey.push({ map: S.map, kind: garden ? 'mouse' : kinds[(Math.random() * 4) | 0]!, x: x * T + 8, y: y * T + 10, t: Math.random() * 9 });
  }
}
