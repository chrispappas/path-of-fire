// Map layouts as tile-letter grids, generated from seeded random so they never change.
// G grass, L lawn, f flowers, D dirt path, S sand, p fresh-kill pile, X flat rock, M marsh,
// Y fern, k bracken (slow), T tree, O great oak, P pine, B bush, R rock, h highrock, W water, F fence,
// H house, K bracken/gorse wall, N den (drawn by a feature), n nettles (slow), e entrance tunnel, V moor grass, E heather, Q Thunderpath, U tunnel mouth, Z stepping stones.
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
export const SLOW = new Set(['B', 'k', 'n']);
export const SOLID = new Set(['u', 'T', 'P', 'R', 'W', 'F', 'H', 'K', 'h', 'N', 'O', 'Q', 'Z', 'J', 'A', 'c', '*', 'g', 'q', 'w', '#']); // Z: RiverClan can cross; you can't
const OBSTACLE = 'TPBR';

/** Things drawn as one sprite over several tiles (dens, the fallen tree, the Tallrock...): kind and anchor tile.
 *  The tiles they cover are set solid ('N') by the map builder; props.ts draws them. */
export interface Feature { x: number; y: number; kind: string }
export const FEATURES: Record<MapId, Feature[]> = { garden: [], forest: [], camp: [], moor: [], highstones: [] };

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
  // Rusty's garden: a small lawn behind a little cottage, fenced off from the neighbours' gardens on two sides
  // and from the woods on the east. Past the fences, the neighbours' grass and trees.
  for (let y = 0; y < 22; y++) for (let x = 0; x < 13; x++) { const v = r(); if (v < 0.16) m.set(x, y, 'T'); else if (v < 0.22) m.set(x, y, 'B'); }
  rect(m, 5, 5, 12, 17, 'L');
  rect(m, 5, 1, 11, 4, 'H'); rect(m, 12, 0, 12, 4, 'G'); m.set(12, 2, 'T'); // the cottage, a tree by its corner
  rect(m, 4, 1, 4, 18, 'F'); rect(m, 4, 18, 12, 18, 'F'); // the neighbours' fences
  for (const [x, y] of [[5, 0], [6, 0], [7, 0], [8, 0], [9, 0], [10, 0], [11, 0], [4, 0]] as const) m.set(x, y, 'G');
  // A flower bed along the cottage wall (either side of the door), and another in the far corner by the fence.
  for (const x of [5, 6, 7, 9, 10, 11]) m.set(x, 5, 'f');
  rect(m, 5, 15, 7, 17, 'f');
  m.set(11, 8, 'T'); m.set(6, 11, 'T'); // two little garden trees
  m.set(12, 16, 'B'); // a shrub by the fence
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
  // The rocky ravine the camp hides in: a ragged ring of rock walls, with a boulder or two tumbled off its lip.
  { const rr = rng(23);
    for (let y = 15; y < 25; y++) for (let x = 27; x < 38; x++) {
      const d = Math.hypot((x - 32) / 4.3, (y - 20) / 4.4) + (rr() - 0.5) * 0.35;
      if (d < 1) m.set(x, y, 'u'); else if (d < 1.25 && rr() < 0.25) m.set(x, y, 'R');
    } }
  rect(m, 31, 18, 33, 23, 'D'); m.set(32, 24, 'D');
  for (const [x, y] of [[33, 3], [39, 3], [33, 9], [39, 9]] as const) m.set(x, y, 'O');
  for (let x = 0; x < 64; x++) m.set(x, 0, 'T');
  for (let x = 0; x < 58; x++) m.set(x, 45, x < 31 ? 'P' : 'T');
  for (let y = 0; y < 46; y++) m.set(0, y, 'F');
  m.set(0, 20, 'D');
  // North from Fourtrees, up onto the moor: the path splits around the Great Rock and joins again beyond it.
  path(m, [[36, 8], [34, 7], [34, 4], [36, 2], [36, 0]]); path(m, [[36, 8], [38, 7], [38, 4], [36, 2]]);
  rect(m, 35, 4, 37, 6, 'g'); // the Great Rock, where the leaders stand at Gatherings
  m.set(37, 17, 'G'); FEATURES.forest.push({ kind: 'secretGap', x: 37, y: 17 }); // the camp's back way in: only a shadow in the undergrowth
  undergrowth(m, rng(97), [[36, 6, 7], [30, 34, 5], [13, 37, 4], [20, 42, 4], [14, 8, 7], [53, 22, 6], [32, 24, 4], [54, 6, 5], [37, 18, 2]]);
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

/** ThunderClan's camp: a sandy ravine clearing under the Highrock, ringed by a single wall of thick bracken (gorse by
 *  the entrance), with forest beyond. Laid out after the Warriors wiki's description of the forest camp. */
function buildCamp() {
  const m = new Grid(30, 22, 'T'), r = rng(5), F = FEATURES.camp;
  const den = (kind: string, ax: number, ay: number, tiles: [number, number][]) => { for (const [x, y] of tiles) m.set(x, y, 'N'); F.push({ kind, x: ax, y: ay }); };
  disc(m, 15, 11, 12, 'S', 8);
  rect(m, 15, 19, 15, 21, 'e'); F.push({ kind: 'gorseArch', x: 15, y: 20 }); // the entrance: a gorse tunnel, one cat wide
  for (const [x, y] of [[14, 4], [15, 4], [16, 4], [15, 3], [14, 3], [16, 3]] as const) m.set(x, y, 'h');
  rect(m, 14, 5, 16, 5, 'D'); // scuffed earth at the foot of the Highrock
  for (const [x, y] of [[17, 4], [18, 4], [17, 5]] as const) m.set(x, y, 'n'); // the nettle patch by the Highrock
  // Warriors' den: a thornbush with low-hanging branches, a few paces from the Highrock, looking across to the entrance.
  den('thornbush', 20, 6, [[19, 5], [20, 5], [21, 5], [19, 6], [20, 6], [21, 6]]);
  // Nursery: a bramble bush so thick it looks impenetrable, beside the warriors' den.
  den('bramble', 24, 8, [[23, 7], [24, 7], [23, 8], [24, 8]]);
  // Medicine den, in a shadowy corner: a fern tunnel into a small grassy clearing with a pool and a rock split by a crack.
  for (const [x, y] of [[24, 10], [25, 10], [24, 13], [25, 13], [23, 13], [23, 10]] as const) m.set(x, y, 'k'); // the fern walls
  rect(m, 24, 11, 25, 12, 'G');
  den('splitrock', 26, 10, [[26, 10], [26, 11]]);
  den('pool', 26, 12, [[26, 12]]);
  // Apprentices' den: a clump of ferns in a corner, with a mossy stump in front where they share prey.
  den('ferns', 8, 16, [[8, 16], [9, 16]]);
  den('stump', 10, 15, [[10, 15]]);
  // Elders' den: under the tangled branches of a fallen tree. The prisoner's nest is at the tree's other, root end.
  den('log', 6, 7, [[5, 7], [6, 7], [7, 7], [8, 7]]);
  den('stump', 6, 13, [[6, 13]]); den('stump', 22, 14, [[22, 14]]);
  m.set(12, 12, 'p'); // the fresh-kill pile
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
  // Behind the nursery: a wall of ferns you can push through (k), the dirtplace (a sandy patch bound by nettles), and the
  // easiest way to sneak out of camp, through more ferns off the east edge.
  const back: [number, number][] = [[26, 6], [26, 7], [27, 6], [28, 6], [27, 7], [28, 7], [29, 6], [29, 7]]; // two tiles tall, so a cat never snags on the edges
  for (const [x, y] of back) m.set(x, y, x === 26 || x === 29 ? 'k' : 'S');
  for (const [x, y] of [[27, 5], [28, 5], [27, 8], [28, 8]] as const) m.set(x, y, 'n');
  F.push({ kind: 'dirtplace', x: 27, y: 6 });
  // Keep the rest of the outside out of reach: anything open next to the new way becomes bracken wall.
  const way = new Set([...back, [27, 5], [28, 5], [27, 8], [28, 8]].map(([x, y]) => `${x},${y}`));
  for (const k of way) {
    const [x, y] = k.split(',').map(Number) as [number, number];
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const t = m.get(x + dx, y + dy);
      if (!way.has(`${x + dx},${y + dy}`) && !'TKNRh#'.includes(t) && x + dx > 25) m.set(x + dx, y + dy, 'K');
    }
  }
  return m;
}

/** WindClan's moor: open heather and short grass, gorse, the old camp hollow, and the Thunderpath to the east. */
function buildMoor() {
  const W = 58, m = new Grid(W, 34, 'V'), r = rng(23);
  for (let y = 0; y < 34; y++) for (let x = 0; x < 48; x++) { const v = r(); m.set(x, y, v < 0.3 ? 'E' : v < 0.35 ? 'B' : v < 0.38 ? 'R' : 'V'); }
  // WindClan's camp: a sandy hollow ringed with gorse (K), entered from the west through a heather tunnel. The Tallrock
  // stands in the middle; the dens are gorse bushes round the edge; warriors sleep out under the sky.
  disc(m, 16, 14, 5, 'K', 4.5); disc(m, 16, 14, 4, 'S', 3.5);
  rect(m, 11, 13, 12, 15, 'K'); rect(m, 11, 14, 12, 14, 'e');
  const F = FEATURES.moor;
  F.push({ kind: 'heatherArch', x: 11, y: 14 }); // one arch over both tunnel tiles
  rect(m, 15, 13, 17, 13, 'N'); F.push({ kind: 'tallrock', x: 16, y: 13 }); // broad: it covers three tiles
  // Each den on the gorse ring, in the direction (degrees, 0 = east, the far end) it lies from the middle.
  for (const [kind, deg] of [['leaderDen', 0], ['eldersDen', 40], ['apprenticesDen', 140], ['nurseryDen', 220], ['medicineDen', 300]] as const) {
    let best: [number, number] = [0, 0], bd = 9;
    for (let y = 8; y <= 20; y++) for (let x = 10; x <= 22; x++) {
      if (m.get(x, y) !== 'K') continue;
      const a = Math.atan2(y - 14, x - 16), d = Math.abs(Math.atan2(Math.sin(a - (deg * Math.PI) / 180), Math.cos(a - (deg * Math.PI) / 180)));
      if (d < bd) { bd = d; best = [x, y]; }
    }
    m.set(best[0], best[1], 'N'); F.push({ kind, x: best[0], y: best[1] });
  }
  F.push({ kind: 'nest', x: 14, y: 16 }, { kind: 'nest', x: 18, y: 16 }, { kind: 'nest', x: 15, y: 11 }); // warriors' nests in the open
  F.push({ kind: 'huntingStones', x: 18, y: 15 }, { kind: 'grindingStone', x: 18, y: 12 });
  // The Thunderpath, with a tunnel underneath where the road crosses a ditch.
  rect(m, 43, 0, 44, 33, 'Q'); m.set(43, 24, 'U'); m.set(44, 24, 'U');
  for (let y = 0; y < 34; y++) for (let x = 45; x < W; x++) m.set(x, y, r() < 0.3 ? 'E' : 'V');
  // Past the Thunderpath: the Twoleg farm. A red barn (J walls, A roof, I open doorway) in a yard of beaten earth.
  rect(m, 46, 18, 56, 26, 'D');
  rect(m, 48, 12, 54, 13, 'A'); rect(m, 48, 14, 54, 17, 'J'); m.set(51, 17, 'I');
  for (const [x, y] of [[47, 11], [55, 11], [46, 27], [56, 27]] as const) m.set(x, y, 'B');
  rect(m, 45, 18, 46, 25, 'D'); // through the tunnel, the track up to the farm
  path(m, [[0, 17], [8, 15], [10, 14]], 'D'); path(m, [[18, 20], [30, 19], [38, 23], [42, 24]], 'D'); // to the camp's heather tunnel; from below the camp to the Thunderpath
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
