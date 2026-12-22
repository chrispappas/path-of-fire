// Pictures for the hunting game: a jointed cat seen from the side, the prey, and the scenery they cross.
// The cat and prey are smooth shapes turned into pixels once per animation frame (cinema/raster.ts) and kept.
import { Sheet, curl, limb, mix, oval, path, rgb, type Rgb, type Shape } from '../cinema/raster';
import { HUNT_H, HUNT_W, LEAVES, LOOP, box, canvas, drift, dusk, grass, scenery, type G } from './backdrop';
import { FRAMES, INK, PINK, catSheet, flipped, frame, type Act } from './catart';
import type { HuntSession, Mood } from './hunt';
import { catSize } from './progress';
import type { Season } from './seasons';
import { S } from './state';
import { seasonOf } from './story/steps';
import { hash } from './util';
import type { PreyKind } from './world';

export { HUNT_H, HUNT_W };
/** Where paws meet the ground. */
const FLOOR = 102;

/** Which frame the cat is on, and where its catch hangs. */
function catPose(s: HuntSession, now: number): [Act, number] {
  const loop = (act: Act, k: number): [Act, number] => [act, ((Math.floor(k) % FRAMES[act]) + FRAMES[act]) % FRAMES[act]];
  switch (s.phase) {
    case 'stalk': return s.moving ? loop('creep', s.gone / 1.4) : loop('freeze', now / 160);
    case 'windup': return loop('wiggle', s.t * 22);
    case 'leap': return ['leap', Math.min(5, Math.floor(s.leapDone * 6))];
    case 'chase': return loop('run', s.gone / 6.5);
    case 'caught': return s.t < 0.42 ? ['land', Math.min(2, Math.floor(s.t * 9))] : loop('carry', now / 140);
    case 'escaped': return s.v > 30 ? loop('run', s.gone / 6.5) : s.t < 0.35 && s.leapt ? ['land', Math.min(2, Math.floor(s.t * 9))] : loop('carry', now / 170);
  }
}

// ---- The prey ----

type PreyPose = 'eat' | 'nibble' | 'warn' | 'look' | 'run1' | 'run2' | 'limp';
const COAT: Record<PreyKind, [base: string, dark: string, pale: string]> = {
  mouse: ['#94704e', '#5e4430', '#d8bc98'], vole: ['#6e5038', '#44301f', '#a88a68'], squirrel: ['#b8602e', '#7a3a18', '#f0d8b0'],
  thrush: ['#94744e', '#5e4630', '#f0e2c0'], rabbit: ['#a89078', '#6c5844', '#ece0d0'], blackbird: ['#34303a', '#1a181e', '#4c4854'],
};
const preys = new Map<string, Sheet>();
/** Prey facing right, in canvas pixels, feet at 0, 0. */
function preySheet(kind: PreyKind, pose: PreyPose): Sheet {
  const key = kind + pose, hit = preys.get(key);
  if (hit) return hit;
  const [b, d, l] = COAT[kind].map(rgb) as [Rgb, Rgb, Rgb], sh = new Sheet(52, 48, 26, 38);
  const fur = (c: Rgb) => (_x: number, _y: number, _nx: number, ny: number) => (ny < -0.45 ? mix(c, 0xffffff, 0.16) : ny > 0.5 ? mix(c, INK, 0.22) : c);
  const fill = (shape: Shape | Shape[], c: Rgb = b) => sh.fill(shape, fur(c));
  const eye = (x: number, y: number) => { if (pose === 'limp') sh.rect(26 + x - 1, 38 + y, 2, 1, INK); else { sh.rect(26 + x, 38 + y, 1, 1, INK); if (pose === 'look') sh.rect(26 + x, 38 + y - 1, 1, 1, 0xffffff); } };
  const up = pose === 'look', run = pose === 'run1' || pose === 'run2', s2 = pose === 'run2', low = pose === 'eat' ? 0 : pose === 'nibble' ? 1 : -1.5;
  if (kind === 'thrush' || kind === 'blackbird') {
    const beak = rgb(kind === 'blackbird' ? '#f0a020' : '#c89a50');
    if (run) { // flying
      const w = s2 ? 7 : -9;
      fill(path('M-6 -6L-14 -4L-13 -8Z'), d); fill(path(`M-3 -7L${-7} ${-7 + w}L4 -8Z`), d);
      fill(oval(0, -7, 6.5, 3.4)); fill(oval(6, -9, 3, 2.8)); sh.rect(34, 29, 3, 1, beak); eye(7, -10);
      fill(path(`M-2 -8L${-5} ${-8 + w}L5 -8Z`), mix(b, d, 0.5));
    } else {
      const hx = up ? 3 : 6, hy = up ? -14 : pose === 'warn' ? -11 : -6 + low * 1.4;
      sh.rect(25, 35, 1, 3, beak); sh.rect(28, 35, 1, 3, beak);
      fill(path(up ? 'M-3 -6L-12 0L-10 -5Z' : 'M-4 -7L-14 -9L-13 -6Z'), d);
      fill(up ? oval(0, -8, 4.8, 6, 0.3) : oval(0, -7, 6.5, 4.4, -0.1)); fill(oval(hx, hy, 3.4, 3.1));
      sh.fill(up ? oval(2.5, -7, 2.6, 4) : oval(3, -5, 4, 2.4), l, { clip: true });
      if (kind === 'thrush') for (const [x, y] of up ? [[2, -9], [4, -7], [2, -5]] : [[2, -5], [4, -6], [5, -4]]) sh.rect(26 + x!, 38 + y!, 1, 1, d);
      sh.fill(oval(-2, up ? -8 : -8, 3.6, up ? 4 : 2.4, 0.2), mix(b, d, 0.5), { clip: true });
      const [bx, by] = [Math.round(hx + 3), Math.round(hy)];
      sh.rect(26 + bx, 38 + by, 3, 1, beak); eye(Math.round(hx + 1), Math.round(hy) - 1);
    }
  } else if (kind === 'rabbit') {
    if (up) {
      fill(oval(-5, -3, 3, 2.6), l); fill([oval(-1, -7, 6.5, 7), oval(1, -13, 4.8, 6)]); sh.fill(oval(4, -10, 2.4, 5), l, { clip: true });
      fill(limb([1, -22, 1.6], [-1, -33, 1.7]), d); fill(limb([4, -22, 1.6], [4, -34, 1.7])); sh.fill(limb([4, -24, 0.6], [4, -32, 0.6]), PINK);
      fill(oval(4, -20, 4.8, 4.2)); fill(limb([4, -11, 1.6], [6, -7, 1.5])); fill(oval(1, -1.6, 5.5, 1.8), l); eye(6, -21); sh.rect(34, 18, 1, 1, PINK);
    } else {
      const y = run ? -9 : -7, hx = run ? 11 : 9, hy = run ? -12 : pose === 'warn' ? -13 : -6 + low;
      if (run) {
        fill(s2 ? limb([-6, -7, 3], [-15, -3, 1.8]) : limb([-6, -6, 3], [2, -1, 1.8]), d);
        fill(s2 ? limb([6, -7, 2], [15, -4, 1.6]) : limb([6, -7, 2], [1, -2, 1.6]), d);
      } else { fill(limb([7, -5, 1.8], [8, -1, 1.5])); fill(oval(-3, -1.6, 6, 1.8), d); }
      fill(oval(-10, y - 1, 3, 3), l); fill([oval(-3, y, 8.5, run ? 5.4 : 7), oval(4, y + 1, 6, 5)]);
      if (run || pose === 'limp') { fill(limb([hx - 2, hy - 3, 1.6], [hx - 12, hy - 6, 1.7]), d); fill(limb([hx - 1, hy - 2, 1.5], [hx - 12, hy - 3, 1.6])); }
      else { const t = pose === 'warn' ? 0 : -4; fill(limb([hx - 2, hy - 3, 1.6], [hx - 3 + t, hy - 13 - t, 1.7]), d); fill(limb([hx, hy - 3, 1.5], [hx + 0.5 + t, hy - 13 - t, 1.7])); }
      fill(oval(hx, hy, 4.8, 4)); eye(Math.round(hx + 1), Math.round(hy) - 1); sh.rect(26 + Math.round(hx + 4), 38 + Math.round(hy), 1, 1, PINK);
    }
  } else if (kind === 'squirrel') {
    const t = pose === 'warn' || pose === 'nibble' ? 1 : 0;
    fill(run ? curl([-6, -5, 2], [-12, -7 - (s2 ? 2 : 0), 3.6], [-20, -7 + (s2 ? 2 : 0), 3]) : pose === 'limp' ? curl([-5, -3, 2], [-11, -2, 3.2], [-18, -3, 2.6]) : curl([-4, -3, 2.4], [-10, -7, 3.6], [-9, -15, 4], [-13 - t, -20 - t, 2.6]), mix(b, d, 0.35));
    if (up) {
      fill(oval(-1, -6, 4.8, 6)); sh.fill(oval(2.5, -6, 2, 4), l, { clip: true }); fill(oval(2, -14, 3.8, 3.4)); fill(path('M0 -16L0 -21L3 -17Z'), d); fill(path('M3 -16L4 -21L5 -16Z')); fill(limb([2, -8, 1.2], [5, -7, 1.1])); eye(3, -15);
    } else {
      const hx = 7, hy = run ? -8 : pose === 'warn' ? -9 : -5 + low * 0.7;
      if (run) { fill(limb([-3, -4, 1.8], [s2 ? -9 : 0, -1, 1.2]), d); fill(limb([4, -4, 1.5], [s2 ? 10 : 2, -1, 1.1]), d); }
      fill(oval(0, run ? -5.5 : -5, 6.5, run ? 3.4 : 4.6)); sh.fill(oval(2, -2, 5, 1.6), l, { clip: true }); fill(oval(hx, hy, 3.6, 3)); fill(path(`M${hx - 2} ${hy - 2}L${hx - 2} ${hy - 6}L${hx + 1} ${hy - 2}Z`), d); eye(hx + 1, Math.round(hy) - 1);
    }
  } else { // mouse or vole: the vole is rounder, with a stub of a tail and tiny ears
    const vole = kind === 'vole', ear = vole ? 1.2 : 2.2, tail = vole ? 5 : 12;
    sh.fill(curl([-5, -2, 0.7], [-5 - tail / 2, run && s2 ? -5 : -1.5, 0.7], [-5 - tail, run ? -4 : -2.5, 0.6]), vole ? d : PINK);
    if (up) {
      fill(oval(0, -5, 4.4, 5)); sh.fill(oval(2.5, -5, 1.8, 3.4), l, { clip: true }); fill(oval(-0.5, -13.5, ear, ear), d); fill(oval(2.5, -11, 3.4, 2.9)); fill(oval(2.5, -14, ear, ear), mix(b, PINK, 0.4)); sh.rect(29, 32, 2, 1, PINK); eye(4, -12); sh.rect(32, 27, 1, 1, PINK);
    } else {
      const hx = 5.5, hy = run ? -5 : pose === 'warn' ? -6 : -3.4 + low * 0.4;
      if (run) { sh.rect(26 + (s2 ? -7 : -2), 36, 3, 1, PINK); sh.rect(26 + (s2 ? 7 : 2), 36, 3, 1, PINK); }
      fill(oval(-0.5, run ? -4.4 : -4.2, 6, run ? 3 : vole ? 4.6 : 4)); fill(oval(hx, hy, 3.6, 2.7)); fill(oval(hx - 2, hy - 2.6, ear, ear), mix(b, PINK, 0.4)); eye(Math.round(hx + 1), Math.round(hy) - 1); sh.rect(26 + 9, 38 + Math.round(hy), 1, 1, PINK);
    }
  }
  sh.outline(mix(d, INK, 0.65));
  preys.set(key, sh);
  return sh;
}
function preyPose(m: Mood, moodT: number, now: number): PreyPose {
  if (m === 'feed') return (now / 170 | 0) % 7 < 4 && (now / 170 | 0) % 2 ? 'nibble' : 'eat';
  return m === 'warn' ? 'warn' : m === 'look' ? 'look' : m === 'caught' ? 'limp' : (moodT * 14 | 0) % 2 ? 'run2' : 'run1';
}

// ---- The scenery ----

/** The squirrel's tree, seen close up: the trunk fills the right, branches reach left. Repeats up the tree. */
const TREE_H = 256, BARK = 128;
function paintTree(g: G) {
  ['#5d8f4a', '#548543'].forEach((c, i) => box(g, 0, i * 128, HUNT_W, 128, c));
  /** Repeated above and below, so the loop has no seam. */
  const wrap = (f: (o: number) => void) => { for (const o of [-TREE_H, 0, TREE_H]) f(o); };
  const leaf = (x: number, y: number, r: number, c: string) => wrap((o) => { for (let j = -r; j <= r; j++) { const w = Math.round(r * 1.3 * Math.sqrt(1 - (j / r) ** 2)); box(g, x - w, y + j + o, w * 2, 1, c); } });
  for (let i = 0; i < 46; i++) leaf(hash(i, 90) * HUNT_W, hash(i, 91) * TREE_H, 9 + (hash(i, 92) * 9 | 0), ['#477f3a', '#64984e', '#73a859'][i % 3]!);
  box(g, BARK, 0, 74, TREE_H, '#4e3a28'); box(g, BARK, 0, 3, TREE_H, '#7d6244'); box(g, BARK + 3, 0, 6, TREE_H, '#604932'); box(g, BARK + 60, 0, 14, TREE_H, '#35261a');
  for (let i = 0; i < 90; i++) { const x = BARK + 5 + hash(i, 93) * 62, y = hash(i, 94) * TREE_H, h = 5 + hash(i, 95) * 14; wrap((o) => box(g, x, y + o, 1 + (i % 2), h, i % 3 ? '#3c2b1d' : '#6a5036')); }
  for (const y of [40, 150, 215]) { // branches behind the trunk's far side
    wrap((o) => { box(g, BARK + 72, y + o, 40, 6, '#443223'); box(g, BARK + 72, y + o, 40, 1, '#6a5036'); });
    for (let k = 0; k < 7; k++) leaf(BARK + 84 + k * 5, y - 4 + hash(k, y, 96) * 14, 8, k % 2 ? '#3f7434' : '#4f8c3e');
  }
}
const trees = new Map<Season, HTMLCanvasElement>();
const climbs = new WeakMap<HuntSession, number>();
/** The chase up the tree: the same animations turned on end, claws to the bark. */
function drawClimb(g: G, s: HuntSession, now: number, dt: number, size: number) {
  const season = seasonOf();
  let art = trees.get(season);
  if (!art) trees.set(season, (art = canvas(paintTree, season, HUNT_W, TREE_H)));
  const was = climbs.get(s) ?? s.x - 12, cam = was + (s.x - was) * Math.min(1, dt * 7);
  climbs.set(s, cam);
  const o = ((Math.round(cam) % TREE_H) + TREE_H) % TREE_H;
  g.drawImage(art, 0, o); g.drawImage(art, 0, o - TREE_H);
  /** Draw a sheet nose up, feet against the trunk, `up` pixels up the tree. */
  const cling = (sh: Sheet, up: number, off: number) => { g.save(); g.translate(BARK - 96 - Math.round(off), Math.round(80 - (up - cam))); g.rotate(-Math.PI / 2); sh.draw(g as never, 0, 100, 200); g.restore(); };
  cling(preySheet('squirrel', (s.moodT * 14 | 0) % 2 ? 'run2' : 'run1'), s.prey.x, 0);
  const [act, i] = s.phase === 'leap' ? catPose(s, now) : ['run', Math.floor(s.gone / 6.5) % FRAMES.run] as [Act, number];
  cling(catSheet('rusty', act, i, size), s.x, s.y * 0.5);
  if (s.v > 30) for (let j = 0; j < 7; j++) { const k = (now / 500 + hash(j, 97)) % 1; box(g, BARK - 3 - k * 14 * hash(j, 98), 96 + k * 40 - j * 5, 2, 1, j % 2 ? '#7d6244' : '#4e3a28'); } // bits of bark
}

function leafLitter(g: G, x0: number, x1: number, stir: number, now: number) {
  for (let i = 0; i < (x1 - x0) * 1.7; i++) {
    const x = x0 + hash(i, x0 | 0, 72) * (x1 - x0), y = FLOOR - 5 + hash(i, x0 | 0, 73) * 13, near = stir > -1e3 && Math.abs(x - stir) < 9 && hash(i, 74) > 0.6;
    const hop = near ? Math.abs(Math.sin(now / 70 + i)) * 4 : 0;
    box(g, x, y - hop, 3, 1, LEAVES[i % 5]!); box(g, x + 1, y - 1 - hop, 2, 1, LEAVES[(i + 1) % 5]!);
  }
  box(g, x0 + 4, FLOOR + 1, 12, 1, '#4a3322'); box(g, x0 + 9, FLOOR, 5, 1, '#6a4c32'); // twigs
  box(g, x1 - 13, FLOOR + 5, 10, 1, '#4a3322');
}

/** A mark over the prey's head: "?" as its ears prick, "!" when it looks. */
function mark(g: G, x: number, y: number, m: Mood) {
  if (m !== 'warn' && m !== 'look') return;
  const c = m === 'look' ? '#ff5a3a' : '#ffd45a', rows = m === 'look' ? ['##', '##', '##', '..', '##'] : ['.##.', '#..#', '..#.', '....', '..#.'];
  const px = Math.round(x - rows[0]!.length);
  for (const [o, col] of [[1, '#1a1008'], [0, c]] as const) rows.forEach((r, j) => [...r].forEach((ch, i) => { if (ch === '#') box(g, px + i * 2 + o, y + j * 2 + o, 2, 2, col); }));
}

/** Where the view starts, easing after the cat once it runs. */
const views = new WeakMap<HuntSession, number>();

export function drawHunt(g: G, s: HuntSession, now: number, dt: number) {
  const size = catSize('me') === 'app' ? 0.42 : 0.47;
  if (s.inTree) { drawClimb(g, s, now, dt, size); return dusk(g); }
  const season = seasonOf(), map = S.map, [far, ground] = scenery(map, season);
  const want = Math.max(0, s.phase === 'chase' || s.leapt ? s.x - 120 : 0), was = views.get(s) ?? 0;
  const exact = was + (want - was) * Math.min(1, dt * 6), cam = Math.round(exact);
  views.set(s, exact);
  const tile = (c: HTMLCanvasElement, by: number) => { const o = -(Math.round(by) % LOOP); g.drawImage(c, o, 0); if (o + LOOP < HUNT_W) g.drawImage(c, o + LOOP, 0); };
  tile(far, cam * 0.4); tile(ground, cam);

  const catX = s.x - cam, preyX = s.prey.x - cam, chest = catX - 12;
  const near = s.patches.map((p) => ({ ...p, x0: p.x0 - cam, x1: p.x1 - cam })).filter((p) => p.x1 > -10 && p.x0 < HUNT_W + 10);
  for (const p of near) {
    if (p.kind === 'grass') grass(g, p.x0 + 1, p.x1 - 1, FLOOR - 3, 17, chest, now, season, 0, s.gusting);
    else leafLitter(g, p.x0, p.x1, s.moving && s.y === 0 ? chest : -1e4, now);
  }

  // Shadows, then the prey, then the cat.
  const shade = (x: number, w: number, h: number) => { const k = Math.max(0.4, 1 - h / 60); box(g, x - (w * k) / 2, FLOOR - 1, w * k, 3, '#0004'); box(g, x - (w * k) / 2 + 3, FLOOR + 2, w * k - 6, 1, '#0003'); };
  const held = s.phase === 'caught' && s.t > 0.42, [act, i] = catPose(s, now);
  shade(catX - 46 * size, 88 * size, s.y);
  if (!held) {
    const { mood } = s.prey, sheet = preySheet(s.kind, preyPose(mood, s.moodT, now)), hop = mood === 'flee' && s.temper.chase ? Math.abs(Math.sin(s.moodT * 16)) * (s.kind === 'rabbit' ? 6 : 2) : 0;
    shade(preyX, s.kind === 'rabbit' ? 20 : 13, s.prey.y);
    // It feeds side-on with its back to you, and turns round to look.
    (mood === 'look' ? flipped(sheet) : sheet).draw(g as never, Math.round(preyX), Math.round(FLOOR - s.prey.y - hop), HUNT_H);
    mark(g, preyX, FLOOR - (s.kind === 'rabbit' ? 48 : 34), mood);
  }
  if (held) { // hanging from its jaws, behind its muzzle
    const f = frame('carry', i), drop = s.kind === 'rabbit' ? 13 : 7;
    preySheet(s.kind, 'limp').draw(g as never, Math.round(catX + (f.head[0] + 16) * size), Math.round(FLOOR + 1 + (f.head[1] + 9) * size) + drop, HUNT_H);
  }
  catSheet('rusty', act, i, size).draw(g as never, Math.round(catX), Math.round(FLOOR + 1 - s.y), HUNT_H);
  for (const p of near) if (p.kind === 'grass') grass(g, p.x0, p.x1, FLOOR + 5, 15, chest, now, season, 1, s.gusting);

  // Dust where it lands, and at its heels when it runs.
  const dust = (x: number, k: number, n: number) => { for (let j = 0; j < n; j++) { const a = hash(j, 80) * Math.PI, r = k * (8 + hash(j, 81) * 12); g.globalAlpha = Math.max(0, 1 - k); box(g, x + Math.cos(a) * r, FLOOR - Math.sin(a) * r * 0.5, 2, 2, '#d8c8a0'); } g.globalAlpha = 1; };
  if ((s.phase === 'caught' || (s.phase === 'escaped' && s.leapt)) && s.t < 0.5) dust(catX, s.t * 2, 14);
  if (s.phase === 'chase') for (const o of [0, 0.33, 0.66]) { const k = (s.t * 2.5 + o) % 1; dust(catX - 34 - k * 22, k, 4); }

  drift(g, now, season, cam);

  // A gust from the prey to you, for a cat who can scent it.
  if (s.gusting && s.phase === 'stalk') for (let j = 0; j < 9; j++) {
    const p = (now / 1000 * (1 + hash(j, 86) * 0.5) + hash(j, 87)) % 1, x = HUNT_W + 40 - p * (HUNT_W + 90), y = 40 + hash(j, 88) * 62;
    g.globalAlpha = 0.55 * Math.sin(p * Math.PI);
    for (let k = 0; k < 30; k += 3) box(g, x + k, y + Math.sin(k * 0.2 + j) * 1.5, 3, 1, '#ffffff');
    g.globalAlpha = 1;
  }

  dusk(g);
  // The edges redden as it grows alarmed.
  if (s.alarm > 0.3 && s.phase === 'stalk') { g.globalAlpha = (s.alarm - 0.3) * 0.7; for (const [x, y, w, h] of [[0, 0, HUNT_W, 3], [0, HUNT_H - 3, HUNT_W, 3], [0, 0, 3, HUNT_H], [HUNT_W - 3, 0, 3, HUNT_H]]) box(g, x!, y!, w!, h!, '#ff4020'); g.globalAlpha = 1; }
}
