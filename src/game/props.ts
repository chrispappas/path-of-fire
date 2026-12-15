// Props: trees, bushes, bracken and rocks. Each is drawn once per tile and season into its own small sprite, and the
// engine sorts them by depth with the cats, so a cat can slip behind a tree trunk or wade into a bush. The map's ground
// layer (tiles.ts) only paints the ground and a shadow under them.
//
// Every prop tile picks a kind and size from a hash of its position, so the same tile always looks the same:
//  T  trees: round forest trees, skinny maples, broad elms and feathery larches, none as big as the Fourtrees oaks
//  B  bushes (slow you down): small, wide and low, or tall hawthorn with berries; gorse with yellow flowers on the moor
//  k  bracken (slows you down): a patch of arching fronds
//  K  bracken wall (solid): the thick single ring of bracken around the ThunderClan camp
//  R  rocks: lumpy boulders, flat slabs, angular standing stones and little clusters
import { FEATURES, MAPS, type Feature, type MapId } from './maps';
import { drawFeature } from './dens';
import { type Season, seasonal } from './seasons';
import { branches } from './tiles';
import { hash } from './util';

export const PROPS = new Set(['T', 'B', 'R', 'K', 'k', 'n']);
export interface Sprite { c: HTMLCanvasElement; ox: number; oy: number; base: number }

type Paint = (x: number, y: number, w: number, h: number, c: string) => void;
type Ellipse = [number, number, number, number]; // cx, cy, rx, ry in pixels, tile-local
type Cols = [string, string, string, string]; // outline, dark, mid, light

/** A shaded union of ellipses, lit from the upper left: canopies, bushes, boulders. `grain` speckles the inside. */
function lumps(P: Paint, L: Ellipse[], cols: Cols, seed: (i: number) => number, grain = 0.14) {
  const v = (x: number, y: number) => { let m = -9; for (const [cx, cy, rx, ry] of L) m = Math.max(m, 1 - ((x - cx) / rx) ** 2 - ((y - cy) / ry) ** 2); return m; };
  let x0 = 99, x1 = -99, y0 = 99, y1 = -99;
  for (const [cx, cy, rx, ry] of L) { x0 = Math.min(x0, cx - rx); x1 = Math.max(x1, cx + rx); y0 = Math.min(y0, cy - ry); y1 = Math.max(y1, cy + ry); }
  for (let y = Math.floor(y0); y <= y1; y++) for (let x = Math.floor(x0); x <= x1; x++) {
    const px = x + 0.5, py = y + 0.5, f = v(px, py);
    if (f <= 0) continue;
    const edge = v(px - 1, py) <= 0 || v(px + 1, py) <= 0 || v(px, py - 1) <= 0 || v(px, py + 1) <= 0;
    const lit = v(px - 1.6, py - 1.6) < f - 0.1, dark = v(px + 1.6, py + 1.6) < f - 0.1;
    let k = edge ? 0 : lit ? 3 : dark ? 1 : 2;
    const n = seed(((x + 40) * 53 + (y + 40) * 7) % 997 + 200);
    if (!edge && n < grain) k = Math.max(1, k - 1);
    else if (!edge && k === 2 && n > 1 - grain * 0.6) k = 3;
    P(x, y, 1, 1, cols[k]!);
  }
}

/** Deciduous trees lose their leaves: all of them in leaf-bare, about a third in leaf-fall. */
const bare = (season: Season, h: (i: number) => number) => season === 'leaf-bare' || (season === 'leaf-fall' && h(5) < 0.35);

type TreeKind = 'round' | 'maple' | 'elm' | 'larch';
export const treeKind = (tx: number, ty: number): TreeKind => {
  const v = hash(tx, ty, 31);
  return v < 0.34 ? 'round' : v < 0.58 ? 'maple' : v < 0.8 ? 'elm' : 'larch';
};

function trunk(P: Paint, x: number, top: number, w: number) {
  P(x - 1, top, w + 2, 16 - top, '#24140a'); P(x, top, w, 16 - top, '#4a2e18'); P(x, top, 1, 16 - top, '#6a4426');
  P(x - 2, 14, 2, 2, '#24140a'); P(x + w, 14, 2, 2, '#24140a'); // root flare
}

function tree(P: Paint, h: (i: number) => number, season: Season, kind: TreeKind) {
  const s = 0.82 + h(32) * 0.3; // size: no two trees quite alike
  const lean = Math.round((h(33) - 0.5) * 2);
  const leafless = bare(season, h);
  switch (kind) {
    case 'round': {
      if (leafless) { branches(P, 7, 15, 6 * s, 3.5, 3, h, -Math.PI / 2 + (h(8) - 0.5) * 0.3, season === 'leaf-bare'); return; }
      trunk(P, 7, 6, 3);
      lumps(P, [[8 + lean, 3 - 3 * s, 7 * s, 6.4 * s], [4.5 + lean, 5, 4 * s, 3.6 * s], [11.5 + lean, 5, 4 * s, 3.6 * s]], ['#163a1c', '#24512a', '#2f6a33', '#4b8f40'], h);
      return;
    }
    case 'maple': { // skinny and tall
      if (leafless) { branches(P, 7.5, 15, 9 * s, 2, 3, (i) => h(i) * 0.5, -Math.PI / 2, season === 'leaf-bare'); return; }
      trunk(P, 7, 2, 2);
      lumps(P, [[8 + lean, -3 - 4 * s, 4.2, 8 * s], [8 + lean, 2, 5, 4.5], [6 + lean, -4 * s, 3, 4], [10 + lean, -2 * s, 3, 4]], ['#1a3e14', '#2e6a24', '#4a8a30', '#78b048'], h, 0.18);
      return;
    }
    case 'elm': { // thick trunk, a broad vase-shaped crown
      if (leafless) { branches(P, 7, 15, 7 * s, 5, 4, h, -Math.PI / 2 + (h(8) - 0.5) * 0.2, season === 'leaf-bare'); return; }
      trunk(P, 6, 4, 4); P(5, 3, 2, 3, '#4a2e18'); P(9, 3, 2, 3, '#4a2e18');
      lumps(P, [[8 + lean, -4 * s, 8.6 * s, 6.2 * s], [2.5 + lean, 2, 5 * s, 4.2], [13.5 + lean, 2, 5 * s, 4.2], [8, 3, 6, 3]], ['#102a20', '#1c4630', '#28603e', '#3e7a4e'], h, 0.16);
      return;
    }
    case 'larch': { // a narrow, feathery cone; it turns gold and drops its needles, unlike a pine
      const top = Math.round(-14 * s);
      trunk(P, 7, top + 4, 2);
      if (leafless) {
        for (let y = top + 3; y < 10; y += 2) { const w = Math.round(((y - top) / (10 - top)) * 6); P(8 - w, y, w, 1, '#3a2414'); P(9, y + 1, w, 1, '#3a2414'); if (season === 'leaf-bare') P(8 - w, y - 1, 2, 1, '#eef2f8'); }
        return;
      }
      for (let y = top; y < 11; y++) {
        const t = (y - top) / (11 - top), half = Math.max(1, Math.round(1 + t * 6 + (y % 3 === 0 ? 1 : 0)));
        P(8 - half - 1, y, half * 2 + 2, 1, '#163414');
        P(8 - half, y, half * 2, 1, y % 3 === 1 ? '#3a7a2c' : '#58983a');
        P(8 - half, y, Math.max(1, (half * 0.6) | 0), 1, '#8cc05a');
        if (h(y + 40) < 0.3) P(8 + half - 2, y, 1, 1, '#2a5a20');
      }
      return;
    }
  }
}

function bush(P: Paint, h: (i: number) => number, moor: boolean) {
  const v = h(41);
  if (moor) { // gorse: spiky, dark, dotted with yellow flowers
    lumps(P, [[8, 9, 6.5, 4.5], [5, 8, 3.5, 3.5], [11, 7.5, 3.5, 3.5]], ['#1e2e14', '#34482a', '#46602e', '#5e7a3a'], h, 0.3);
    for (let i = 0; i < 9; i++) P(2 + ((h(i + 50) * 12) | 0), 4 + ((h(i + 60) * 8) | 0), 1, 1, i % 3 ? '#f0d030' : '#f8e870');
    return;
  }
  const cols: Cols = ['#1e4620', '#2f6a2e', '#3f7d36', '#5a9a48'];
  if (v < 0.35) lumps(P, [[8, 10, 5.5, 4.6], [5, 12, 3, 2.5]], cols, h); // small
  else if (v < 0.7) lumps(P, [[5, 10.5, 4.6, 3.6], [11, 10, 4.8, 4], [8, 8.5, 4, 3.4]], cols, h); // wide and low
  else { // hawthorn: tall, with red berries
    lumps(P, [[8, 6, 5.5, 6], [5, 10, 4, 3.5], [11, 10, 4, 3.5]], ['#1a3a1c', '#2a5a2a', '#3a7030', '#528a40'], h);
    for (let i = 0; i < 6; i++) P(3 + ((h(i + 70) * 10) | 0), 2 + ((h(i + 80) * 10) | 0), 1, 1, '#c8243e');
  }
}

/** Bracken fronds: arching stems with paired leaflets. `tall` for the camp wall. */
function fronds(P: Paint, h: (i: number) => number, n: number, tall: number) {
  for (let i = 0; i < n; i++) {
    const x0 = 1 + ((h(i + 10) * 14) | 0), len = Math.round(tall * (0.7 + h(i + 20) * 0.4)), dir = h(i + 30) < 0.5 ? -1 : 1;
    const dark = i % 2 === 0;
    for (let k = 0; k < len; k++) {
      const y = 15 - k, x = x0 + Math.round(dir * (k / len) ** 2 * 4);
      P(x, y, 1, 1, '#2a5018');
      if (k > 1 && k % 2 === (i & 1)) { // leaflets droop diagonally off each side of the stem
        const w = Math.max(1, Math.round((1 - k / len) * 4 + 1));
        for (let j = 1; j <= w; j++) { P(x - j, y + (j >> 1), 1, 1, dark ? '#3e7a28' : '#5a9a34'); P(x + j, y + (j >> 1), 1, 1, dark ? '#4c8a2e' : '#6aac40'); }
      }
    }
  }
}

function rock(P: Paint, h: (i: number) => number) {
  const v = h(43), warm = h(44) < 0.5;
  const cols: Cols = warm ? ['#3e3a34', '#6a6258', '#8e867a', '#b4ac9e'] : ['#36383a', '#5c6064', '#82868a', '#aaaeb2'];
  if (v < 0.35) { // a lumpy boulder from two or three blobs
    const L: Ellipse[] = [[8, 9, 5 + h(45) * 2, 4 + h(46) * 2]];
    L.push([4 + h(47) * 3, 11, 3 + h(48) * 2, 3]);
    if (h(49) < 0.6) L.push([10 + h(50) * 3, 6 + h(51) * 3, 3 + h(52) * 2, 3]);
    lumps(P, L, cols, h, 0.08);
    if (h(53) < 0.4) for (let i = 0; i < 6; i++) P(5 + ((h(i + 90) * 6) | 0), 4 + ((h(i + 95) * 3) | 0), 1, 1, '#5a7a3a'); // moss
  } else if (v < 0.6) { // a flat slab with a crack
    lumps(P, [[8, 11, 7.2, 3.6], [6, 10, 4, 3]], cols, h, 0.05);
    const cx = 5 + ((h(54) * 6) | 0); P(cx, 10, 1, 2, cols[0]); P(cx + 1, 12, 1, 2, cols[0]);
  } else if (v < 0.82) { // an angular standing stone
    const top = -2 - Math.round(h(55) * 5), peak = 6 + Math.round((h(56) - 0.5) * 4);
    const poly: [number, number][] = [[3, 15], [2, 8], [peak - 2, top + 2], [peak, top], [13, 5], [14, 15]];
    const inside = (x: number, y: number) => {
      let c = false;
      for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const [xi, yi] = poly[i]!, [xj, yj] = poly[j]!;
        if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
      }
      return c;
    };
    for (let y = top - 1; y < 16; y++) for (let x = 0; x < 16; x++) {
      const px = x + 0.5, py = y + 0.5;
      if (!inside(px, py)) continue;
      const edge = !inside(px - 1, py) || !inside(px + 1, py) || !inside(px, py - 1) || !inside(px, py + 1);
      const ridge = peak + (py - top) * 0.25; // a facet line running down from the peak
      P(x, y, 1, 1, edge ? cols[0] : px < ridge - 1 ? cols[3] : px < ridge + 2 ? cols[2] : cols[1]);
    }
  } else { // a cluster of small stones
    lumps(P, [[5, 11, 3.6, 2.8]], cols, h, 0.05);
    lumps(P, [[11, 12, 3.2, 2.5]], cols, (i) => h(i + 3), 0.05);
    lumps(P, [[8, 7.5, 2.8, 2.4]], cols, (i) => h(i + 6), 0.05);
  }
}

/** From a tile toward the middle of its camp (for which way a den's mouth faces). */
const centre = (map: MapId, tx: number, ty: number): [number, number] => (map === 'moor' ? [16 - tx, 14 - ty] : [15 - tx, 11 - ty]);

/** Burn a sprite: every colour goes to a dark, ashy brown-black. */
function char(c: HTMLCanvasElement) {
  const g = c.getContext('2d')!, img = g.getImageData(0, 0, c.width, c.height), d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    if (!d[i + 3]) continue;
    const l = (d[i]! * 0.3 + d[i + 1]! * 0.59 + d[i + 2]! * 0.11) * 0.45;
    d[i] = l * 1.15; d[i + 1] = l * 0.95; d[i + 2] = l * 0.85;
  }
  g.putImageData(img, 0, 0);
}

/** Nettles: upright stems with jagged, drooping leaf pairs. */
function nettles(P: Paint, h: (i: number) => number) {
  for (let i = 0; i < 6; i++) {
    const x = 2 + ((h(i + 10) * 12) | 0), len = 7 + ((h(i + 20) * 6) | 0);
    P(x, 15 - len, 1, len, '#2a4a1a');
    for (let k = 2; k < len; k += 3) { const y = 15 - k; P(x - 2, y, 2, 1, '#3a6a24'); P(x - 3, y + 1, 1, 1, '#2e5a1e'); P(x + 1, y, 2, 1, '#4a7a2c'); P(x + 3, y + 1, 1, 1, '#2e5a1e'); }
    P(x - 1, 15 - len, 3, 1, '#4a7a2c');
  }
}

const featureAt = new Map<string, Feature>();
for (const [map, fs] of Object.entries(FEATURES)) for (const f of fs) featureAt.set(`${map}:${f.x},${f.y}`, f);

const cache = new Map<string, Sprite>();
/** The sprite for the prop on this tile in a season, or null if the tile has none. `charred`: after the fire. */
export function propSprite(map: MapId, tx: number, ty: number, season: Season, charred = false): Sprite | null {
  const t = MAPS[map].get(tx, ty), feat = featureAt.get(`${map}:${tx},${ty}`);
  if (!feat && !PROPS.has(t)) return null;
  const key = `${map}:${season}:${tx},${ty}${charred ? ':c' : ''}`;
  let sp = cache.get(key);
  if (sp) return sp;
  const big = !!feat, OX = big ? 48 : 16, OY = big ? 48 : 32, c = document.createElement('canvas');
  c.width = big ? 128 : 48; c.height = big ? 96 : 50;
  const g = c.getContext('2d')!;
  const P: Paint = (x, y, w, hh, col) => { g.fillStyle = col; g.fillRect(OX + Math.round(x), OY + Math.round(y), w, hh); };
  const h = (i: number) => hash(tx, ty, i);
  let base = 13;
  // Gorse rather than bracken: the WindClan camp's wall, and either side of ThunderClan's entrance tunnel.
  const gorse = t === 'K' && (map === 'moor' || (map === 'camp' && Math.abs(tx - 15) <= 2 && ty >= 18));
  if (feat) {
    const d = Math.hypot(...centre(map, tx, ty));
    base = drawFeature(feat.kind, P, h, season, lumps, fronds, d ? [centre(map, tx, ty)[0] / d, centre(map, tx, ty)[1] / d] : [0, 1]);
  }
  else if (gorse) { lumps(P, [[8, 6, 9, 8], [3, 11, 6, 5], [13, 11, 6, 5]], ['#1e2e14', '#34482a', '#46602e', '#5e7a3a'], h, 0.3); for (let i = 0; i < 10; i++) P(((h(i + 50) * 16) | 0), -1 + ((h(i + 60) * 14) | 0), 1, 1, i % 3 ? '#f0d030' : '#f8e870'); base = 15; }
  else if (t === 'n') { nettles(P, h); base = 14; }
  else if (t === 'T') { tree(P, h, season, treeKind(tx, ty)); base = 14; }
  else if (t === 'B') bush(P, h, map === 'moor');
  else if (t === 'k') { lumps(P, [[8, 13, 7, 3]], ['#1a3412', '#24461a', '#2e5a1e', '#3a6c24'], h, 0.2); fronds(P, h, 7 + ((h(1) * 3) | 0), 13); base = 14; }
  else if (t === 'K') { P(0, 6, 16, 10, '#1e3c14'); fronds(P, h, 9, 18); fronds(P, (i) => h(i + 100), 6, 12); base = 15; }
  else rock(P, h);
  seasonal(c, season, tx * 16 - OX, ty * 16 - OY);
  if (charred && t !== 'R') char(c);
  sp = { c, ox: OX, oy: OY, base };
  cache.set(key, sp);
  return sp;
}
