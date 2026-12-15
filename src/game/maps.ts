// Map layouts as tile-letter grids, generated from seeded random so they never change.
// G grass, L lawn, f flowers, D dirt path, S sand, p fresh-kill pile, X flat rock, M marsh,
// Y fern, k bracken (slow), T tree, O great oak, P pine, B bush, R rock, h highrock, W water, F fence,
// H house, K bracken wall, N den, V moor grass, E heather, Q Thunderpath, U tunnel mouth, Z stepping stones.
import { rng } from './util';

export type MapId = 'garden' | 'forest' | 'camp' | 'moor' | 'highstones';

export class Grid {
  g: string[][];
  constructor(public w: number, public h: number, fill: string) {
    this.g = Array.from({ length: h }, () => Array<string>(w).fill(fill));
  }
  set(x: number, y: number, c: string) { if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.g[y]![x] = c; }
  get(x: number, y: number): string { return x < 0 || y < 0 || x >= this.w || y >= this.h ? '#' : this.g[y]![x]!; }
}

/** Bushes and bracken: you can push through them, slowly. */
export const SLOW = new Set(['B', 'k']);
export const SOLID = new Set(['T', 'P', 'R', 'W', 'F', 'H', 'K', 'h', 'N', 'O', 'Q', 'Z', 'J', 'A', 'c', '*', 'g', 'q', 'w', '#']); // Z: RiverClan can cross; you can't
const OBSTACLE = 'TPBR';

function disc(m: Grid, cx: number, cy: number, r: number, c: string, ry = r) {
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++)
    for (let x = Math.floor(cx - r); x <= cx + r; x++) {
      const a = (x - cx) / r, b = (y - cy) / ry;
      if (a * a + b * b <= 1) m.set(x, y, c);
    }
}
function rect(m: Grid, x0: number, y0: number, x1: number, y1: number, c: string) {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) m.set(x, y, c);
}
/** Carve a path through points: the centre line becomes c, obstacles beside it become grass. */
function path(m: Grid, pts: [number, number][], c = 'D') {
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, b] = pts[i]!, [e, f] = pts[i + 1]!;
    const n = Math.max(Math.abs(e - a), Math.abs(f - b)) * 2 || 1;
    for (let k = 0; k <= n; k++) {
      const x = Math.round(a + ((e - a) * k) / n), y = Math.round(b + ((f - b) * k) / n);
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const t = m.get(x + dx, y + dy);
        if ('WF#'.includes(t)) continue;
        if (!dx && !dy) m.set(x, y, c);
        else if (OBSTACLE.includes(t)) m.set(x + dx, y + dy, 'G');
      }
    }
  }
}

function buildGarden() {
  const m = new Grid(34, 22, 'G'), r = rng(7);
  rect(m, 0, 0, 12, 21, 'L'); rect(m, 0, 0, 7, 4, 'H');
  for (let i = 0; i < 16; i++) m.set(Math.floor(r() * 12), 6 + Math.floor(r() * 15), 'f');
  for (let y = 0; y < 22; y++) for (let x = 14; x < 34; x++) {
    const v = r();
    if (v < 0.3) m.set(x, y, v < 0.25 ? 'T' : 'B'); else if (v < 0.36) m.set(x, y, 'Y');
  }
  for (let x = 14; x < 34; x++) { m.set(x, 0, 'T'); m.set(x, 21, 'T'); }
  for (let y = 0; y < 22; y++) m.set(33, y, 'T');
  rect(m, 13, 0, 13, 21, 'F');
  disc(m, 24, 11, 4.5, 'G', 3.5); path(m, [[14, 11], [24, 11], [32, 11]]);
  m.set(13, 11, 'D'); m.set(33, 11, 'D');
  return m;
}

function buildForest() {
  const m = new Grid(64, 46, 'G'), r = rng(11);
  for (let y = 0; y < 46; y++) for (let x = 0; x < 64; x++) { const v = r(); m.set(x, y, v < 0.22 ? 'T' : v < 0.27 ? 'B' : v < 0.32 ? 'Y' : 'G'); }
  for (let y = 30; y < 46; y++) for (let x = 0; x < 23; x++) m.set(x, y, r() < 0.28 ? 'P' : 'G');
  for (let y = 42; y < 46; y++) for (let x = 0; x < 31; x++) m.set(x, y, r() < 0.18 ? 'P' : 'M');
  for (let y = 16; y < 29; y++) for (let x = 50; x < 58; x++) m.set(x, y, r() < 0.07 ? 'R' : 'X');
  disc(m, 14, 8, 5, 'X');
  for (let y = 3; y < 14; y++) for (let x = 9; x < 20; x++) if (m.get(x, y) === 'X' && r() < 0.28 && Math.hypot(x - 14, y - 8) > 2) m.set(x, y, 'R');
  disc(m, 36, 6, 5.5, 'G');
  disc(m, 30, 34, 3.5, 'S'); disc(m, 13, 37, 2.2, 'G'); disc(m, 20, 42, 2.5, 'M');
  const C: [number, number] = [32, 25];
  path(m, [[1, 20], [10, 21], [22, 24], C]); path(m, [C, [31, 30], [30, 34]]);
  path(m, [C, [27, 24], [24, 16], [18, 11], [15, 8]]); path(m, [C, [40, 24], [48, 22], [54, 22]]);
  path(m, [[40, 24], [39, 15], [36, 10], [36, 8]]); path(m, [[30, 34], [20, 36], [13, 37]]); path(m, [[13, 37], [17, 40], [20, 42]]);
  rect(m, 58, 0, 60, 45, 'W');
  rect(m, 58, 25, 60, 25, 'Z'); // stepping stones across the river below Sunningrocks
  for (let y = 0; y < 46; y++) for (let x = 61; x < 64; x++) m.set(x, y, r() < 0.4 ? 'T' : 'G');
  // The gorge, upstream: the river squeezed into white water between sheer rock walls (q), with a rocky lip (X) to stand on.
  rect(m, 58, 1, 60, 11, 'w'); rect(m, 56, 1, 57, 11, 'q'); rect(m, 61, 1, 62, 11, 'q');
  rect(m, 53, 2, 55, 10, 'X'); path(m, [[54, 22], [53, 16], [54, 10]], 'D');
  rect(m, 29, 17, 35, 23, 'R'); rect(m, 31, 18, 33, 23, 'D'); m.set(32, 24, 'D');
  for (const [x, y] of [[33, 3], [39, 3], [33, 9], [39, 9]] as const) m.set(x, y, 'O');
  for (let x = 0; x < 64; x++) m.set(x, 0, 'T');
  for (let x = 0; x < 58; x++) m.set(x, 45, x < 31 ? 'P' : 'T');
  for (let y = 0; y < 46; y++) m.set(0, y, 'F');
  m.set(0, 20, 'D');
  // North from Fourtrees, up onto the moor: the path splits around the Great Rock and joins again beyond it.
  path(m, [[36, 8], [34, 7], [34, 4], [36, 2], [36, 0]]); path(m, [[36, 8], [38, 7], [38, 4], [36, 2]]);
  rect(m, 35, 4, 37, 6, 'g'); // the Great Rock, where the leaders stand at Gatherings
  undergrowth(m, rng(97), [[36, 6, 7], [30, 34, 5], [13, 37, 4], [20, 42, 4], [14, 8, 7], [53, 22, 6], [32, 24, 4], [54, 6, 5]]);
  return m;
}

/** Scatter patches of bracken and the odd rock over open grass, away from paths and the places in `keep` ([x, y, radius]).
 *  Uses its own random stream, so the rest of the map stays exactly as it was. */
function undergrowth(m: Grid, r: () => number, keep: [number, number, number][]) {
  const clear = (x: number, y: number, d: number) => {
    if (keep.some(([kx, ky, kr]) => Math.hypot(x - kx, y - ky) < kr)) return false;
    for (let dy = -d; dy <= d; dy++) for (let dx = -d; dx <= d; dx++) if ('DSXgFWZ'.includes(m.get(x + dx, y + dy))) return false;
    return true;
  };
  for (let i = 0; i < 46; i++) {
    const cx = 2 + r() * (m.w - 4), cy = 2 + r() * (m.h - 4), rx = 1 + r() * 1.8, ry = 0.8 + r() * 1.2;
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++)
      if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1 && 'GY'.includes(m.get(x, y)) && clear(x, y, 1)) m.set(x, y, 'k');
  }
  for (let i = 0; i < 70; i++) {
    const x = 1 + Math.floor(r() * (m.w - 2)), y = 1 + Math.floor(r() * (m.h - 2));
    if (m.get(x, y) === 'G' && clear(x, y, 2)) m.set(x, y, 'R');
  }
}

function buildCamp() {
  // The clearing, ringed by a single wall of thick bracken (K), with forest beyond.
  const m = new Grid(30, 22, 'T'), r = rng(5);
  disc(m, 15, 11, 12, 'S', 8);
  rect(m, 14, 19, 16, 21, 'D');
  for (const [x, y] of [[14, 4], [15, 4], [16, 4], [15, 3], [14, 3], [16, 3]] as const) m.set(x, y, 'h');
  for (const [x, y] of [[20, 6], [21, 6], [5, 7], [6, 7], [21, 16], [22, 16], [8, 16], [9, 16], [26, 10]] as const) m.set(x, y, 'N');
  m.set(24, 10, 'Y'); m.set(25, 10, 'Y'); m.set(12, 12, 'p');
  const open = (x: number, y: number) => !'TK#'.includes(m.get(x, y));
  const ring: [number, number][] = [];
  for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
    if (m.get(x, y) !== 'T') continue;
    let edge = false;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (open(x + dx, y + dy)) edge = true;
    if (edge) ring.push([x, y]);
  }
  for (const [x, y] of ring) m.set(x, y, 'K');
  for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) if (m.get(x, y) === 'T') { const v = r(); if (v < 0.3) m.set(x, y, 'B'); else if (v < 0.36) m.set(x, y, 'G'); }
  return m;
}

/** WindClan's moor: open heather and short grass, gorse, the old camp hollow, and the Thunderpath to the east. */
function buildMoor() {
  const W = 58, m = new Grid(W, 34, 'V'), r = rng(23);
  for (let y = 0; y < 34; y++) for (let x = 0; x < 48; x++) { const v = r(); m.set(x, y, v < 0.3 ? 'E' : v < 0.35 ? 'B' : v < 0.38 ? 'R' : 'V'); }
  // The old WindClan camp: a sandy hollow ringed with gorse, open on the west.
  disc(m, 16, 14, 5, 'B', 4.5); disc(m, 16, 14, 4, 'S', 3.5); rect(m, 11, 13, 12, 15, 'S');
  // The Thunderpath, with a tunnel underneath where the road crosses a ditch.
  rect(m, 43, 0, 44, 33, 'Q'); m.set(43, 24, 'U'); m.set(44, 24, 'U');
  for (let y = 0; y < 34; y++) for (let x = 45; x < W; x++) m.set(x, y, r() < 0.3 ? 'E' : 'V');
  // Past the Thunderpath: the Twoleg farm. A red barn (J walls, A roof, I open doorway) in a yard of beaten earth.
  rect(m, 46, 18, 56, 26, 'D');
  rect(m, 48, 12, 54, 13, 'A'); rect(m, 48, 14, 54, 17, 'J'); m.set(51, 17, 'I');
  for (const [x, y] of [[47, 11], [55, 11], [46, 27], [56, 27]] as const) m.set(x, y, 'B');
  rect(m, 45, 18, 46, 25, 'D'); // through the tunnel, the track up to the farm
  path(m, [[0, 17], [8, 15], [11, 14]], 'D'); path(m, [[21, 14], [30, 18], [38, 23], [42, 24]], 'D');
  for (let x = 0; x < W; x++) { m.set(x, 0, 'R'); m.set(x, 33, 'R'); }
  path(m, [[29, 8], [29, 1]], 'D'); rect(m, 28, 0, 30, 0, 'D'); // north to Highstones
  for (let y = 0; y < 34; y++) { m.set(0, y, 'R'); m.set(W - 1, y, 'R'); }
  m.set(0, 17, 'D');
  return m;
}

/** Highstones: a tunnel (Mothermouth) winding up through the rock to the cave of the Moonstone. c is rock wall, C cave floor, * the Moonstone. */
function buildHighstones() {
  const m = new Grid(24, 30, 'c');
  const pts: [number, number][] = [[12, 29], [12, 25], [8, 21], [9, 16], [14, 13], [12, 9]];
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, b] = pts[i]!, [e, f] = pts[i + 1]!, n = Math.max(Math.abs(e - a), Math.abs(f - b)) * 2;
    for (let k = 0; k <= n; k++) disc(m, a + ((e - a) * k) / n, b + ((f - b) * k) / n, 1.3, 'C');
  }
  disc(m, 12, 6, 5, 'C', 4);
  m.set(12, 5, '*');
  return m;
}

export const MAPS: Record<MapId, Grid> = { garden: buildGarden(), forest: buildForest(), camp: buildCamp(), moor: buildMoor(), highstones: buildHighstones() };
