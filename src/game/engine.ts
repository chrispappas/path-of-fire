// The overworld: movement, camera, map changes, place triggers, and drawing the world.
import { CATS } from './data/cats';
import { MAPS, type MapId } from './maps';
import { blocked, findPathPx, interactables, type Interactable } from './movement';
import { flash, goalHere, knows, learnLore, say } from './progress';
import { catSpr, type Pose } from './sprites';
import { S, reset, save, type GameState } from './state';
import { onEnter, onMarker, stalk } from './story/scenes';
import { talk } from './story/talk';
import { mapCanvas, overheadCanvas } from './tiles';
import { T, VH, VW, clamp, tp, wait } from './util';
import { MARKERS, PREY, camFocus, npcList, syncPrey, tenseTick, wanderTick, world, type Marker } from './world';
import { store } from '../ui/store';

const SPEED = 78; // px per second

export const eng = {
  /** True while a story script runs: the player can't move or start another interaction. */
  busy: true,
  keys: {} as Record<string, boolean>,
  /** Soft joystick: x and y in -1..1, length up to 1. Zero when untouched. */
  stick: { x: 0, y: 0 },
  route: [] as [number, number][],
  goalEnt: null as Interactable | null,
  /** Camera, in whole pixels, so the map and every sprite move together. camFX/camFY hold the smooth position. */
  camX: 0, camY: 0, camFX: 0, camFY: 0,
  anim: 0,
  moving: false,
  /** Recent player positions, for cats that follow you. */
  trail: [] as [number, number, number][],
  /** The player's pose when a scene holds them still (the vigil). */
  playerPose: 'stand' as Pose,
  tapFx: null as { x: number; y: number; t: number } | null,
  lastMarker: null as Marker | null,
};

export function cam(snap = false) {
  const m = MAPS[S.map];
  // A map smaller than the view is centred; otherwise follow the player, stopping at the edges.
  const fit = (p: number, size: number, view: number) => (size <= view ? (size - view) / 2 : clamp(p - view / 2, 0, size - view));
  // While a cat speaks, frame them a little above centre so the dialogue box doesn't cover them.
  const f = camFocus.at;
  const tx = fit(f?.x ?? S.x, m.w * T, VW);
  // During dialogue the camera may run a little past the bottom edge, so a scene near it isn't hidden behind the box.
  const ty = f ? clamp(f.y + VH * 0.12 - VH / 2, Math.min(0, (m.h * T - VH) / 2), Math.max(0, m.h * T - VH) + VH * 0.35)
    : fit(S.y, m.h * T, VH);
  if (snap) { eng.camFX = tx; eng.camFY = ty; } else { eng.camFX += (tx - eng.camFX) * 0.15; eng.camFY += (ty - eng.camFY) * 0.15; }
  eng.camX = Math.round(eng.camFX); eng.camY = Math.round(eng.camFY);
}

export async function fadeTo(map: MapId, x: number, y: number) {
  store.set({ fading: true });
  await wait(480);
  S.map = map; S.x = x; S.y = y; camFocus.at = null;
  eng.route = []; eng.trail = []; world.prey = [];
  syncPrey(); cam(true);
  await wait(120);
  store.set({ fading: false });
  await wait(300);
  save();
}

/** Run a story script with the player frozen. */
export async function script(fn: () => Promise<unknown>) {
  eng.busy = true; eng.route = []; eng.goalEnt = null; eng.stick = { x: 0, y: 0 };
  try { await fn(); } catch (e) { console.error(e); }
  camFocus.at = null;
  eng.busy = false;
  save(); store.emit();
}

export async function interact(o: Interactable | null) {
  if (!o || eng.busy) return;
  S.dir = o.x < S.x ? -1 : 1;
  await script(async () => {
    if (o.kind === 'npc') await talk(o.id);
    else if (o.kind === 'prey') await stalk(o.p);
    else { if (o.d.lore) learnLore(o.d.lore); await say(null, o.d.d); }
  });
}

/** Leave the map at its edges, enter the camp, or arrive at a named place. */
async function checkTriggers() {
  if (eng.busy) return;
  const tx = Math.floor(S.x / T), ty = Math.floor(S.y / T);
  const go = (map: MapId, x: number, y: number, then?: () => Promise<void>) =>
    script(async () => { await fadeTo(map, ...tp(x, y)); await then?.(); });
  if (S.map === 'garden' && tx >= 33) {
    if (S.step < 20) { S.x -= 10; eng.route = []; flash('Not yet. Something waits in these woods first.'); return; }
    return go('forest', 1.6, 20);
  }
  if (S.map === 'forest' && tx <= 0) return go('garden', 32, 11);
  if (S.map === 'forest' && tx >= 31 && tx <= 33 && ty >= 18 && ty <= 20) return go('camp', 15, 18, onEnter);
  if (S.map === 'camp' && ty >= 20) {
    if (S.step >= 10 && S.step <= 12) { S.y -= 10; eng.route = []; flash('You should stay in camp for now.'); return; }
    return go('forest', 32, 25);
  }
  const mk = MARKERS[S.map].find((m) => Math.hypot(m.x * T + 8 - S.x, m.y * T + 8 - S.y) < m.r * T);
  if (mk && mk !== eng.lastMarker) { eng.lastMarker = mk; flash(mk.name); return script(() => onMarker(mk.id)); }
  if (!mk) eng.lastMarker = null;
}

export function update(dt: number) {
  if (store.screen === 'play') tenseTick(dt); // runs during scenes too
  if (eng.busy || store.screen !== 'play') { eng.moving = false; return; }
  wanderTick(dt, (x, y) => !blocked(x, y) && Math.hypot(x - S.x, y - S.y) > 14);
  const k = eng.keys;
  let dx = (k.arrowright || k.d ? 1 : 0) - (k.arrowleft || k.a ? 1 : 0);
  let dy = (k.arrowdown || k.s ? 1 : 0) - (k.arrowup || k.w ? 1 : 0);
  let pace = 1;
  const st = eng.stick, push = Math.hypot(st.x, st.y);
  if (!dx && !dy && push > 0.2) { dx = st.x; dy = st.y; pace = Math.max(0.45, Math.min(1, push)); }
  if (dx || dy) { eng.route = []; eng.goalEnt = null; }
  else if (eng.route.length) {
    const [tx, ty] = eng.route[0]!, ex = tx - S.x, ey = ty - S.y, d = Math.hypot(ex, ey);
    if (d < 2) eng.route.shift(); else { dx = ex / d; dy = ey / d; }
  }
  const g = eng.goalEnt;
  if (g && Math.hypot(g.x - S.x, g.y - S.y) < 22) {
    eng.goalEnt = null; eng.route = [];
    void interact(interactables().find((o) => o.kind === g.kind && Math.abs(o.x - g.x) < 1 && Math.abs(o.y - g.y) < 1) ?? null);
    return;
  }
  eng.moving = !!(dx || dy);
  if (eng.moving) {
    const l = Math.hypot(dx, dy), sp = SPEED * pace * dt, nx = S.x + (dx / l) * sp, ny = S.y + (dy / l) * sp;
    if (!blocked(nx, S.y)) S.x = nx;
    if (!blocked(S.x, ny)) S.y = ny;
    if (dx) S.dir = dx > 0 ? 1 : -1;
    eng.anim += dt;
    eng.trail.push([S.x, S.y, S.dir]);
    if (eng.trail.length > 80) eng.trail.shift();
  }
  void checkTriggers();
}

/** Tap or click at world position: walk there, or to a cat/prey/den and use it. */
export function tapAt(wx: number, wy: number) {
  if (eng.busy) return;
  let hit: Interactable | null = null, bd = 14;
  for (const o of interactables()) { const d = Math.hypot(o.x - wx, o.y - 6 - wy); if (d < bd) { bd = d; hit = o; } }
  eng.goalEnt = hit;
  const p = findPathPx(S.map, S.x, S.y, hit?.x ?? wx, hit?.y ?? wy);
  eng.route = p ?? [];
  if (!p && !hit) flash('Can’t get there');
  eng.tapFx = { x: wx, y: wy, t: performance.now() };
}

/* ---------- drawing ---------- */
function drawCat(cx: CanvasRenderingContext2D, pal: string, x: number, y: number, flip: boolean, frame: number, pose: Pose = 'stand', ghost = false) {
  if (ghost) {
    // A StarClan spirit: pale, see-through, drifting slightly, no shadow.
    cx.globalAlpha = 0.55;
    cx.drawImage(catSpr(pal + ':ghost', frame, flip, pose), Math.round(x) - 8 - eng.camX, Math.round(y - 11 + Math.sin(performance.now() / 500) * 1.5) - eng.camY);
    cx.globalAlpha = 1;
    return;
  }
  cx.fillStyle = '#0005';
  cx.fillRect(Math.round(x) - 6 - eng.camX, Math.round(y) - 1 - eng.camY, 12, 3);
  cx.drawImage(catSpr(pal, frame, flip, pose), Math.round(x) - 8 - eng.camX, Math.round(y) - 11 - eng.camY);
}
/** The golden guide paw: four round toe beans over a rounded pad. o = outline, y = gold, h = highlight. */
const PAW = [
  '.....ooo.ooo.....',
  '....ohyyohyyo....',
  '....oyyyoyyyo....',
  '.ooooyyyoyyyoooo.',
  'ohyyoooo.oooohyyo',
  'oyyyo.......oyyyo',
  'oyyyo.ooooo.oyyyo',
  '.oooooyyyyyooooo.',
  '...oyhyyyyyyyo...',
  '..oyhyyyyyyyyyo..',
  '..oyyyyyyyyyyyo..',
  '...oyyyyyyyyyo...',
  '....ooooooooo....',
];
const PAW_C: Record<string, string> = { o: '#3a1a00', y: '#ffd24a', h: '#fff4b8' };
function paw(cx: CanvasRenderingContext2D, x: number, y: number) {
  x = Math.round(x) - 8; y = Math.round(y) - 9;
  PAW.forEach((row, r) => [...row].forEach((ch, c) => {
    if (ch !== '.') { cx.fillStyle = PAW_C[ch]; cx.fillRect(x + c, y + r, 1, 1); }
  }));
}
/** Cats that walk behind you at some story steps: [cat id, how far back in the trail]. */
function followers(): [string, number][] {
  if (S.map === 'camp' && S.step === 70 && !S.flags.vigil) return [['graypaw', 16]]; // back from the raid together
  if (S.step === 101 || S.step === 102) return [['cinderpaw', 16]]; // training your apprentice
  if (S.map !== 'forest') return [];
  if (S.step === 41) return [['ravenpaw', 14], ['graypaw', 28]];
  if (S.step === 50 && !S.flags.gpBeside) return [['graypaw', 16]];
  return [];
}

export function render(cx: CanvasRenderingContext2D, now: number) {
  const { camX, camY } = eng;
  cx.fillStyle = S.map === 'camp' ? '#28501f' : '#163a1c';
  cx.fillRect(0, 0, VW, VH);
  cx.drawImage(mapCanvas(S.map), -Math.round(camX), -Math.round(camY));
  const ents: { y: number; f: () => void }[] = [];
  const step = ((now / 180) | 0) % 2;
  for (const n of npcList()) ents.push({ y: n.y, f: () => drawCat(cx, CATS[n.id]!.pal, n.x, n.y, n.walking ? !!n.left : S.x < n.x, n.walking ? step : 0, n.pose, n.ghost) });
  for (const p of world.prey) {
    p.t += 0.02;
    ents.push({ y: p.y, f: () => {
      const x = Math.round(p.x) - camX, y = Math.round(p.y) - camY;
      cx.fillStyle = '#0004'; cx.fillRect(x - 4, y, 8, 2);
      cx.fillStyle = PREY[p.kind].c; cx.fillRect(x - 3, y - 4, 7, 4); cx.fillRect(x - 5, y - 3, 3, 3);
      cx.fillStyle = '#111'; cx.fillRect(x - 5, y - 3, 1, 1);
      cx.fillStyle = '#d8a0a0'; cx.fillRect(x + 4, y - 1, 4, 1);
    } });
  }
  const walk = eng.moving ? ((now / 150) | 0) % 2 : 0;
  for (const [id, back] of followers()) {
    const t = eng.trail[Math.max(0, eng.trail.length - back)] ?? [S.x - 12, S.y, S.dir];
    ents.push({ y: t[1], f: () => drawCat(cx, CATS[id]!.pal, t[0], t[1], t[2] < 0, walk) });
  }
  ents.push({ y: S.y, f: () => drawCat(cx, 'rusty', S.x, S.y, S.dir < 0, eng.moving ? ((eng.anim / 0.15) | 0) % 2 : 0, eng.moving ? 'stand' : eng.playerPose) });
  ents.sort((a, b) => a.y - b.y).forEach((e) => e.f());

  // Guide: a bobbing paw over the goal, or an arrow at the screen edge pointing to it.
  const over = overheadCanvas(S.map);
  if (over) cx.drawImage(over, -Math.round(camX), -Math.round(camY));
  const g = eng.busy ? null : goalHere();
  if (g) {
    // If the goal is a cat padding about, follow the cat.
    const cat = npcList().find((n) => Math.abs(n.x - g.x) < 20 && Math.abs(n.y - g.y) < 20);
    const sx = (cat?.x ?? g.x) - camX, sy = (cat?.y ?? g.y) - camY;
    if (sx > 8 && sx < VW - 8 && sy > 8 && sy < VH - 8) {
      // Sit above the cat's name tag, if it has one showing.
      const tagged = !!cat && knows(cat.id);
      paw(cx, sx, sy - (tagged ? 32 : 20) + Math.sin(now / 200) * 2);
    }
    else {
      // Aim from the player toward the goal, and put the arrow where that line leaves the screen.
      const px = S.x - camX, py = S.y - 6 - camY, a = Math.atan2(sy - py, sx - px);
      const c = Math.cos(a), sn = Math.sin(a), M = 10;
      const t = Math.min(c > 0 ? (VW - M - px) / c : c < 0 ? (M - px) / c : 1e9, sn > 0 ? (VH - M - py) / sn : sn < 0 ? (M - py) / sn : 1e9);
      cx.save();
      cx.translate(clamp(px + c * t, M, VW - M), clamp(py + sn * t, M, VH - M));
      cx.rotate(a);
      cx.fillStyle = '#ffd24a'; cx.strokeStyle = '#3a1a00'; cx.lineWidth = 1;
      cx.beginPath(); cx.moveTo(7, 0); cx.lineTo(-5, -6); cx.lineTo(-2, 0); cx.lineTo(-5, 6); cx.closePath(); cx.fill(); cx.stroke();
      cx.restore();
    }
  }
  const fx = eng.tapFx;
  if (fx && now - fx.t < 400) {
    const k = (now - fx.t) / 400;
    cx.strokeStyle = `rgba(255,230,150,${1 - k})`;
    cx.beginPath(); cx.arc(fx.x - camX, fx.y - camY, 3 + k * 8, 0, 7); cx.stroke();
  }
  // Night falls for Ravenpaw's escape and the raid.
  // Night falls when you set out with Ravenpaw (41) and lasts through finding Spottedleaf, Yellowfang and the raid.
  if (S.step >= 41 && S.step < 70) { cx.fillStyle = 'rgba(10,20,60,.35)'; cx.fillRect(0, 0, VW, VH); }
  else if (S.flags.vigil && S.step >= 70) { cx.fillStyle = 'rgba(8,14,48,.5)'; cx.fillRect(0, 0, VW, VH); } // the vigil: deep night
}

/** Begin play from a fresh or loaded save. */
export function startGame(st: GameState) {
  reset(st);
  if (S.step === 60) { S.step = 50; S.map = 'forest'; [S.x, S.y] = tp(20, 40); } // raid restarts from the border
  if (S.step >= 80) S.flags.graystripe = 1;
  eng.busy = false; eng.route = []; eng.trail = []; world.prey = [];
  syncPrey(); cam(true);
  store.set({ screen: 'play' });
  if (S.step === 10 || S.step === 42) { S.map = 'camp'; void script(onEnter); }
  if (S.step === 0) flash('Tap Smudge to talk');
}
