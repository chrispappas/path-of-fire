// Pictures for the hunting game: a jointed cat seen from the side, the prey, and the scenery they cross.
// The cat and prey are smooth shapes turned into pixels once per animation frame (cinema/raster.ts) and kept.
import { Sheet, curl, limb, mix, oval, path, rgb, type Rgb, type Shape } from '../cinema/raster';
import { PAL } from './data/palettes';
import type { HuntSession, Mood } from './hunt';
import type { MapId } from './maps';
import { catSize } from './progress';
import { seasonal, tint, type Season } from './seasons';
import { S } from './state';
import { here, seasonOf } from './story/steps';
import { hash } from './util';
import type { PreyKind } from './world';

export const HUNT_W = 240, HUNT_H = 128;
/** Where paws meet the ground. */
const FLOOR = 102;
const INK = rgb('#0c0a14'), PINK = rgb('#d77a8a');

// ---- The cat ----

type P = [number, number];
/** One frame of the cat, facing right, in units of about 1/40 of its length; the ground is y = 0 and its nose about x = 0. */
interface Frame {
  hip: P; chest: P; head: P;
  /** Paws: near fore, far fore, near hind, far hind. */
  paws: [P, P, P, P];
  tail: P[];
  /** Ears laid back. */ flat?: boolean;
  /** Eyes narrowed in contentment. */ glad?: boolean;
}
type Act = 'creep' | 'freeze' | 'wiggle' | 'leap' | 'land' | 'run' | 'carry';
const FRAMES: Record<Act, number> = { creep: 12, freeze: 8, wiggle: 6, leap: 6, land: 3, run: 8, carry: 8 };

/** A walking paw: on the ground for the first 60% of its cycle, then lifted forward. */
function pace(home: number, phase: number, stride: number, lift: number): P {
  const p = ((phase % 1) + 1) % 1;
  return p < 0.6 ? [home + stride * (0.5 - p / 0.6), 0] : [home + stride * ((p - 0.6) / 0.4 - 0.5), -Math.sin(((p - 0.6) / 0.4) * Math.PI) * lift];
}
const turn = ([x, y]: P, [cx, cy]: P, a: number): P => [cx + (x - cx) * Math.cos(a) - (y - cy) * Math.sin(a), cy + (x - cx) * Math.sin(a) + (y - cy) * Math.cos(a)];

function frame(act: Act, i: number): Frame {
  const k = i / FRAMES[act], wave = Math.sin(k * Math.PI * 2), wave2 = Math.cos(k * Math.PI * 2);
  switch (act) {
    case 'creep': return { // belly to the ground, shoulders rolling
      hip: [-68, -21 + wave * 1.2], chest: [-28, -20 - wave * 1.2], head: [-11, -25 + wave2],
      paws: [pace(-20, k, 20, 7), pace(-20, k + 0.5, 20, 7), pace(-66, k + 0.3, 20, 6), pace(-66, k + 0.8, 20, 6)],
      tail: [[-80, -20], [-98, -10], [-116, -7 + wave * 1.5], [-132, -9 - wave * 2]],
    };
    case 'freeze': return { // pressed flat; only the tip of the tail moves
      hip: [-68, -19], chest: [-28, -17.5], head: [-11, -22], flat: true,
      paws: [[-10, 0], [-22, 0], [-60, 0], [-70, 0]],
      tail: [[-80, -17], [-98, -7], [-116, -5], [-130, -9 - Math.max(0, wave) * 8]],
    };
    case 'wiggle': return { // haunches up and swaying
      hip: [-66 + wave * 3, -27], chest: [-30, -16], head: [-12, -20],
      paws: [[-12, 0], [-20, 0], [-60 + wave * 2, 0], [-68 - wave * 2, 0]],
      tail: [[-78 + wave * 3, -28], [-94, -26 - wave * 4], [-108, -22 + wave * 7], [-120, -26 + wave * 9]],
    };
    case 'leap': { // pushing off, at full stretch, coming down
      const a = -0.5 + (i / (FRAMES.leap - 1)) * 0.95, mid: P = [-46, -26], r = (p: P) => turn(p, mid, a);
      const reach = Math.sin((i / (FRAMES.leap - 1)) * Math.PI);
      return {
        hip: r([-72, -25]), chest: r([-26, -27]), head: r([-7, -35]), flat: true,
        paws: [r([4 + reach * 5, -19]), r([-3 + reach * 5, -12]), r([-98 - reach * 8, -10]), r([-90 - reach * 8, -4])],
        tail: [r([-84, -28]), r([-102, -34]), r([-118, -40]), r([-132, -38])],
      };
    }
    case 'land': return { // front paws down on the catch, rump still coming
      hip: [-62, -36 + i * 5], chest: [-25, -18 + i], head: [-8, -21 + i], flat: true,
      paws: [[2, 0], [-6, 0], [-62 + i * 3, -9 + i * 4.5], [-70 + i * 3, -7 + i * 3.5]],
      tail: [[-74, -40 + i * 5], [-90, -52 + i * 5], [-104, -56 + i * 4], [-116, -50 + i * 3]],
    };
    case 'run': { // a bounding gallop: gathered, then stretched
      const s = wave, up = -Math.max(0, wave) * 5;
      return {
        hip: [-66 - s * 3, -30 + up - wave2 * 3], chest: [-28 + s * 2, -30 + up + wave2 * 3], head: [-7 + s * 3, -39 + up + wave2 * 2], flat: true,
        paws: [[-22 + s * 25, -4 - Math.max(0, wave2) * 9 + up * 0.7], [-29 + s * 25, -1 - Math.max(0, wave2) * 9 + up * 0.7],
          [-60 - s * 26, -3 - Math.max(0, -wave2) * 8 + up * 0.7], [-67 - s * 26, -1 - Math.max(0, -wave2) * 8 + up * 0.7]],
        tail: [[-80 - s * 3, -33 + up], [-98, -40 + up - wave2 * 4], [-114, -42 + up], [-130, -38 + up + wave2 * 6]],
      };
    }
    case 'carry': return { // standing tall with the catch
      hip: [-68, -36], chest: [-30, -37], head: [-9, -50 + wave * 0.8], glad: true,
      paws: [[-22, 0], [-30, 0], [-64, 0], [-73, 0]],
      tail: [[-80, -40], [-94, -52], [-98 + wave * 2, -68], [-90 + wave * 5, -80]],
    };
  }
}

const HEAD = 1.2;
const cats = new Map<string, Sheet>();
function catSheet(pal: string, act: Act, i: number, s: number): Sheet {
  const key = [pal, act, i, s].join();
  const hit = cats.get(key);
  if (hit) return hit;
  const p = PAL[pal]!, b = rgb(p.b), d = rgb(p.d), l = rgb(p.l), f = frame(act, i);
  const sh = new Sheet(Math.ceil(180 * s), Math.ceil(120 * s), Math.round(145 * s), Math.round(104 * s), s);
  const line = mix(d, INK, 0.45);
  /** Lit from above in three flat steps, with a tabby's stripes across it. */
  const fur = (base: Rgb, stripes = 0) => (x: number, y: number, nx: number, ny: number) => {
    const c = stripes && ny < 0.45 && Math.sin((x + y * 0.3) * 0.6) > 0.5 + Math.max(0, ny) * 0.4 ? mix(d, base, 0.2) : base;
    const k = -ny * 0.8 - nx * 0.2;
    return k > 0.5 ? mix(c, rgb('#ffd8a0'), 0.24) : k < -0.35 ? mix(c, INK, 0.2) : c;
  };
  const leg = (from: P, [px, py]: P, hind: boolean, far: boolean) => {
    // Knees bend forward on a hind leg (with the hock behind), elbows back on a foreleg.
    const base = far ? mix(b, INK, 0.3) : b, my = (from[1] + py) / 2, mx = (from[0] + px) / 2, slack = Math.max(0, 26 - Math.hypot(from[0] - px, from[1] - py)) * 0.35;
    const shape = hind ? limb([from[0], from[1], 10], [mx + 5 + slack, my, 7], [px - 5, py - 8, 4], [px, py - 3.4, 3.6]) : limb([from[0], from[1], 8], [mx - 3 - slack, my, 5.5], [px, py - 3.6, 3.8]);
    sh.fill(shape, fur(base, hind && !far ? 1 : 0), { line });
    sh.fill(oval(px + 2, py - 3, 5.6, 3.4), fur(mix(base, l, far ? 0.15 : 0.55)), { line });
  };
  const [nf, ff, nh, fh] = f.paws, tail = f.tail.map(([x, y], n) => [x, y, [5, 5, 4.6, 3.4][n]!] as [number, number, number]);
  leg([f.chest[0] + 3, f.chest[1] + 4], ff, false, true);
  leg([f.hip[0] + 2, f.hip[1] + 3], fh, true, true);
  sh.fill(curl(...tail), fur(b, 1), { line });
  sh.fill(curl(...tail.slice(-2)), fur(d));
  const [hx, hy] = f.head, mid: P = [(f.hip[0] + f.chest[0]) / 2, (f.hip[1] + f.chest[1]) / 2 + 1];
  sh.fill([limb([f.hip[0], f.hip[1], 14.5], [mid[0], mid[1], 12.5], [f.chest[0], f.chest[1], 13.5]), limb([f.chest[0], f.chest[1], 12], [hx - 5, hy + 3, 9])], fur(b, 1), { line });
  sh.fill(limb([f.hip[0] + 8, f.hip[1] + 10, 5], [f.chest[0] + 4, f.chest[1] + 9, 6]), l, { clip: true });
  leg([f.hip[0], f.hip[1] + 2], nh, true, false);
  leg([f.chest[0], f.chest[1] + 3], nf, false, false);
  // Head in profile, watching the prey: a little large for its body, like the game's other cats.
  const X = (x: number) => hx + x * HEAD, Y = (y: number) => hy + y * HEAD, O = (x: number, y: number, rx: number, ry: number) => oval(X(x), Y(y), rx * HEAD, ry * HEAD);
  const tri = (...pts: P[]) => path('M' + pts.map(([x, y]) => `${X(x)} ${Y(y)}`).join('L') + 'Z');
  const ear = (x: number, far: boolean): Shape => (f.flat ? tri([x, -8], [x - 15, -13], [x - 9, -2]) : tri([x, -9], [x - 5, -23], [x - 12, far ? -8 : -5]));
  sh.fill(ear(6, true), mix(b, INK, 0.3), { line });
  sh.fill([O(0, 0, 13, 11.5), O(9, 4, 7.5, 6)], fur(b), { line });
  sh.fill(O(9, 6.5, 7, 4.5), l, { clip: true });
  for (const x of [-7, -2]) sh.fill(limb([X(x), Y(-11), 1.4], [X(x - 1), Y(-5), 1.4]), d, { clip: true });
  sh.fill(limb([X(-9), Y(3), 1.4], [X(-3), Y(4), 1.4]), d, { clip: true });
  sh.fill(ear(0, false), fur(mix(b, d, 0.3)), { line });
  const at = (x: number, y: number): P => [Math.round(X(x) * s + sh.ox), Math.round(Y(y) * s + sh.oy)];
  const [ex, ey] = at(4.5, -3);
  if (f.glad) sh.rect(ex, ey, 3, 1, line);
  else { sh.rect(ex - 1, ey - 1, 4, 1, line); sh.rect(ex, ey, 2, 2, rgb(p.e)); sh.rect(ex + 1, ey, 1, 2, line); }
  const [nx, ny] = at(14, 1);
  sh.rect(nx, ny, 2, 1, PINK);
  sh.outline(mix(rgb(p.o), INK, 0.4));
  cats.set(key, sh);
  return sh;
}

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

const LOOP = 480; // the backdrop repeats after this many pixels
type G = CanvasRenderingContext2D;
const box = (g: G, x: number, y: number, w: number, h: number, c: string) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
/** A blob of leaves, wrapped round the end of the loop so there's no seam. */
function blob(g: G, cx: number, cy: number, rx: number, ry: number, c: string) {
  for (let y = -Math.floor(ry); y <= ry; y++) {
    const w = Math.round(rx * Math.sqrt(1 - (y / ry) ** 2));
    for (const o of [-LOOP, 0, LOOP]) box(g, cx - w + o, cy + y, w * 2, 1, c);
  }
}
function canvas(paint: (g: G) => void, season: Season, w = LOOP, h = HUNT_H): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  paint(c.getContext('2d')!);
  seasonal(c, season);
  return c;
}

const HORIZON = 62;
function paintFar(g: G, map: MapId) {
  if (map === 'forest' || map === 'camp') {
    const glow = ['#5d8f4a', '#6b9d52', '#7bab5c', '#8ab966'];
    glow.forEach((c, i) => box(g, 0, i * 17, LOOP, 18, c));
    for (let i = 0; i < 40; i++) box(g, i * 12 + hash(i, 40) * 8, 0, 2 + hash(i, 41) * 3, HORIZON + 6, i % 2 ? '#547f48' : '#4c7542'); // pale distant trunks
    for (let i = 0; i < 30; i++) blob(g, i * 16, 4 + hash(i, 42) * 12, 13, 9 + hash(i, 43) * 6, i % 2 ? '#3f7434' : '#47803a');
    for (let i = 0; i < 40; i++) blob(g, i * 12, HORIZON + 2, 10, 5 + hash(i, 44) * 7, i % 2 ? '#3b6e33' : '#437a38');
  } else if (map === 'garden') {
    ['#7fb8e0', '#93c6e6', '#a8d4ec'].forEach((c, i) => box(g, 0, i * 14, LOOP, 15, c));
    for (let i = 0; i < 24; i++) blob(g, i * 20, 28 + hash(i, 45) * 8, 15, 14, i % 2 ? '#3f7434' : '#4a853c');
    for (let x = 0; x < LOOP; x += 10) { box(g, x, 30, 9, 40, '#b08a5c'); box(g, x, 30, 1, 40, '#caa676'); box(g, x + 9, 32, 1, 38, '#6e5232'); }
    box(g, 0, 38, LOOP, 3, '#8c6a44'); box(g, 0, 58, LOOP, 3, '#8c6a44');
  } else {
    ['#8fb8d8', '#a2c5de', '#b6d2e4', '#cadfe8'].forEach((c, i) => box(g, 0, i * 16, LOOP, 17, c));
    for (let x = 0; x < LOOP; x++) { // rolling hills
      const a = (x / LOOP) * Math.PI * 2, h1 = 40 + Math.sin(a * 2) * 6 + Math.sin(a * 5) * 3, h2 = 53 + Math.sin(a * 3 + 1) * 4;
      box(g, x, h1, 1, 40, '#7d9c78'); box(g, x, h2, 1, 30, '#6a9150');
      if (hash(x, 46) > 0.6) box(g, x, h2 + 2 + hash(x, 47) * 6, 2, 1, '#8f6a96'); // heather
    }
  }
}
function paintGround(g: G, map: MapId) {
  const wood = map === 'forest' || map === 'camp';
  ['#3f742e', '#467e33', '#4d8838', '#55923d'].forEach((c, i) => box(g, 0, HORIZON + [0, 7, 18, 34][i]!, LOOP, 80, c));
  for (let i = 0; i < 520; i++) {
    const y = HORIZON + 3 + hash(i, 50) * 62, near = (y - HORIZON) / 66, x = hash(i, 51) * LOOP;
    box(g, x, y, 1 + near * 3, 1, hash(i, 52) > 0.5 ? '#64a548' : '#3c6f2d');
    if (hash(i, 53) > 0.6) box(g, x, y - 2 - near * 2, 1, 2 + near * 2, '#6cae4e');
  }
  for (let i = 0; i < 9; i++) blob(g, hash(i, 54) * LOOP, HORIZON + 14 + hash(i, 55) * 40, 18 + hash(i, 56) * 14, 2 + hash(i, 57) * 2, '#62a347'); // patches of light
  if (wood) for (let i = 0; i < 6; i++) { // near trunks
    const x = i * 80 + hash(i, 58) * 40, w = 10 + hash(i, 59) * 7, foot = HORIZON + 6 + hash(i, 60) * 6;
    box(g, x, 0, w, foot, '#4e3a28'); box(g, x, 0, 2, foot, '#745a3e'); box(g, x + w - 3, 0, 3, foot, '#35261a');
    for (let k = 0; k < 9; k++) box(g, x + 3 + hash(i, k, 61) * (w - 7), hash(i, k, 62) * foot, 1, 4 + hash(i, k, 63) * 6, k % 2 ? '#3c2b1d' : '#63492f');
    box(g, x - 3, foot - 3, w + 6, 3, '#443223'); box(g, x - 5, foot - 1, w + 10, 2, '#3a2a1c'); box(g, x - 5, foot + 1, w + 12, 2, '#35642a');
    for (let k = 0; k < 5; k++) { const fx = x + w + 2 + k * 3, h = 7 + hash(i, k, 64) * 6; box(g, fx, foot - h, 1, h + 2, '#5a9a40'); box(g, fx - 1, foot - h + 2, 3, 1, '#6cae4e'); box(g, fx - 1, foot - h + 5, 3, 1, '#4d8a38'); }
  }
  else for (let i = 0; i < 26; i++) { const x = hash(i, 65) * LOOP, y = HORIZON + 4 + hash(i, 66) * 26; blob(g, x, y, 5, 3, '#4a7c38'); for (let k = 0; k < 4; k++) box(g, x - 4 + k * 2, y - 3 + (k % 2), 1, 1, map === 'garden' ? '#f0d060' : '#a87ab0'); }
}
const layers = new Map<string, [HTMLCanvasElement, HTMLCanvasElement]>();
function scenery(map: MapId, season: Season) {
  const key = map + season;
  let hit = layers.get(key);
  if (!hit) layers.set(key, (hit = [canvas((g) => paintFar(g, map), season), canvas((g) => paintGround(g, map), season)]));
  return hit;
}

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

const LEAVES = ['#b8642a', '#d08a34', '#8a4a22', '#a87838', '#6e3e20'];
let lastTint = '' as Season, blades: string[] = [];
function bladeColors(season: Season) {
  if (season !== lastTint) {
    lastTint = season;
    blades = ['#3a7a2c', '#4c9438', '#62ac48', '#7cc45c'].map((c) => { const v = rgb(c), [r, g, b] = tint(v >> 16, (v >> 8) & 255, v & 255, season, 4); return `rgb(${r},${g},${b})`; });
  }
  return blades;
}
/** Tall grass, bending in the wind and away from the cat as it pushes through. */
function grass(g: G, x0: number, x1: number, base: number, tall: number, cat: number, now: number, season: Season, row: number, gust = false) {
  const cols = bladeColors(season);
  for (let x = Math.round(x0), i = 0; x < x1; x += 2, i++) {
    const h = tall * (0.65 + hash(x, row, 70) * 0.5) * Math.min(1, 0.45 + Math.min(x - x0, x1 - x) / 7), near = Math.max(0, 1 - Math.abs(x - cat) / 9);
    const bend = Math.sin(now / (gust ? 160 : 520) + x * 0.09 + row) * 1.8 - (gust ? 4 : 0) + (x < cat ? -1 : 1) * near * 5, c = cols[(row + (hash(x, row, 71) * 3 | 0)) % 4]!;
    for (let k = 0; k < h; k += 2) box(g, x + bend * (k / h) ** 2, base - k - 2, k > h * 0.75 ? 1 : 2, 2, c);
  }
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

  // Leaves (or snow, in leaf-bare) drifting past on the wind.
  for (let j = 0; j < (season === 'leaf-bare' ? 26 : season === 'leaf-fall' ? 12 : 4); j++) {
    const sp = 9 + hash(j, 82) * 12, t = now / 1000 + hash(j, 83) * 60, wrap = (v: number, m: number) => ((v % m) + m) % m;
    const x = wrap(-t * sp * 0.8 - cam * 0.8 + hash(j, 84) * 300 + Math.sin(t * 1.5) * 5, HUNT_W + 20) - 10, y = wrap(t * sp + hash(j, 85) * 200, HUNT_H + 10) - 5;
    if (season === 'leaf-bare') box(g, x, y, 1, 1, '#f4f8ff'); else { const flat = Math.sin(t * 4 + j) > 0; box(g, x, y, flat ? 3 : 2, flat ? 1 : 2, season === 'leaf-fall' ? LEAVES[j % 5]! : '#86c060'); }
  }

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
/** Night, if the step calls for it. */
function dusk(g: G) {
  const nt = here().night, dark = typeof nt === 'function' ? nt() : nt ?? 0;
  if (dark > 0) box(g, 0, 0, HUNT_W, HUNT_H, `rgba(10,18,56,${dark})`);
}
const flips = new Map<Sheet, Sheet>();
function flipped(sh: Sheet) { let f = flips.get(sh); if (!f) flips.set(sh, (f = sh.mirrored())); return f; }
