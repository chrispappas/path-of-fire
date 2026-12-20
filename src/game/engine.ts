// The overworld: movement, camera, map changes, place triggers, and drawing the world.
import { CATS } from './data/cats';
import { MAPS, type MapId } from './maps';
import { blocked, paceAt, findPathPx, interactables, type Interactable } from './movement';
import { flash, goalHere, knows, learnLore, say, catSize } from './progress';
import { GROOM_STEP_MS, catSpr, drawSpr, groomFrame, type Pose, type Size, dogSpr } from './sprites';
import { S, reset, save, type GameState } from './state';
import { digUp, freshKillPile, onEnter, onMarker, pickHerb, stalk } from './story/scenes';
import { here, seasonOf } from './story/steps';
import { talk } from './story/talk';
import { mapCanvas, overheadCanvas } from './tiles';
import { propSprite } from './props';
import { drawFire } from './fire';
import { T, VH, VW, clamp, tp, wait } from './util';
import { EXITS, MARKERS, PREY, caches, camFocus, carrying, npcList, syncPrey, tenseTick, wanderTick, world, type Marker } from './world';
import { store } from '../ui/store';

const SPEED = 78; // px per second

export const eng = {
  /** True while a story script runs: the player can't move or start another interaction. */
  busy: true,
  /** Dev toolbar: a jump is in progress. */
  jumping: false,
  keys: {} as Record<string, boolean>,
  /** Soft joystick: x and y in -1..1, length up to 1. Zero when untouched. */
  stick: { x: 0, y: 0 },
  route: [] as [number, number][],
  goalEnt: null as Interactable | null,
  /** Camera, in whole pixels, so the map and every sprite move together. camFX/camFY hold the smooth position. */
  camX: 0, camY: 0, camFX: 0, camFY: 0,
  anim: 0,
  /** A scene is walking the player (runTo): keep the walk animation going while busy. */
  scriptWalk: false,
  moving: false,
  /** Recent player positions, for cats that follow you. */
  trail: [] as [number, number, number][],
  /** The player's pose when a scene holds them still (the vigil). */
  playerPose: 'stand' as Pose,
  tapFx: null as { x: number; y: number; t: number } | null,
  lastMarker: null as Marker | null,
};

/** A camera glide in progress: where it started, when, and how long it takes. */
let pan: { x: number; y: number; t0: number; ms: number } | null = null, panKey = 'player';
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
  // Switching what the camera looks at (a cat starts speaking, or the talk ends) glides there with an ease-in-out;
  // otherwise it just follows the player smoothly.
  const key = f ? `${Math.round(f.x)},${Math.round(f.y)}` : 'player', now = performance.now();
  if (snap) { eng.camFX = tx; eng.camFY = ty; pan = null; panKey = key; }
  else {
    if (key !== panKey) {
      panKey = key;
      const d = Math.hypot(tx - eng.camFX, ty - eng.camFY);
      pan = d > 2 ? { x: eng.camFX, y: eng.camFY, t0: now, ms: clamp(450 + d * 3, 600, 1200) } : null;
    }
    if (pan) {
      const k = clamp((now - pan.t0) / pan.ms, 0, 1), e = k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2; // ease in-out cubic
      eng.camFX = pan.x + (tx - pan.x) * e; eng.camFY = pan.y + (ty - pan.y) * e;
      if (k >= 1) pan = null;
    } else { eng.camFX += (tx - eng.camFX) * 0.15; eng.camFY += (ty - eng.camFY) * 0.15; }
  }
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
    else if (o.kind === 'herb') await pickHerb(o.h);
    else if (o.kind === 'cache') await digUp(o.c);
    else if (o.d.n === 'Fresh-kill pile' && carrying() && S.step !== 30) await freshKillPile();
    else { if (o.d.lore) learnLore(o.d.lore); await say(null, o.d.d); }
  });
}

/** Leave the map at its edges, enter the camp, or arrive at a named place. */
async function checkTriggers() {
  if (eng.busy) return;
  const tx = Math.floor(S.x / T), ty = Math.floor(S.y / T);
  const go = (map: MapId, x: number, y: number, then?: () => Promise<void>) =>
    script(async () => { await fadeTo(map, ...tp(x, y)); await then?.(); });
  const ex = EXITS.find((e) => e.from === S.map && (!e.secret || !!S.flags.backway) && tx >= e.x0 && tx <= e.x1 && ty >= e.y0 && ty <= e.y1);
  if (ex) {
    const no = here().stay?.[S.map];
    if (no) { S.x += ex.back[0]; S.y += ex.back[1]; eng.route = []; flash(no); return; }
    return go(ex.to, ex.at[0], ex.at[1], onEnter);
  }
  const mk = MARKERS[S.map].find((m) => Math.hypot(m.x * T + 8 - S.x, m.y * T + 8 - S.y) < m.r * T);
  if (mk && mk !== eng.lastMarker) { eng.lastMarker = mk; flash(mk.name); return script(() => onMarker(mk.id)); }
  if (!mk) eng.lastMarker = null;
}

/** Rusty left alone: after a few seconds he sits down, then now and then licks a paw and washes, or flicks his tail. */
const idle = { secs: 0, act: null as { pose: 'sitlick' | 'sittail'; t0: number; left: number } | null, next: 4 };
const SIT_AFTER = 5;
function idleTick(dt: number) {
  if (eng.moving || eng.busy || store.dialog || store.battle || store.hunt) { idle.secs = 0; idle.act = null; idle.next = 4; return; }
  idle.secs += dt;
  if (idle.secs < SIT_AFTER) return;
  if (idle.act && (idle.act.left -= dt) <= 0) { idle.act = null; idle.next = 5 + Math.random() * 6; }
  if (!idle.act && (idle.next -= dt) <= 0) {
    const pose = Math.random() < 0.6 ? 'sitlick' : 'sittail';
    idle.act = { pose, t0: performance.now(), left: ((pose === 'sitlick' ? 32 : 8) * GROOM_STEP_MS) / 1000 };
  }
}
/** Rusty's pose and frame when he isn't walking: a scene's pose, or sitting and grooming when idle. */
function restingPose(): [Pose, number] {
  if (eng.playerPose !== 'stand' || idle.secs < SIT_AFTER) return [eng.playerPose, 0];
  if (idle.act) return [idle.act.pose, groomFrame(idle.act.pose, performance.now() - idle.act.t0)];
  return ['sit', 0];
}

export function update(dt: number) {
  if (store.screen === 'play') tenseTick(dt); // runs during scenes too
  idleTick(dt);
  if (eng.busy || store.screen !== 'play') { eng.moving = eng.scriptWalk; return; }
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
    const l = Math.hypot(dx, dy), sp = SPEED * pace * paceAt(S.x, S.y) * dt, nx = S.x + (dx / l) * sp, ny = S.y + (dy / l) * sp;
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
function drawCat(cx: CanvasRenderingContext2D, pal: string, x: number, y: number, flip: boolean, frame: number, pose: Pose = 'stand', ghost = false, size: Size = 'adult') {
  if (ghost) {
    // A StarClan spirit: pale, see-through, drifting slightly, no shadow.
    cx.globalAlpha = 0.55;
    drawSpr(cx, catSpr(pal + ':ghost', frame, flip, pose, size), Math.round(x) - eng.camX, Math.round(y + 1 + Math.sin(performance.now() / 500) * 1.5) - eng.camY);
    cx.globalAlpha = 1;
    return;
  }
  const sw = size === 'kit' ? 8 : size === 'app' ? 10 : size === 'big' ? 15 : 12;
  cx.fillStyle = '#0005';
  cx.fillRect(Math.round(x) - sw / 2 - eng.camX, Math.round(y) - 1 - eng.camY, sw, 3);
  drawSpr(cx, catSpr(pal, frame, flip, pose, size), Math.round(x) - eng.camX, Math.round(y) + 1 - eng.camY);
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
/** A hole broken in river ice, exactly one tile: the shore-ice colours, cracks running out from dark open water. */
function iceHole(cx: CanvasRenderingContext2D, x: number, y: number) {
  x = Math.round(x); y = Math.round(y);
  const P = (a: number, b: number, w: number, h: number, c: string) => { cx.fillStyle = c; cx.fillRect(x + a, y + b, w, h); };
  P(0, 0, 16, 16, '#c4d8e2');
  for (const [a, b] of [[1, 1], [2, 2], [13, 1], [12, 2], [14, 13], [13, 12], [1, 14], [2, 13], [7, 0], [8, 1]] as const) P(a, b, 1, 1, '#7a9cb2');
  P(4, 3, 8, 10, '#0e2a52'); P(3, 4, 10, 8, '#0e2a52'); P(5, 5, 6, 6, '#08193a'); P(5, 4, 2, 1, '#3a6a9a'); P(9, 10, 2, 1, '#3a6a9a');
  P(15, 0, 1, 16, '#7a9cb2'); // the edge where the shore ice meets open water
}

/** Cats that walk behind you at some story steps: [cat id, how far back in the trail]. */
const followers = (): [string, number][] => here().followers?.(S.map) ?? [];

export function render(cx: CanvasRenderingContext2D, now: number) {
  const { camX, camY } = eng;
  cx.fillStyle = S.map === 'camp' ? '#28501f' : S.map === 'moor' ? '#5a6436' : S.map === 'highstones' ? '#1a1720' : '#163a1c'; // edge colour beyond small maps
  cx.fillRect(0, 0, VW, VH);
  cx.drawImage(mapCanvas(S.map, seasonOf()), -Math.round(camX), -Math.round(camY));
  const ents: { y: number; f: () => void }[] = [];
  const step = ((now / 180) | 0) % 2;
  // Trees, bushes, bracken and rocks, sorted with the cats so they can pass behind them. Tiles below the view count
  // too, since a tall tree reaches up into it.
  const season = seasonOf(), charred = here().fire?.[S.map] === 'ashes';
  for (let ty = Math.floor(camY / T) - 1; ty <= Math.floor((camY + VH) / T) + 3; ty++)
    for (let tx = Math.floor(camX / T) - 2; tx <= Math.floor((camX + VW) / T) + 2; tx++) {
      const sp = propSprite(S.map, tx, ty, season, charred);
      if (sp) ents.push({ y: ty * T + sp.base, f: () => cx.drawImage(sp.c, Math.round(tx * T - sp.ox - camX), Math.round(ty * T - sp.oy - camY)) });
    }
  for (const n of npcList()) ents.push({ y: n.y, f: () => drawCat(cx, CATS[n.id]!.pal, n.x, n.y, n.walking ? !!n.left : S.x < n.x, n.walking ? step : n.frame ?? 0, n.pose, n.ghost, catSize(n.id)) });
  for (const d of world.dogs) ents.push({ y: d.y, f: () => {
    cx.fillStyle = '#0005'; cx.fillRect(Math.round(d.x) - 9 - camX, Math.round(d.y) - 1 - camY, 18, 3);
    cx.drawImage(dogSpr(d.running ? step : 0, d.left, d.lead), Math.round(d.x) - 11 - camX, Math.round(d.y) - 13 - camY);
  } });
  for (const mk of here().marks ?? []) if (mk.map === S.map && (mk.when?.() ?? true)) iceHole(cx, mk.x * T - camX, mk.y * T - camY);
  for (const h of world.herbs) if (h.map === S.map) ents.push({ y: h.y, f: () => {
    const x = Math.round(h.x) - camX, y = Math.round(h.y) - camY;
    cx.fillStyle = '#3f7a2c'; cx.fillRect(x - 3, y - 3, 1, 3); cx.fillRect(x, y - 4, 1, 4); cx.fillRect(x + 3, y - 3, 1, 3);
    cx.fillStyle = h.name === 'marigold' || h.name === 'tansy' ? '#f0a020' : h.name === 'borage' ? '#6a8ae0' : '#f4f0e0';
    cx.fillRect(x - 4, y - 5, 3, 2); cx.fillRect(x - 1, y - 6, 3, 2); cx.fillRect(x + 2, y - 5, 3, 2);
  } });
  for (const c of caches()) if (c.map === S.map) ents.push({ y: c.y, f: () => {
    const x = Math.round(c.x) - camX, y = Math.round(c.y) - camY;
    cx.fillStyle = '#5a4026'; cx.fillRect(x - 5, y - 2, 10, 3); cx.fillStyle = '#7a5a36'; cx.fillRect(x - 3, y - 3, 6, 2);
    cx.fillStyle = '#9a7a54'; cx.fillRect(x + 2, y - 4, 2, 1);
  } });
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
    ents.push({ y: t[1], f: () => drawCat(cx, CATS[id]!.pal, t[0], t[1], t[2] < 0, walk, 'stand', false, catSize(id)) });
  }
  const [pPose, pFrame]: [Pose, number] = eng.moving ? ['stand', ((eng.anim / 0.15) | 0) % 2] : restingPose();
  ents.push({ y: S.y, f: () => drawCat(cx, 'rusty', S.x, S.y, S.dir < 0, pFrame, pPose, false, catSize('me')) });
  ents.sort((a, b) => a.y - b.y).forEach((e) => e.f());

  // Guide: a bobbing paw over the goal, or an arrow at the screen edge pointing to it.
  const over = overheadCanvas(S.map, seasonOf());
  if (over) cx.drawImage(over, -Math.round(camX), -Math.round(camY));
  const fire = here().fire?.[S.map];
  if (fire) drawFire(cx, fire, S.map, camX, camY, now);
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
  // Night, if the step calls for it.
  const nt = here().night, dark = typeof nt === 'function' ? nt() : nt ?? 0;
  if (dark > 0) { cx.fillStyle = `rgba(10,18,56,${dark})`; cx.fillRect(0, 0, VW, VH); }
}

/** Begin play from a fresh or loaded save. */
export function startGame(st: GameState) {
  reset(st);
  here().resume?.();
  if (S.step >= 80) S.flags.graystripe = 1;
  eng.busy = false; eng.route = []; eng.trail = []; world.prey = [];
  syncPrey(); cam(true);
  store.set({ screen: 'play' });
  if (here().enter?.[S.map]) void script(onEnter); // a scene that was interrupted by closing the game
  if (S.step === 0) flash('Tap Smudge to talk');
}
