// Pictures for battles: two cats facing off, acting out each move and each blow they take, with any allies behind.
// The cats are drawn by catart.ts. The rules (battle.ts) say who is doing what and since when; this works out the rest.
import { HORIZON, HUNT_W, LOOP, blob, box, canvas, drift, grass, scenery, type G } from './backdrop';
import { TIMING, type BattleSession, type Side } from './battle';
import { FRAMES, catSheet, flipped, type Act } from './catart';
import { CATS } from './data/cats';
import { PAL } from './data/palettes';
import { catSize } from './progress';
import type { Season } from './seasons';
import { S } from './state';
import { here, seasonOf } from './story/steps';
import { clamp, hash } from './util';
import type { Size } from './sprites';

export const BATTLE_W = HUNT_W, BATTLE_H = 128;
const SCALE: Record<Size, number> = { kit: 0.4, app: 0.52, adult: 0.58, big: 0.66 };
/** Where each side's nose and paws are when it stands its ground. */
const HOME = { p: { x: 90, y: 107 }, f: { x: 150, y: 104 } }, GAP = HOME.f.x - HOME.p.x;

/** What a cat looks like at one moment: its frame, and how far it has moved toward its foe and off the ground. */
interface Pose { act: Act; i: number; x: number; y: number }
const ease = (k: number) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const part = (t: number, a: number, b: number) => clamp((t - a) / (b - a), 0, 1);
const once = (act: Act, k: number) => Math.min(FRAMES[act] - 1, Math.floor(k * FRAMES[act]));
const loop = (act: Act, k: number) => Math.floor(k) % FRAMES[act];

/** A move, `t` ms in. Everything lines up on TIMING[m].hit, the moment the rules land the blow. */
function moving(m: string, t: number): Pose | null {
  const time = TIMING[m];
  if (!time || t < 0 || t >= time.ms) return null;
  const { hit, ms } = time;
  const run = (to: number, till: number, act: Act = 'run'): Pose => ({ act, i: loop(act, t / 38), x: to * ease(t / till), y: 0 });
  /** Springing back to its own ground. */
  const back = (from: number, start: number): Pose => { const k = part(t, start, ms); return { act: 'evade', i: once('evade', k), x: from * (1 - ease(k)), y: Math.sin(k * Math.PI) * 9 }; };
  switch (m) {
    case 'scratch': {
      const at = GAP - 15;
      if (t < 170) return run(at, 190);
      if (t < hit + 190) return { act: 'swipe', i: t < hit - 60 ? 0 + +(t > 220) : t < hit + 20 ? 2 : t < hit + 120 ? 3 : 4, x: at, y: 0 };
      return back(at, hit + 190);
    }
    case 'tackle': {
      const at = GAP + 8;
      if (t < hit) return { ...run(1, 1, 'barge'), x: at * (t / hit) ** 1.6 };
      if (t < hit + 130) return { act: 'barge', i: 2, x: at + 8 * ease((t - hit) / 130), y: 0 };
      return back(at + 8, hit + 130);
    }
    case 'pounce': {
      const at = GAP - 2, up = 190;
      if (t < up) return { act: 'wiggle', i: loop('wiggle', t / 32), x: -6 * ease(t / up), y: 0 };
      if (t < hit) { const k = part(t, up, hit); return { act: 'leap', i: once('leap', k * 0.85), x: -6 + (at + 6) * k, y: Math.sin(k * Math.PI * 0.86) * 32 }; }
      if (t < hit + 260) return { act: 'grapple', i: loop('grapple', t / 55), x: at, y: 3 };
      return back(at, hit + 260);
    }
    case 'bellyrake': {
      const at = GAP + 22;
      if (t < 170) return run(at - 26, 190);
      if (t < hit - 60) return { act: 'land', i: once('land', part(t, 170, hit - 60)), x: at - 26 * (1 - part(t, 170, hit - 60)), y: 0 };
      if (t < hit + 280) return { act: 'rake', i: loop('rake', t / 32), x: at, y: 0 };
      if (t < hit + 400) return { act: 'roll', i: once('roll', part(t, hit + 280, hit + 400)), x: at - 30 * part(t, hit + 280, hit + 400), y: 0 };
      return back(at - 30, hit + 400);
    }
    case 'crush': {
      const at = GAP - 12;
      if (t < 170) return { ...run(at, 330), act: 'creep', i: loop('creep', t / 28) };
      if (t < hit + 170) return { act: 'slam', i: t < 230 ? 0 : t < hit - 70 ? 1 : t < hit ? 2 : t < hit + 110 ? 3 : 4, x: at * ease(t / 330), y: 0 };
      return back(at, hit + 170);
    }
    case 'hiss': return { act: 'hiss', i: t < 210 ? once('hiss', (t / 210) * 0.5) : t > ms - 120 ? 1 : 2 + loop('hiss', t / 50) % 4, x: 5 * ease(t / 200) * (1 - part(t, ms - 150, ms)), y: 0 };
    case 'taunt': return { act: 'sneer', i: loop('sneer', t / 90), x: 0, y: 0 };
    case 'herb': return { act: 'lick', i: loop('lick', t / 85), x: 0, y: 0 };
  }
  return null;
}
/** Taking a blow, or slipping out of its way. */
function reacting(s: Side, now: number): Pose | null {
  const r = s.react, t = r ? now - r.at : -1;
  if (!r || t < 0) return null;
  if (r.how === 'evade') {
    if (t > 520) return null;
    const out = ease(t / 230), home = ease(part(t, 330, 520));
    return { act: 'evade', i: t < 60 ? 0 : t < 140 ? 1 : t < 230 ? 2 : 3, x: -24 * out * (1 - home), y: Math.sin(part(t, 40, 240) * Math.PI) * 16 };
  }
  if (r.how === 'roll') {
    if (t > 720) return null;
    const k = part(t, 0, 430), home = ease(part(t, 520, 720));
    return { act: k < 1 ? 'roll' : 'hurt', i: k < 1 ? once('roll', k) : 2 + +(t > 570), x: -28 * (1 - (1 - k) ** 2) * (1 - home), y: Math.sin(k * Math.PI) * 13 };
  }
  if (t > 420) return null;
  return { act: 'hurt', i: once('hurt', t / 420), x: -10 * Math.sin(Math.sqrt(t / 420) * Math.PI), y: 0 };
}

/** Everything one side is doing right now. */
export function poseOf(b: BattleSession, who: 'p' | 'f', now: number): Pose {
  const s = b.fx[who], end = b.fx.over, mine = who === 'p', slow = mine ? 130 : 145, idle = (act: Act, x = 0): Pose => ({ act, i: loop(act, now / slow), x, y: 0 });
  const act = s.act && moving(s.act.m, now - s.act.at), hurt = reacting(s, now);
  // Winning and losing wait for the last blow to play out.
  if (end && now > end.at) {
    const t = now - end.at, won = end.win === mine;
    if (won) return act ?? idle('carry');
    if (mine) return hurt && t < 380 ? hurt : { act: 'down', i: loop('down', now / 190), x: -20, y: 0 };
    if (hurt && t < 450) return hurt;
    const gone = Math.max(0, t - 450);
    // The beaten foe backs off, then turns tail. A sparring partner just flops down.
    if (b.opt.spar) return { act: 'down', i: loop('down', now / 190), x: -12, y: 0 };
    if (gone < 300) return { act: 'creep', i: FRAMES.creep - 1 - loop('creep', gone / 40), x: -gone * 0.05, y: 0 };
    return { act: 'run', i: loop('run', gone / 42), x: -15 - (gone - 300) * 0.24, y: 0 };
  }
  if (act) return act;
  if (hurt) return hurt;
  const buffs = mine ? b.pB : b.fB, hp = mine ? S.hp / S.max : b.F.hp / b.F.max;
  if (buffs.lunged) return idle('stretch', 10);
  if (buffs.ev) return idle('ready');
  return idle(hp < 0.3 ? 'tired' : 'guard');
}

// ---- Effects ----

/** 0 to 9, three wide and five tall. */
const DIGITS = ['111101101101111', '010110010010111', '111001111100111', '111001111001111', '101101111001001', '111100111001111', '111100111101111', '111001010010010', '111101111101111', '111101111001111'];
/** A number in chunky pixels with a dark edge, centred on x. */
function number(g: G, n: number, x: number, y: number, c: string) {
  const t = String(n), left = Math.round(x - t.length * 4);
  for (const [o, col] of [[1, '#1a1008'], [0, c]] as const) [...t].forEach((ch, j) => [...DIGITS[+ch]!].forEach((on, k) => { if (on === '1') box(g, left + j * 8 + (k % 3) * 2 + o, y + ((k / 3) | 0) * 2 + o, 2, 2, col); }));
}

/** Where a blow lands: claw marks (or soft puffs when claws are in), a burst, and tufts of the struck cat's fur. */
function impact(g: G, m: string, t: number, x: number, y: number, dir: number, pal: string, soft: boolean) {
  if (t < 0 || t > 700) return;
  const heavy = m === 'crush' || m === 'tackle' || m === 'pounce', k = t / 260;
  if (k < 1 && heavy) for (let j = 0; j < 10; j++) { // a starburst
    const a = (j / 10) * Math.PI * 2 + 0.3, r0 = 4 + k * 14, r1 = r0 + 6 * (1 - k);
    for (let r = r0; r < r1; r += 1.5) box(g, x + Math.cos(a) * r, y + Math.sin(a) * r * 0.8, 2, 2, j % 2 ? '#fff6d8' : '#ffd45a');
  }
  if (k < 1 && !soft && (m === 'scratch' || m === 'bellyrake' || m === 'bite')) {
    g.globalAlpha = 1 - k * k;
    const up = m === 'bellyrake', reach = Math.min(1, k * 3.5);
    for (let c = 0; c < 3; c++) for (let j = 0; j < 20 * reach; j++) { // three curved claw lines
      const u = j / 20, cx = x + dir * (c * 6 - 9 + Math.sin(u * 2.6) * 7), cy = y + (up ? 11 - j : j - 10) + c;
      box(g, cx, cy, u > 0.15 && u < 0.8 ? 2 : 1, 1, '#ffffff');
    }
    g.globalAlpha = 1;
  }
  if (soft && k < 1) { g.globalAlpha = 1 - k; for (let j = 0; j < 7; j++) box(g, x + Math.cos(j * 0.9) * k * 16, y + Math.sin(j * 0.9) * k * 11, 3, 3, '#f4ecd2'); g.globalAlpha = 1; }
  const p = PAL[pal]!, s = t / 1000;
  for (let j = 0; j < (soft ? 4 : 10); j++) { // fur flying, then drifting down
    const vx = dir * (10 + hash(j, 120) * 46) - 8, vy = -26 - hash(j, 121) * 40, fx = x + vx * s + Math.sin(s * 9 + j) * 2, fy = Math.min(106, y + vy * s + 95 * s * s);
    g.globalAlpha = Math.min(1, (700 - t) / 250);
    box(g, fx, fy, j % 3 ? 2 : 3, 1, j % 2 ? p.b : p.l);
    g.globalAlpha = 1;
  }
}
function dust(g: G, x: number, y: number, k: number, n: number, seed: number) {
  if (k < 0 || k > 1) return;
  g.globalAlpha = (1 - k) * 0.9;
  for (let j = 0; j < n; j++) { const a = hash(j, seed, 80) * Math.PI, r = k * (8 + hash(j, seed, 81) * 13); box(g, x + Math.cos(a) * r, y - Math.sin(a) * r * 0.45, 2, 2, '#d8c8a0'); }
  g.globalAlpha = 1;
}

// ---- The scene ----

/** ShadowClan's marsh: black pools and reeds, painted over the ground. */
const marshes = new Map<Season, HTMLCanvasElement>();
function marsh(season: Season) {
  let c = marshes.get(season);
  if (!c) marshes.set(season, (c = canvas((g) => {
    for (let i = 0; i < 90; i++) blob(g, hash(i, 130) * LOOP, HORIZON + 4 + hash(i, 131) * 62, 14 + hash(i, 132) * 18, 1.5 + hash(i, 133) * 2.5, i % 2 ? '#3d5230' : '#4a5a34');
    for (let i = 0; i < 9; i++) {
      const x = i * 54 + hash(i, 134) * 24, y = HORIZON + 9 + (i % 3) * 12, r = 17 + hash(i, 135) * 12;
      blob(g, x, y, r + 2, 4.5, '#2a3a26'); blob(g, x, y, r, 3.4, '#2c4450'); blob(g, x - 4, y - 1, r * 0.5, 1, '#5c7c88');
      for (let k = 0; k < 6; k++) { const rx = x + r - 4 + k * 3, h = 9 + hash(i, k, 136) * 11; box(g, rx, y - h, 1, h + 2, k % 2 ? '#6a7a3c' : '#4c6030'); if (k % 2) box(g, rx - 0.5, y - h - 3, 2, 4, '#5a3a20'); }
    }
  }, season)));
  return c;
}

export function drawBattle(g: G, b: BattleSession, now: number) {
  const season = seasonOf(), [far, ground] = scenery(S.map, season), fx = b.fx, soft = !!b.opt.spar;
  // A blow rattles the whole view for a moment.
  const jolt = now < fx.jolt.till ? Math.sin(now / 11) * fx.jolt.by * ((fx.jolt.till - now) / 240) : 0;
  g.fillStyle = '#1a2a16'; g.fillRect(0, 0, BATTLE_W, BATTLE_H);
  g.save(); g.translate(Math.round(jolt), Math.round(jolt * 0.4));
  g.drawImage(far, -60, 0); g.drawImage(ground, -110, 0);
  if (b.opt.marsh) g.drawImage(marsh(season), -40, 0);
  for (let i = 0; i < 5; i++) blob(g, 120 + (i - 2) * 6, HOME.p.y - 1 + (i % 2) * 2, 84 - i * 9, 7 - i, i % 2 ? '#00000014' : '#0000000e'); // trampled ground
  if (b.opt.marsh || S.map !== 'camp') for (const [x0, x1] of [[-6, 34], [204, 246]] as const) grass(g, x0, x1, BATTLE_H + 3, 17, -99, now, season, 2);
  // Night darkens the place more than the fighters, so dark cats still show.
  const nt = here().night, dark = Math.max(b.opt.night ? 0.5 : 0, (typeof nt === 'function' ? nt() : nt) ?? 0), night = (k: number) => { if (dark > 0) box(g, -8, -4, BATTLE_W + 16, BATTLE_H + 8, `rgba(10,18,56,${dark * k})`); };
  night(0.85);

  const shade = (x: number, y: number, w: number, h: number) => { const k = Math.max(0.45, 1 - h / 60); box(g, x - (w * k) / 2, y - 2, w * k, 4, '#0004'); box(g, x - (w * k) / 2 + 4, y + 2, w * k - 8, 1, '#0003'); };
  /** One cat, its nose at x. `dir` 1 faces right. */
  const cat = (pal: string, k: number, p: Pose, x: number, y: number, dir: number, lit: number) => {
    shade(x - dir * 42 * k, y, 84 * k, p.y);
    const sh = catSheet(pal, p.act, p.i, k);
    (dir > 0 ? sh : flipped(sh)).draw(g as never, Math.round(x), Math.round(y - p.y), BATTLE_H + 8, lit, 0xffffff);
  };

  // Allies stand behind you, and dash across when they join in.
  (b.opt.ally ?? []).forEach((id, n) => {
    const a = fx.ally?.id === id ? fx.ally : null, t = a ? now - a.at : -1, hit = TIMING.ally!.hit, home = 62 - n * 34, y = 92 - n * 3, to = HOME.f.x - 6;
    let p: Pose = { act: 'guard', i: loop('guard', now / 150 + n * 3), x: home, y: 0 }, dir = 1;
    if (t >= 0 && t < hit) { const k = t / hit; p = k < 0.6 ? { act: 'run', i: loop('run', t / 38), x: home + (to - home) * k, y: 0 } : { act: 'leap', i: once('leap', (k - 0.6) * 2.2), x: home + (to - home) * k, y: Math.sin(((k - 0.6) / 0.4) * Math.PI * 0.8) * 18 }; }
    else if (t >= hit && t < hit + 160) p = { act: 'grapple', i: loop('grapple', t / 50), x: to, y: 4 };
    else if (t >= hit + 160 && t < TIMING.ally!.ms) { const k = part(t, hit + 160, TIMING.ally!.ms); dir = k < 0.92 ? -1 : 1; p = { act: 'run', i: loop('run', t / 38), x: to + (home - to) * ease(k) - (dir < 0 ? 44 : 0), y: 0 }; }
    else if (fx.over?.win && now > fx.over.at) p = { ...p, act: 'carry', i: loop('carry', now / 150) };
    cat(CATS[id]!.pal, SCALE[catSize(id)] * 0.88, p, p.x, y, dir, 0);
  });

  const foe = () => {
    const p = poseOf(b, 'f', now), k = SCALE[b.F.cat ? catSize(b.F.cat) : 'adult'], away = p.act === 'run' && !!fx.over?.win;
    const flash = fx.f.flash > now ? 0.6 * ((fx.f.flash - now) / 130) : 0;
    // Running away, it has turned round: its nose is now where its tail was.
    cat(b.F.pal, k, p, HOME.f.x - p.x + (away ? 84 * k : 0), HOME.f.y, away ? 1 : -1, flash);
  };
  const me = () => { const p = poseOf(b, 'p', now); cat('rusty', SCALE[catSize('me')], p, HOME.p.x + p.x, HOME.p.y, 1, fx.p.flash > now ? 0.6 * ((fx.p.flash - now) / 130) : 0); };
  // Whoever is attacking is in front.
  const mine = fx.p.act?.at ?? -1, theirs = fx.f.act?.at ?? -1;
  if (theirs > mine) { me(); foe(); } else { foe(); me(); }

  for (const who of ['p', 'f'] as const) {
    const s = fx[who], dir = who === 'p' ? 1 : -1, home = HOME[who], other = who === 'p' ? HOME.f : HOME.p, a = s.act, t = a ? now - a.at : -1;
    if (a && t >= 0) {
      const { hit, ms } = TIMING[a.m] ?? { hit: 0, ms: 0 };
      if (a.m === 'hiss' && t > 160 && t < ms - 100) for (let j = 0; j < 12; j++) { // spit and fury
        const k = ((t - 160) / 330 + hash(j, 110)) % 1, spread = (hash(j, 111) - 0.5) * 26;
        g.globalAlpha = 1 - k; box(g, home.x + dir * (6 + k * 34), home.y - 21 + spread * k, 4, 1, '#ffffff'); g.globalAlpha = 1;
      }
      if (a.m === 'herb' && t < ms) for (let j = 0; j < 9; j++) { // healing: green motes and marigold petals rise
        const k = (t / 700 + hash(j, 112)) % 1;
        g.globalAlpha = Math.sin(k * Math.PI); box(g, home.x - 44 + hash(j, 113) * 46, home.y - 4 - k * 42, 2, 2, j % 3 ? '#8fe070' : '#ffb030'); g.globalAlpha = 1;
      }
      if (hit && a.m !== 'hiss') {
        dust(g, home.x + dir * 6, home.y, part(t, 20, 320) || -1, 6, 1);          // pushing off
        if (a.m === 'crush' || a.m === 'pounce') dust(g, other.x - dir * 6, other.y, part(t, hit, hit + 420) || -1, 18, 2); // coming down
        dust(g, home.x - dir * 14, home.y, part(t, ms - 60, ms + 260) || -1, 7, 3); // landing back home
      }
    }
    const r = s.react;
    if (r && r.how !== 'evade') {
      const x = home.x - dir * 12, up = now - r.at;
      impact(g, r.by, up, x, home.y - 22, -dir, who === 'p' ? 'rusty' : b.F.pal, soft);
      if (r.how === 'roll') dust(g, home.x - dir * 34, home.y, part(up, 380, 760) || -1, 14, 4);
      if (up >= 0 && up < 900) { g.globalAlpha = Math.min(1, (900 - up) / 250); number(g, r.d, x, home.y - 58 - 14 * (1 - (1 - up / 900) ** 3), who === 'p' ? '#ff8a6a' : '#fff0b0'); g.globalAlpha = 1; }
    }
  }
  drift(g, now, season);
  night(0.25);
  g.restore();
}
