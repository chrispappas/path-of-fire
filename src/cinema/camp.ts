// The ThunderClan camp at dusk, painted once in layers: the sky, the far woods, the hollow with its Highrock,
// and the leaves close to the camera. Heights are places in the scene, which is taller than the screen.
import { hash } from '../game/util';
import { Sheet, mix, oval, path, rgb, type Rgb } from './raster';

export const W = 320;
/** Where the ground meets the bracken wall, and the bottom of the scene. */
export const GROUND = 272, DEPTH = 510;

const pick = (cols: Rgb[], k: number) => cols[Math.max(0, Math.min(cols.length - 1, Math.floor(k * cols.length)))]!;
/** Checkered steps between colours, from k = 0 to 1. */
const dithered = (cols: Rgb[], k: number, x: number, y: number) => pick(cols, k + (((x + y) % 2) - 0.5) * (0.5 / cols.length));

/** A clump of leaves: overlapping balls, each lighter toward the upper left. */
function leaves(s: Sheet, balls: [number, number, number][], cols: Rgb[], seed: number) {
  for (const [cx, cy, r] of balls)
    s.fill(oval(cx, cy, r, r * 0.8), (x, y, nx, ny) => {
      const rough = hash(Math.floor(x / 2), Math.floor(y / 2), seed);
      if (nx * nx + ny * ny > 0.72 && rough > 0.55) return null;
      return pick(cols, 0.5 - nx * 0.22 - ny * 0.36 + (rough - 0.5) * 0.42);
    });
}
const clump = (cx: number, cy: number, w: number, h: number, n: number, r: number, seed: number): [number, number, number][] =>
  Array.from({ length: n }, (_, i) => [cx + (hash(i, 1, seed) - 0.5) * w, cy + (i / n - 0.5) * h + (hash(i, 2, seed) - 0.5) * 8, r * (0.7 + hash(i, 3, seed) * 0.6)]);

export function sky(): Sheet {
  const s = new Sheet(W, 260), cols = ['#0d1030', '#141640', '#201c50', '#33225e', '#4e2a66', '#743467', '#a04460', '#cc5e50', '#ee8444', '#ffb050', '#ffd27a'].map(rgb);
  for (let y = 0; y < s.h; y++) for (let x = 0; x < W; x++) s.set(x, y, dithered(cols, (y / 235) ** 1.25, x, y));
  // Long thin clouds, lit from below.
  for (let i = 0; i < 11; i++) {
    const cx = hash(i, 1, 40) * W, cy = 78 + i * 12, w = 34 + hash(i, 2, 40) * 60;
    for (const [dx, dy, k] of [[0, 0, 1], [w * 0.4, 2, 0.6], [-w * 0.45, 1, 0.5]] as const)
      s.fill(oval(cx + dx, cy + dy, w * k, 2.6 * k + 0.6), (x, y, _nx, ny) => mix(s.get(Math.floor(x), Math.floor(y)), ny > 0 ? 0xff9a62 : 0x6a3a6e, 0.35));
  }
  // The moon, with a ring of glow.
  for (const [r, k] of [[27, 0.08], [22, 0.1], [18, 0.14]] as const) s.fill(oval(236, 46, r, r), (x, y) => mix(s.get(Math.floor(x), Math.floor(y)), 0xf0e4c0, k));
  s.fill(oval(236, 46, 14, 14), (_x, _y, nx, ny) => (nx + ny > 0.85 ? 0xcdbf98 : 0xf6ecca));
  for (const [x, y, r] of [[231, 42, 3], [241, 50, 2.4], [237, 39, 1.6], [229, 51, 1.6]] as const) s.fill(oval(x, y, r, r * 0.8), 0xe0d4ac);
  return s;
}

/** Tree tops against the glow, in two rows. */
export function woods(): Sheet {
  const s = new Sheet(W, 330);
  const row = (base: number, tall: number, step: number, cols: Rgb[], seed: number) => {
    for (let x = -10; x < W + 20; x += step) {
      const i = Math.round(x), gap = Math.min(1, Math.abs(x - 160) / 95), top = base - tall * (0.5 + gap * 0.5) * (0.75 + hash(i, 1, seed) * 0.4);
      s.rect(x - 2, top, 5, 330 - top, cols[0]!);
      if (hash(i, 5, seed) > 0.5) for (let k = 0; k < 9; k++) // a pine, in tiers
        s.fill(path(`M${x} ${top - 14 + k * 9}L${x + 7 + k * 2} ${top + 6 + k * 10}L${x - 7 - k * 2} ${top + 6 + k * 10}Z`), (px, _y, _a, _b) => (px < x - 1 - k * 0.6 ? cols[2]! : cols[1]!));
      else leaves(s, clump(x, top + 24, 26, 46, 9, 12, i + seed), cols, seed + 1);
    }
  };
  // Haze between the trunks, so the sky only shows above the trees.
  leaves(s, clump(160, 196, 380, 16, 40, 15, 25), ['#3a2250', '#48295a', '#5c3260'].map(rgb), 26);
  s.rect(0, 198, W, 60, rgb('#3a2250'));
  row(232, 104, 23, ['#3a2250', '#48295a', '#5c3260', '#7a3f62'].map(rgb), 11);
  row(262, 96, 31, ['#181634', '#20203e', '#2c2c46', '#40384e'].map(rgb), 23);
  leaves(s, clump(160, 250, 380, 14, 44, 13, 27), ['#181634', '#20203e', '#2c2c46'].map(rgb), 28);
  s.rect(0, 252, W, 78, rgb('#181634'));
  return s;
}

export function hollow(): Sheet {
  const s = new Sheet(W, DEPTH);
  // Trodden earth, warm where the last light falls and cool toward the edges and the camera.
  const earth = ['#1e1a24', '#2c2228', '#3e2c2c', '#543a30', '#6c4a36', '#855c3e', '#9c6e48'].map(rgb);
  for (let y = GROUND; y < DEPTH; y++) for (let x = 0; x < W; x++) {
    const d = Math.hypot((x - 160) / 190, (y - 345) / 150), grain = hash(Math.floor(x / 3), Math.floor(y / 2), 5);
    s.set(x, y, dithered(earth, 1.02 - d * 0.86 + (grain - 0.5) * 0.09, x, y));
  }
  for (let i = 0; i < 260; i++) { // pebbles and scuffs, larger as they come nearer
    const y = GROUND + 6 + hash(i, 1, 6) * (DEPTH - GROUND - 8), x = hash(i, 2, 6) * W, k = (y - GROUND) / 238, w = 1 + Math.floor(hash(i, 3, 6) * 3 * (0.5 + k));
    const c = s.get(Math.floor(x), Math.floor(y));
    s.rect(x, y, w, 1, mix(c, 0xd09a68, 0.3)); s.rect(x, y + 1, w, 1, mix(c, 0x100c18, 0.4));
  }
  // The bracken wall round the hollow, dens and all.
  const wall = ['#10141c', '#16201e', '#1e2e22', '#2c4028', '#42562e', '#627038'].map(rgb), thorn = ['#141018', '#1e1a1e', '#2c2824', '#40382a', '#5a4c32'].map(rgb);
  leaves(s, clump(160, 250, 400, 30, 60, 17, 31), wall, 32);
  for (const [cx, cy, w] of [[42, 256, 40], [284, 258, 38]] as const) {
    leaves(s, clump(cx, cy, w * 1.4, 26, 16, 14, cx), thorn, cx + 1);
    s.fill(oval(cx, cy + 13, 13, 11), (_x, y) => (y > cy + 14 ? 0x120c14 : 0x0a0810));
    s.fill(oval(cx, cy + 23, 17, 3), 0x2c2228);
  }
  // Bracken creeping in along both sides.
  for (let i = 0; i < 14; i++) for (const side of [0, 1]) {
    const y = 284 + i * 17, x = side ? W + 4 - hash(i, 1, 50) * 10 : -4 + hash(i, 2, 50) * 10;
    leaves(s, clump(x, y, 20 + i * 0.6, 16, 6, 9 + i * 0.5, i * 2 + side + 60), wall.slice(0, 5), 70 + i);
  }
  // The Highrock: smooth, flat-topped and taller than any cat.
  const stone = ['#1c1a2a', '#2a2838', '#3c3a4a', '#524e5c', '#6e6670', '#927f7c'].map(rgb);
  s.fill(oval(166, GROUND + 5, 68, 8), 0x241c26);
  s.fill(path('M106 276Q102 246 114 222Q118 204 132 200Q160 194 190 199Q204 203 208 222Q218 248 214 277Q160 284 106 276Z'), (x, y) => {
    const crease = Math.sin(x * 0.11 + Math.sin(y * 0.09) * 1.4) * 0.09, rough = (hash(Math.floor(x / 2), Math.floor(y / 2), 9) - 0.5) * 0.12;
    return dithered(stone, 0.86 - (x - 106) / 175 - (y - 200) / 260 + crease + rough, Math.floor(x), Math.floor(y));
  }, { line: stone[0]! });
  s.fill(path('M130 203Q160 196 191 201Q199 204 196 207Q160 211 128 208Z'), (x, y) => dithered([0x7a6c72, 0xa88a7e, 0xd0a486], 1.1 - (x - 126) / 90, Math.floor(x), Math.floor(y)));
  for (const d of ['M150 212L146 230L151 246L149 262L148 247L143 230Z', 'M184 214L189 232L185 250L187 232Z', 'M124 240L133 252L131 266L130 253Z']) s.fill(path(d), stone[0]!);
  leaves(s, [[108, 275, 7], [118, 279, 5], [212, 276, 8], [203, 280, 5]], wall, 80);
  return s;
}

/** A soft shadow for something standing at x, y. */
export function shadow(s: Sheet, x: number, y: number, r: number) {
  s.fill(oval(x, y - 1, r, Math.max(2, r * 0.16)), (px, py, nx, ny) => {
    const c = s.get(Math.floor(px), Math.floor(py));
    return c < 0 ? null : mix(c, 0x0e0a16, nx * nx + ny * ny > 0.6 ? 0.35 : 0.6);
  });
}

/** Tree limbs overhead at the start, and ferns at the bottom corners at the end: dark, close and out of the light. */
export function canopy(): [left: Sheet, right: Sheet] {
  const s = new Sheet(W, 420), cols = ['#07080f', '#0b0e16', '#111820', '#1a262a'].map(rgb);
  s.fill(path('M-2 -2L20 -2Q14 60 22 420L-2 420Z'), (x) => (x > 14 ? cols[2]! : cols[0]!));
  s.fill(path('M322 -2L304 -2Q309 70 300 420L322 420Z'), (x) => (x < 306 ? cols[1]! : cols[0]!));
  s.fill(path('M14 40Q50 22 96 20Q52 30 16 56Z'), cols[1]!); s.fill(path('M308 74Q280 60 250 62Q282 68 308 90Z'), cols[1]!);
  leaves(s, [...clump(18, 14, 90, 34, 18, 13, 91), ...clump(80, 14, 70, 20, 9, 9, 92), ...clump(306, 12, 60, 40, 12, 13, 93), ...clump(262, 64, 44, 10, 7, 7, 94)], cols, 95);
  // In halves, so they can part as the camera drops between the trunks.
  const half = (from: number, to: number) => { const h = new Sheet(W, s.h); for (let y = 0; y < s.h; y++) for (let x = from; x < to; x++) if (s.get(x, y) >= 0) h.set(x, y, s.get(x, y)); return h; };
  return [half(0, 160), half(160, W)];
}
export function ferns(): Sheet {
  const s = new Sheet(W, 90);
  const frond = (x: number, y: number, lean: number, len: number, c: Rgb, tip: Rgb) => {
    for (let i = 0; i < len; i++) {
      const k = i / len, px = x + lean * k * k * len, py = y - i * (1 - k * 0.35), w = Math.sin(Math.min(1, k * 1.25 + 0.12) * Math.PI) * len * 0.2;
      s.set(Math.round(px), Math.round(py), c);
      if (i % 3 === 0) for (let j = 1; j < w; j++) for (const side of [-1, 1]) s.rect(px + side * j, py + j * 0.5 - (side * lean > 0 ? j * 0.3 : 0), 1, 2, k > 0.6 ? tip : c);
    }
  };
  for (let i = 0; i < 22; i++) {
    const right = i % 2, near = hash(i, 1, 97), x = right ? W + 6 - near * 62 : -6 + near * 62;
    frond(x, 92, (right ? -1 : 1) * (hash(i, 2, 97) - 0.35) * 0.8, 34 + (1 - near) * 40, pick([0x090c14, 0x0e151a, 0x141f20], hash(i, 3, 97)), 0x1d2c28);
  }
  return s;
}
