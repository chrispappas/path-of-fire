// A jointed cat seen from the side, used by the hunting game and the battles. Each animation frame places its joints;
// the smooth shapes round them are turned into pixels once (cinema/raster.ts) and kept.
import { Sheet, curl, limb, mix, oval, path, rgb, type Rgb, type Shape } from '../cinema/raster';
import { COATS, PAL, SHAGGY } from './data/palettes';

export const INK = rgb('#0c0a14'), PINK = rgb('#d77a8a');

export type P = [number, number];
/** One frame of the cat, facing right, in units of about 1/40 of its length; the ground is y = 0 and its nose about x = 0. */
export interface Frame {
  hip: P; chest: P; head: P;
  /** Paws: near fore, far fore, near hind, far hind. */
  paws: [P, P, P, P];
  tail: P[];
  /** Ears laid back. */ flat?: boolean;
  /** Eyes narrowed in contentment, or shut. */ glad?: boolean;
  /** Mouth open: hissing, biting or panting. */ jaws?: boolean;
  /** Fur standing on end, 0 to 1. */ puff?: number;
  /** How far the back is arched up. */ arch?: number;
  /** How far the head is turned; negative lifts the chin. */ tilt?: number;
  /** How far the whole cat has rolled over (already in the joints; this places its belly). */ roll?: number;
  /** On its back: belly, chin and paws to the sky. */ over?: boolean;
}
export type Act = 'creep' | 'freeze' | 'wiggle' | 'leap' | 'land' | 'run' | 'carry'
  // fighting
  | 'guard' | 'tired' | 'ready' | 'stretch' | 'swipe' | 'slam' | 'barge' | 'grapple' | 'rake' | 'roll' | 'evade' | 'hurt' | 'hiss' | 'sneer' | 'lick' | 'down';
export const FRAMES: Record<Act, number> = {
  creep: 12, freeze: 8, wiggle: 6, leap: 6, land: 3, run: 8, carry: 8,
  guard: 8, tired: 8, ready: 8, stretch: 8, swipe: 5, slam: 5, barge: 8, grapple: 4, rake: 6, roll: 6, evade: 4, hurt: 4, hiss: 6, sneer: 8, lick: 6, down: 6,
};

/** A walking paw: on the ground for the first 60% of its cycle, then lifted forward. */
export function pace(home: number, phase: number, stride: number, lift: number): P {
  const p = ((phase % 1) + 1) % 1;
  return p < 0.6 ? [home + stride * (0.5 - p / 0.6), 0] : [home + stride * ((p - 0.6) / 0.4 - 0.5), -Math.sin(((p - 0.6) / 0.4) * Math.PI) * lift];
}
export const turn = ([x, y]: P, [cx, cy]: P, a: number): P => [cx + (x - cx) * Math.cos(a) - (y - cy) * Math.sin(a), cy + (x - cx) * Math.sin(a) + (y - cy) * Math.cos(a)];

export function frame(act: Act, i: number): Frame {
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
    case 'guard': return { // facing a foe: weight low, tail up, swaying
      hip: [-66 + wave, -33 + wave2 * 0.8], chest: [-30 + wave * 1.5, -29 - wave2 * 0.8], head: [-10 + wave * 2, -37 + wave2], flat: true, puff: 0.45, arch: 3,
      paws: [[-12, 0], [-24, 0], [-60, 0], [-72, 0]],
      tail: [[-78 + wave, -37], [-92, -46], [-101, -58 + wave2], [-99 + wave * 4, -72]],
    };
    case 'tired': return { // hurt and out of breath: head hanging, flanks heaving
      hip: [-66, -29 + wave * 0.6], chest: [-31, -25 + wave * 1.4], head: [-11, -26 + wave * 2], flat: true, jaws: wave > -0.3, puff: 0.2,
      paws: [[-10, 0], [-25, 0], [-59, 0], [-73, 0]],
      tail: [[-78, -27], [-94, -16], [-110, -9], [-124, -8 - Math.max(0, wave2) * 3]],
    };
    case 'ready': return { // crouched to spring aside, weaving
      hip: [-64 + wave * 3, -22], chest: [-30 + wave * 5, -18 + wave2], head: [-12 + wave * 6, -23 + wave2 * 1.5],
      paws: [[-10, 0], [-22, 0], [-58, 0], [-72, 0]],
      tail: [[-77 + wave * 3, -22], [-94, -17 - wave * 4], [-109, -13 + wave * 6], [-121, -17 + wave * 9]],
    };
    case 'stretch': return { // over-reached after a leap: front end flat out, rump in the air
      hip: [-66, -34 + wave * 0.8], chest: [-24, -18 + wave * 0.6], head: [-4, -21 + wave], flat: true, jaws: wave > 0.3,
      paws: [[10, 0], [1, 0], [-64, 0], [-73, 0]],
      tail: [[-77, -39], [-91, -50], [-104, -54 + wave * 2], [-117, -49 + wave * 3]],
    };
    case 'swipe': { // rearing to swing a forepaw over and down
      const up = [0.55, 1, 0.9, 0.55, 0.15][i]!, paw = ([[-4, -40], [-4, -72], [24, -56], [24, -22], [-2, -2]] as P[])[i]!;
      return {
        hip: [-60, -33 + up * 4], chest: [-31 + up * 2, -32 - up * 14], head: [-10 + up * 2, -41 - up * 17], flat: true, jaws: i > 0 && i < 4, puff: 0.5, tilt: up * 0.12,
        paws: [paw, [-16, -up * 24], [-54, 0], [-67, 0]],
        tail: [[-72, -32], [-88, -24 - up * 4], [-104, -24], [-117, -32 + i * 2]],
      };
    }
    case 'slam': { // right up on the hind legs, then down with both paws
      const c = ([[-34, -44], [-39, -58], [-27, -50], [-23, -27], [-26, -28]] as P[])[i]!, h = ([[-15, -56], [-23, -74], [-5, -61], [-4, -31], [-8, -34]] as P[])[i]!;
      const q = ([[-10, -44], [-10, -84], [20, -66], [14, 0], [0, 0]] as P[])[i]!;
      return {
        hip: [-58 + (i > 2 ? -6 : 0), i > 2 ? -34 : -30], chest: c, head: h, flat: true, jaws: true, puff: 0.6, tilt: i === 1 ? -0.2 : i > 2 ? 0.2 : 0,
        paws: [q, [q[0] - 9, q[1] && q[1] + 6], [-53, 0], [-66, 0]],
        tail: [[-71, -30], [-88, -20], [-104, -16 - i * 5], [-117, -22 - i * 6]],
      };
    }
    case 'barge': { // a gallop with the shoulder dropped
      const f = frame('run', i);
      return { ...f, chest: [f.chest[0] + 4, f.chest[1] + 5], head: [f.head[0] - 1, f.head[1] + 17], tilt: 0.35, puff: 0.4 };
    }
    case 'grapple': { // hanging on with the forepaws, biting, hind legs scrabbling
      const s = i % 2 ? 1 : -1;
      return {
        hip: [-58, -27 + s], chest: [-27, -43 + s], head: [-7, -49 + s * 2], flat: true, jaws: s > 0, puff: 0.5, tilt: 0.35,
        paws: [[14, -36 + s * 2], [6, -44], [-46 + s * 7, -3 - Math.max(0, s) * 5], [-58 - s * 7, -3 - Math.max(0, -s) * 5]],
        tail: [[-70, -28], [-86, -34 + s * 3], [-100, -44 - s * 4], [-112, -40 + s * 6]],
      };
    }
    case 'rake': return { // on its back underneath, hind claws drumming
      hip: [-60, -15], chest: [-26, -13], head: [-5, -16], over: true, flat: true, jaws: true, arch: -2,
      paws: [[-10, -40 - wave * 5], [-20, -38 + wave * 5], [-40 + wave * 8, -44 - wave * 9], [-50 - wave * 8, -44 + wave * 9]],
      tail: [[-72, -9], [-88, -5], [-104, -5 - wave2 * 2], [-118, -9 - wave2 * 4]],
    };
    case 'roll': { // knocked head over heels, backwards
      const a = -(i / FRAMES.roll) * Math.PI * 2, r = (p: P) => turn(p, [-44, -23], a);
      return {
        hip: r([-58, -23]), chest: r([-33, -25]), head: r([-17, -29]), flat: true, glad: true, tilt: a + 0.3, roll: a, arch: 0,
        paws: [r([-18, -8]), r([-26, -5]), r([-46, -5]), r([-55, -5])],
        tail: [r([-70, -22]), r([-78, -13]), r([-72, -4]), r([-62, -2])],
      };
    }
    case 'evade': { // ducking, then springing back
      const air = [0, 1, 1, 0][i]!;
      return {
        hip: [-64, -24 - air * 4], chest: [-33, -20 - air * 12], head: [-17 - air * 3, -24 - air * 17], flat: true, tilt: -air * 0.15,
        paws: air ? [[-12, -17], [-22, -12], [-50 + i * 2, -4], [-60 + i * 2, -2]] : [[-12, 0], [-24, 0], [-56, 0], [-70, 0]],
        tail: [[-76, -25 - air * 2], [-91, -26 - air * 10], [-105, -20 - air * 18], [-117, -26 - air * 14]],
      };
    }
    case 'hurt': { // rocked back by a blow, then finding its feet
      const j = [0.7, 1, 0.6, 0.2][i]!;
      return {
        hip: [-67, -30 + j * 6], chest: [-31 - j * 6, -29 - j * 7], head: [-11 - j * 14, -36 - j * 11], flat: true, glad: true, jaws: true, tilt: -j * 0.55, puff: 0.7,
        paws: [[-12 - j * 3, -j * 17], [-24, -j * 9], [-58, 0], [-72, 0]],
        tail: [[-80, -28], [-95, -20 - j * 6], [-109, -22 - j * 10], [-120, -30 - j * 6]],
      };
    }
    case 'hiss': { // on tiptoe, side arched, every hair on end
      const up = [0.4, 0.85, 1, 0.94, 1, 0.94][i]!;
      return {
        hip: [-60, -35 - up * 8], chest: [-31, -31 - up * 7], head: [-9, -38 - up], flat: true, jaws: i > 0, puff: up * 1.35, arch: up * 12, tilt: 0.1,
        paws: [[-18, 0], [-27, 0], [-52, 0], [-61, 0]],
        tail: [[-71, -44 - up * 6], [-82, -56 - up * 8], [-86, -68 - up * 12], [-82 + (i % 2) * 2, -78 - up * 16]],
      };
    }
    case 'sneer': return { // standing tall and unimpressed, tail lashing
      hip: [-68, -36], chest: [-32, -39], head: [-14, -55 + wave * 0.8], glad: true, jaws: i > 1 && i < 6 && i % 2 === 0, tilt: -0.25,
      paws: [[-22, 0], [-31, 0], [-64, 0], [-73, 0]],
      tail: [[-80, -38], [-96, -34 + wave * 5], [-111, -30 - wave * 8], [-124, -34 - wave * 14]],
    };
    case 'lick': return { // sitting to tend a wound
      hip: [-58, -19], chest: [-36, -36], head: [-19, -42 + wave * 3], glad: true, tilt: 0.7 + wave * 0.12, jaws: wave > 0,
      paws: [[-12, -24], [-31, 0], [-44, 0], [-52, 0]],
      tail: [[-71, -10], [-86, -5], [-101, -5], [-114, -9 - Math.max(0, wave2) * 3]],
    };
    case 'down': return { // flat out, getting its breath back
      hip: [-66, -14 + wave * 0.4], chest: [-30, -12.5 + wave], head: [-7, -11.5 + wave * 0.5], flat: true, glad: true,
      paws: [[12, 0], [3, 0], [-42, 0], [-52, 0]],
      tail: [[-79, -9], [-95, -5], [-110, -5], [-123, -6]],
    };
  }
}

const HEAD = 1.2;
const cats = new Map<string, Sheet>();
/** One frame of a cat, facing right with its nose about x = 0 and its feet at y = 0. `s`: canvas pixels per unit. */
export function catSheet(pal: string, act: Act, i: number, s: number): Sheet {
  const key = [pal, act, i, s].join();
  const hit = cats.get(key);
  if (hit) return hit;
  const p = PAL[pal]!, b = rgb(p.b), d = rgb(p.d), l = rgb(p.l), f = frame(act, i), coat = COATS[pal] ?? 'plain', shaggy = SHAGGY.has(pal);
  const sh = new Sheet(Math.ceil(185 * s), Math.ceil(134 * s), Math.round(145 * s), Math.round(114 * s), s);
  const line = mix(d, INK, 0.45), glow = rgb((b & 255) + ((b >> 8) & 255) + (b >> 16) < 200 ? '#8c98bc' : '#ffd8a0'), roll = f.roll ?? (f.over ? Math.PI : 0);
  /** Lit from above in three flat steps, with a tabby's stripes across it, or one dark stripe down its spine. */
  const fur = (base: Rgb, stripes = 0) => (x: number, y: number, nx: number, ny: number) => {
    const spine = -(ny * Math.cos(roll) - nx * Math.sin(roll)); // 1 along the back, -1 under the belly
    let c = base;
    if (stripes && coat === 'tabby' && spine > -0.45 && Math.sin((x + y * 0.3) * 0.6) > 0.5 + Math.max(0, -spine) * 0.4) c = mix(d, base, 0.2);
    if (stripes && coat === 'backstripe' && spine > 0.6) c = mix(d, INK, 0.2);
    if (stripes && coat === 'patched') { const n = Math.sin(x * 0.17 + Math.sin(y * 0.13) * 2) + Math.sin(y * 0.2 + x * 0.07 + 2); c = n > 0.7 ? d : n < -0.8 ? l : base; }
    const k = -ny * 0.8 - nx * 0.2;
    return k > 0.5 ? mix(c, glow, 0.24) : k < -0.35 ? mix(c, INK, 0.2) : c;
  };
  const leg = (from: P, [px, py]: P, hind: boolean, far: boolean) => {
    // Knees bend forward on a hind leg (with the hock behind), elbows back on a foreleg. A raised paw bends the other way up.
    const base = far ? mix(b, INK, 0.3) : b, my = (from[1] + py) / 2, mx = (from[0] + px) / 2, slack = Math.max(0, 26 - Math.hypot(from[0] - px, from[1] - py)) * 0.35, v = py > from[1] ? 1 : -1;
    const shape = hind ? limb([from[0], from[1], 10], [mx + 5 + slack, my, 7], [px - 5, py - 8 * v, 4], [px, py - 3.4, 3.6]) : limb([from[0], from[1], 8], [mx - 3 - slack, my, 5.5], [px, py - 3.6, 3.8]);
    sh.fill(shape, fur(base, hind && !far ? 1 : 0), { line });
    sh.fill(oval(px + 2, py - 3, 5.6, 3.4), fur(mix(base, l, far ? 0.15 : 0.55)), { line });
  };
  /** Tufts of raised fur along a line of points, `r` out from it, on the side away from the belly. */
  const tufts = (pts: P[], r: number, both = false): Shape[] => {
    const size = (f.puff ?? 0) * 7, out: Shape[] = [];
    if (size < 1) return out;
    for (let n = 1; n < pts.length; n++) {
      const [ax, ay] = pts[n - 1]!, [bx, by] = pts[n]!, len = Math.hypot(bx - ax, by - ay) || 1, ux = (bx - ax) / len, uy = (by - ay) / len;
      for (const side of both ? [1, -1] : [1]) for (let k = 2; k < len; k += 6) {
        const nx = uy * side, ny = -ux * side, x = ax + ux * k + nx * r, y = ay + uy * k + ny * r, h = size * (k % 12 < 6 ? 1 : 0.7);
        out.push(path(`M${x - ux * 4 - nx * 3} ${y - uy * 4 - ny * 3}L${x + nx * h - ux * 2} ${y + ny * h - uy * 2}L${x + ux * 4 - nx * 3} ${y + uy * 4 - ny * 3}Z`));
      }
    }
    return out;
  };
  const [nf, ff, nh, fh] = f.paws, thick = (shaggy ? 1.6 : 0) + (f.puff ?? 0) * 1.8, tail = f.tail.map(([x, y], n) => [x, y, [5, 5, 4.6, 3.4][n]! + (n ? thick : 0)] as [number, number, number]);
  const down = f.over ? -1 : 1; // which way its belly is
  leg([f.chest[0] + 3, f.chest[1] + 4 * down], ff, false, true);
  leg([f.hip[0] + 2, f.hip[1] + 3 * down], fh, true, true);
  if (pal === 'halftail') tail.length = 2;
  sh.fill([curl(...tail), ...tufts(tail.slice(1).map(([x, y]) => [x, y] as P), 4, true)], fur(b, 1), { line });
  if (tail.length > 2) sh.fill(curl(...tail.slice(-2)), fur(d));
  const [hx, hy] = f.head, mid: P = [(f.hip[0] + f.chest[0]) / 2, (f.hip[1] + f.chest[1]) / 2 + 1 - (f.arch ?? 0)];
  const spine: P[] = [[f.hip[0] - 6, f.hip[1]], mid, f.chest, [hx - 8, hy]];
  sh.fill([limb([f.hip[0], f.hip[1], 14.5], [mid[0], mid[1], 12.5], [f.chest[0], f.chest[1], 13.5]), limb([f.chest[0], f.chest[1], 12], [hx - 5, hy + 3 * down, 9]), ...tufts(spine, 12)], fur(b, 1), { line });
  const under = (q: P, x: number, y: number): P => turn([q[0] + x, q[1] + y * down], q, f.roll ?? 0), [u1, u2] = [under(f.hip, 8, 10), under(f.chest, 4, 9)];
  sh.fill(limb([u1[0], u1[1], 5], [u2[0], u2[1], 6]), l, { clip: true });
  if (shaggy) sh.fill(oval((f.chest[0] + hx) / 2 + 2, (f.chest[1] + hy) / 2 + 7 * down, 9, 9), fur(mix(b, l, 0.35)), { clip: true });
  leg([f.hip[0], f.hip[1] + 2 * down], nh, true, false);
  leg([f.chest[0], f.chest[1] + 3 * down], nf, false, false);
  // Head in profile, watching the prey or the foe: a little large for its body, like the game's other cats.
  const tilt = f.tilt ?? 0, at2 = (x: number, y: number): P => turn([hx + x * HEAD, hy + y * HEAD * down], f.head, tilt);
  const O = (x: number, y: number, rx: number, ry: number) => { const [cx, cy] = at2(x, y); return oval(cx, cy, rx * HEAD, ry * HEAD, tilt); };
  const tri = (...pts: P[]) => path('M' + pts.map(([x, y]) => at2(x, y).join(' ')).join('L') + 'Z');
  const bar = (x0: number, y0: number, x1: number, y1: number) => limb([...at2(x0, y0), 1.4], [...at2(x1, y1), 1.4]);
  const ear = (x: number, far: boolean): Shape => (f.flat ? tri([x, -8], [x - 15, -13], [x - 9, -2]) : tri([x, -9], [x - 5, -23], [x - 12, far ? -8 : -5]));
  const jaw = f.jaws ? [O(8, 9.5, 6, 4)] : [];
  sh.fill(ear(6, true), mix(b, INK, 0.3), { line });
  sh.fill([O(0, 0, 13, 11.5), O(9, 4, 7.5, 6), ...jaw], fur(b), { line });
  sh.fill([O(9, 6.5, 7, 4.5), ...jaw], l, { clip: true });
  if (coat === 'tabby') {
    for (const x of [-7, -2]) sh.fill(bar(x, -11, x - 1, -5), d, { clip: true });
    sh.fill(bar(-9, 3, -3, 4), d, { clip: true });
  } else if (coat === 'backstripe') sh.fill(bar(-6, -10, 1, -10), mix(d, INK, 0.2), { clip: true });
  else if (coat === 'patched') sh.fill(O(-4, -5, 6, 6), d, { clip: true });
  sh.fill(ear(0, false), fur(mix(b, d, 0.3)), { line });
  const at = (x: number, y: number): P => { const [px, py] = at2(x, y); return [Math.round(px * s + sh.ox), Math.round(py * s + sh.oy)]; };
  if (f.jaws) {
    sh.fill(tri([5, 6], [16, 4.5], [14, 11]), rgb('#7a2430'), { clip: true });
    const [tx, ty] = at(13, 6);
    sh.rect(tx, ty, 1, f.over ? -1 : 2, 0xffffff);
  }
  const [ex, ey] = at(4.5, -3);
  if (f.glad) sh.rect(ex, ey, 3, 1, line);
  else { sh.rect(ex - 1, ey - 1, 4, 1, line); sh.rect(ex, ey, 2, 2, rgb(p.e)); sh.rect(ex + 1, ey, 1, 2, line); }
  const [nx, ny] = at(14, 1);
  sh.rect(nx, ny, 2, 1, PINK);
  sh.outline(mix(rgb(p.o), INK, 0.4));
  cats.set(key, sh);
  return sh;
}
const flips = new Map<Sheet, Sheet>();
/** The same picture facing left. */
export function flipped(sh: Sheet) { let f = flips.get(sh); if (!f) flips.set(sh, (f = sh.mirrored())); return f; }
