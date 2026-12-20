// Tile pixel art. Each map is drawn once into an offscreen canvas, the first time it is needed.
import { MAPS, type MapId } from './maps';
import { type Season, seasonal } from './seasons';
import { T, hash } from './util';


/** Ground under bushes, rocks and trees: forest grass, or moor grass on the moor. */
let moorGround = false;
/** The season being drawn (set while a map canvas is built). */
let drawSeason: Season = 'greenleaf';
/** The map being drawn (set while a map canvas is built), so a tile can look at its neighbours. */
let drawMap: MapId | null = null;

/** The big landmark rocks, as unions of ellipses in tile units (cx, cy, rx, ry), so they get lumpy, non-square outlines.
 *  Only drawn on that rock's own tiles ('h' in camp, 'g' at Fourtrees): keep each shape inside them. */
const BIG_ROCKS: Partial<Record<MapId, [number, number, number, number][]>> = {
  // The Highrock: a tall crown on the right, and a lower ledge stepping down to the left where Bluestar stands.
  camp: [[15.75, 3.75, 1.2, 0.95], [15.05, 4.55, 1.05, 0.5], [16.4, 4.45, 0.6, 0.55]],
  // The Great Rock: a broad lumpy boulder with a smaller stone leaning on its lower left.
  forest: [[36.4, 5.2, 1.5, 1.15], [35.65, 6.35, 0.65, 0.55], [37.35, 6.25, 0.6, 0.65], [35.6, 4.8, 0.55, 0.7]],
};
type Paint = (x: number, y: number, w: number, h: number, c: string) => void;
function bigRock(P: Paint, tx: number, ty: number) {
  const blobs = drawMap ? BIG_ROCKS[drawMap] : undefined;
  if (!blobs) return;
  const v = (x: number, y: number) => { let m = -9; for (const [cx, cy, rx, ry] of blobs) m = Math.max(m, 1 - ((x - cx) / rx) ** 2 - ((y - cy) / ry) ** 2); return m; };
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const gx = tx + (x + 0.5) / 16, gy = ty + (y + 0.5) / 16, f = v(gx, gy), s = 2 / 16;
    if (f <= 0) continue;
    const edge = v(gx - s / 2, gy) <= 0 || v(gx + s / 2, gy) <= 0 || v(gx, gy - s / 2) <= 0 || v(gx, gy + s / 2) <= 0;
    const lit = v(gx - s, gy - s) < f - 0.06, dark = v(gx + s, gy + s) < f - 0.06;
    const grain = ((tx * 16 + x) * 7 + (ty * 16 + y) * 13) % 23 === 0;
    P(x, y, 1, 1, edge ? '#3e3a34' : lit ? '#b8b4a8' : dark ? '#5e5a52' : grain ? '#76726a' : '#8e8a80');
  }
  if (drawMap === 'camp') leaderDen(P, tx, ty);
}

/** Bluestar's den: a wide crack, big enough for her to sit in, between the Highrock's two lower lobes, widening toward the ground, with lichen hanging over it. */
function leaderDen(P: Paint, tx: number, ty: number) {
  const top = 3.92, bot = 4.8, cx = 15.96;
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const gx = tx + (x + 0.5) / 16, gy = ty + (y + 0.5) / 16;
    if (gy < top || gy > bot) continue;
    const t = (gy - top) / (bot - top); // 0 at the tip of the crack, 1 at the ground
    const row = Math.round(gy * 16), mid = cx + (row % 3 === 0 ? 0.03 : row % 3 === 1 ? -0.02 : 0); // a slight zigzag
    const half = 0.06 + Math.sqrt(t) * 0.38, d = Math.abs(gx - mid);
    if (d > half + 1 / 16) continue;
    if (d > half) { P(x, y, 1, 1, '#3e3a34'); continue; } // dark lip of the crack
    const col = Math.round(gx * 16), len = top + 0.18 + ((col * 37) % 5) / 16; // lichen strands of uneven length
    P(x, y, 1, 1, col % 2 === 0 && gy < len && t > 0.15 ? (col % 4 === 0 ? '#a8b484' : '#86946a') : '#18140f');
  }
}
/** The ground a prop stands on: what most of its neighbours are, if they're open ground (so a boulder on Sunningrocks
 *  sits on rock and gorse on the moor sits on moor grass); otherwise grass. */
function groundUnder(tx: number, ty: number): string {
  if (!drawMap) return 'G';
  const m = MAPS[drawMap], n = new Map<string, number>();
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const t = m.get(tx + dx!, ty + dy!); if ('XSDVEM'.includes(t)) n.set(t, (n.get(t) ?? 0) + 1); }
  let best = 'G', bn = 1;
  for (const [t, k] of n) if (k > bn) { best = t; bn = k; }
  if (best === 'G' && drawMap === 'camp' && ![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => m.get(tx + dx!, ty + dy!) === 'G')) return 'S'; // in camp, sand unless next to grass
  return best === 'G' && drawMap === 'moor' ? 'V' : best;
}

/** Bare branches: a trunk that forks into thinner and thinner twigs. P draws one pixel-art rectangle; seed varies the shape. */
export function branches(P: (x: number, y: number, w: number, h: number, c: string) => void, x: number, y: number, len: number, width: number,
  depth: number, seed: (i: number) => number, angle = -Math.PI / 2, snow = false) {
  const dx = Math.cos(angle), dy = Math.sin(angle);
  for (let k = 0; k < len; k++) {
    const px = Math.round(x + dx * k), py = Math.round(y + dy * k);
    P(px, py, Math.max(1, Math.round(width)), 1, width > 1.5 ? '#4a2e18' : '#2a180c');
    if (snow && k % 3 === 1 && Math.abs(dx) > 0.35) P(px, py - 1, 1, 1, '#eef2f8');
  }
  if (depth <= 0) return;
  const ex = x + dx * len, ey = y + dy * len;
  const spread = 0.45 + seed(depth) * 0.35;
  branches(P, ex, ey, len * 0.68, width * 0.6, depth - 1, (i) => seed(i + 7), angle - spread, snow);
  branches(P, ex, ey, len * 0.68, width * 0.6, depth - 1, (i) => seed(i + 13), angle + spread, snow);
  if (seed(depth + 3) < 0.5) branches(P, ex, ey, len * 0.5, width * 0.5, depth - 1, (i) => seed(i + 19), angle + (seed(depth + 5) - 0.5) * 0.4, snow);
}

export function drawTile(g: CanvasRenderingContext2D, c: string, tx: number, ty: number) {
  const X = tx * T, Y = ty * T, h = (i: number) => hash(tx, ty, i);
  let P: Paint = (x: number, y: number, w: number, hh: number, col: string) => { g.fillStyle = col; g.fillRect(X + x, Y + y, w, hh); };
  const base = (col: string, sp: string[], n = 7) => {
    P(0, 0, 16, 16, col);
    for (let i = 0; i < n; i++) P((h(i) * 15) | 0, (h(i + 20) * 15) | 0, 1, 1 + ((h(i + 40) * 2) | 0), sp[i % sp.length]!);
  };
  const grass = () => (moorGround ? base('#8a9a52', ['#9aaa5e', '#7a8a46']) : base('#4d8436', ['#5f9a40', '#3e6e2c', '#6b7a34']));
  switch (c) {
    case 'G':
      grass(); if (h(7) < 0.25) { P(4, 9, 1, 2, '#7ab84e'); P(5, 8, 1, 3, '#7ab84e'); P(6, 9, 1, 2, '#7ab84e'); }
      if (drawMap === 'camp') for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]] as const) { // a ragged edge where grass meets the sandy clearing
        if (!'Sp'.includes(MAPS.camp.get(tx + dx, ty + dy))) continue;
        for (let i = 0; i < 16; i++) {
          const d = 1 + ((h(i + 70 + dx * 3 + dy * 5) * 4) | 0);
          if (dx) P(dx < 0 ? 0 : 16 - d, i, d, 1, '#cdb27a'); else P(i, dy < 0 ? 0 : 16 - d, 1, d, '#cdb27a');
        }
      }
      break;
    case 'V': base('#8a9a52', ['#9aaa5e', '#7a8a46', '#a89a5a']); break;
    case 'E': { // heather: low tufts with purple flower-tops on moor grass
      base('#8a9a52', ['#9aaa5e', '#7a8a46']);
      for (let i = 0; i < 3; i++) {
        const x = 1 + ((h(i + 50) * 10) | 0), y = 3 + ((h(i + 60) * 9) | 0);
        P(x, y + 1, 5, 3, '#4e5a32'); P(x + 1, y + 2, 3, 2, '#5f6a3a');
        P(x, y, 1, 1, '#9a5aa8'); P(x + 2, y - 1, 1, 2, '#b07ac0'); P(x + 4, y, 1, 1, '#8a4a98'); P(x + 1, y + 1, 1, 1, '#c890d0');
      }
      break;
    }
    case 'Q': base('#3a3a3e', ['#46464a', '#2e2e32']); if (tx % 2 === 0) P(7, 3, 2, 10, '#c8c8b0'); break;
    case 'U': base('#3a3a3e', ['#46464a']); P(2, 4, 12, 12, '#55555a'); P(3, 5, 10, 11, '#0c0c0e'); break;
    case 'L': base((tx + ty) % 2 ? '#7cbc4c' : '#76b547', ['#8fcb5a', '#68a43e']); break;
    case 'f':
      base('#76b547', ['#8fcb5a']);
      ([[3, 4, '#f4e04a'], [10, 8, '#ef6f90'], [6, 11, '#ffffff'], [12, 3, '#c78cf0']] as const).forEach(([x, y, col], i) => {
        if (h(i + 60) < 0.7) { P(x, y, 2, 2, col); P(x, y + 2, 1, 2, '#3e7a2c'); }
      });
      break;
    case 'D': base('#8b6b42', ['#9c7a4c', '#765a36', '#a8885a']); break;
    case 'S':
      base('#cdb27a', ['#dcc490', '#b59a62']);
      if (drawMap === 'camp') { // thick grass where the clearing meets the bracken wall
        const m = MAPS.camp;
        for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]] as const) {
          if (m.get(tx + dx, ty + dy) !== 'K') continue;
          for (let i = 0; i < 7; i++) {
            const a = h(i + 30) * 16, b = h(i + 40) * 5;
            const x = dx ? (dx < 0 ? b : 15 - b) : a, y = dy ? (dy < 0 ? b : 15 - b) : a;
            P(x | 0, (y | 0) - 1, 1, 3, i % 2 ? '#5a8a34' : '#6e9a3e'); P((x | 0) + 1, y | 0, 1, 2, '#4a7a2c');
          }
        }
      }
      break;
    case 'p': base('#cdb27a', ['#dcc490']); P(4, 8, 8, 4, '#7a5a3a'); P(5, 6, 3, 3, '#9a7a5a'); P(9, 7, 3, 2, '#6a4a2a'); break;
    case 'X':
      P(0, 0, 16, 16, '#a39d8c'); P(0, 15, 16, 1, '#8a8576'); P((h(1) * 10) | 0, (h(2) * 12) | 0, 5, 1, '#8a8576');
      P((h(3) * 10) | 0, (h(4) * 12) | 0, 4, 1, '#bdb8aa'); P(15, 0, 1, 16, '#958f80');
      if (drawSeason === 'leaf-bare' && h(10) < 0.35) { // a thin icy glaze: flat, pale blue-grey, one glint
        const x = 1 + ((h(11) * 7) | 0), y = 2 + ((h(12) * 9) | 0), w = 6 + ((h(13) * 4) | 0);
        P(x + 1, y, w - 2, 1, '#b4c6cc'); P(x, y + 1, w, 2, '#b4c6cc'); P(x + 2, y + 1, w - 4, 1, '#c8d8de'); P(x + 2, y + 1, 1, 1, '#eef6fa');
      }
      break;
    case 'M': base('#3e5636', ['#4c683e', '#2d4228', '#6a5a3a']); if (h(9) < 0.3) { P(5, 7, 6, 3, '#2f4a52'); P(6, 8, 4, 1, '#4a6e78'); } break;
    case 'Y':
      grass();
      for (let i = 0; i < 3; i++) {
        const x = 3 + i * 4, col = i % 2 ? '#3e7a2c' : '#6aac44';
        for (let k = 0; k < 6; k++) { P(x + (k >> 1), 12 - k * 2, 1, 2, col); P(x + (k >> 1) + 1, 12 - k * 2, 1, 1, '#8ccc58'); }
      }
      break;
    case 'T': case 'B': case 'R': case 'k': case 'n': { // props (props.ts) stand on this: the ground around them, and a shadow
      const under = groundUnder(tx, ty);
      if (under === 'G') grass(); else drawTile(g, under, tx, ty);
      const w = c === 'T' ? 6 : c === 'k' || c === 'n' ? 0 : 5;
      if (w) { g.fillStyle = '#00000038'; for (let y = 12; y < 16; y++) { const k = Math.sqrt(1 - ((y - 13.5) / 2.5) ** 2); g.fillRect(X + Math.round(8 - w * k), Y + y, Math.round(2 * w * k), 1); } }
      break;
    }
    case 'O': grass(); break; // great oak: trunk drawn over the ground (greatOak 'trunk'), canopy or bare limbs overhead
    case 'P': // tall pine: needle-strewn ground and trunk here; the foliage is drawn overhead (see tallPine)
      base('#3e5a36', ['#4c683e', '#6a5a3a', '#7a5a34']);
      P(5, 13, 6, 2, '#2a3a24'); P(6, 2, 4, 13, '#2a180c'); P(7, 2, 2, 13, '#6a4426'); P(7, 4, 1, 9, '#8a5c34'); P(5, 14, 1, 2, '#2a180c'); P(10, 14, 1, 2, '#2a180c');
      break;
    case 'h': base('#cdb27a', ['#b59a62']); bigRock(P, tx, ty); break; // the Highrock
    case 'g': grass(); bigRock(P, tx, ty); break; // the Great Rock at Fourtrees
    case 'q': { // gorge wall: a sheer rock face in ledges, darkest toward the water
      const toWater = drawMap && 'wW'.includes(MAPS[drawMap].get(tx + 1, ty)) ? 1 : drawMap && 'wW'.includes(MAPS[drawMap].get(tx - 1, ty)) ? -1 : 0;
      P(0, 0, 16, 16, '#7a766c');
      for (let y = 2; y < 16; y += 5) P(0, y + ((h(y) * 2) | 0), 16, 1, '#5a564e');
      P((h(1) * 12) | 0, (h(2) * 12) | 0, 1, 3, '#5a564e'); P((h(3) * 12) | 0, (h(4) * 12) | 0, 3, 1, '#9a968a');
      if (toWater === 1) { P(10, 0, 6, 16, '#4a463e'); P(14, 0, 2, 16, '#2e2a24'); }
      if (toWater === -1) { P(0, 0, 6, 16, '#4a463e'); P(0, 0, 2, 16, '#2e2a24'); }
      break;
    }
    case 'u': { // the ravine around ThunderClan's camp: a weathered rock wall, grassy along its lip, shadowed where it drops to the path
      const at = (dx: number, dy: number) => (drawMap ? MAPS[drawMap].get(tx + dx, ty + dy) : 'u');
      const rim = (c: string) => c !== 'u' && c !== 'D';
      P(0, 0, 16, 16, '#8a8274');
      // Broken, uneven ledges: short strata that start and stop at different places on each tile.
      for (let y = 3; y < 16; y += 4) { const a = (h(y) * 6) | 0, w = 6 + ((h(y + 7) * 10) | 0), yy = y + ((h(y + 3) * 3) | 0) - 1; P(a, yy, w, 1, '#6a6356'); P(a, yy - 1, w, 1, '#9a9284'); }
      P((h(60) * 10) | 0, (h(61) * 10) | 0, 4, 3, '#7e7668'); P((h(62) * 10) | 0, (h(63) * 10) | 0, 3, 2, '#968e80'); // blotches
      for (let i = 0; i < 3; i++) P((h(i + 20) * 13) | 0, (h(i + 23) * 13) | 0, 2 + ((h(i + 26) * 3) | 0), 1, '#a8a092');
      P((h(30) * 13) | 0, (h(31) * 12) | 0, 1, 3, '#5a5448');
      if (rim(at(0, -1))) { P(0, 0, 16, 3, '#4d8436'); for (let x = 0; x < 16; x += 3) P(x + ((h(x + 40) * 2) | 0), 3, 2, 1, '#3e6e2c'); }
      if (rim(at(-1, 0))) { P(0, 0, 2, 16, '#4d8436'); P(2, 0, 1, 16, '#3e6e2c'); }
      if (rim(at(1, 0))) { P(14, 0, 2, 16, '#4d8436'); P(13, 0, 1, 16, '#3e6e2c'); }
      if (at(1, 0) === 'D') { P(11, 0, 5, 16, '#5e584c'); P(14, 0, 2, 16, '#3e3a32'); }
      if (at(-1, 0) === 'D') { P(0, 0, 5, 16, '#5e584c'); P(0, 0, 2, 16, '#3e3a32'); }
      if (at(0, 1) === 'D' || at(0, 1) === 'G') P(0, 13, 16, 3, '#5e584c');
      if (h(50) < 0.3) { P(4 + ((h(51) * 6) | 0), 6, 2, 1, '#5a7a3a'); P(5 + ((h(51) * 6) | 0), 5, 1, 1, '#6a8a44'); } // a tuft of moss
      break;
    }
    case 'w': // white water racing through the gorge
      P(0, 0, 16, 16, '#2e6494');
      for (let i = 0; i < 5; i++) { const x = (h(i) * 12) | 0, y = (h(i + 5) * 15) | 0; P(x, y, 4, 1, '#e8f2f8'); P(x + 1, y + 1, 3, 1, '#9cc4e0'); }
      P((h(11) * 13) | 0, (h(12) * 13) | 0, 2, 2, '#f4f8fa');
      break;
    case 'c': // cave rock wall: dark, with faint ledges
      P(0, 0, 16, 16, '#2a2630'); P((h(1) * 10) | 0, (h(2) * 14) | 0, 6, 1, '#3a3642'); P((h(3) * 10) | 0, (h(4) * 14) | 0, 4, 1, '#1a1720');
      break;
    case 'C': // cave floor: smooth grey stone
      P(0, 0, 16, 16, '#4a4650'); P((h(1) * 12) | 0, (h(2) * 14) | 0, 3, 1, '#58545e'); P((h(3) * 12) | 0, (h(4) * 14) | 0, 2, 1, '#3c3842');
      break;
    case '*': // the Moonstone: a pale crystal that shines silver-white
      P(0, 0, 16, 16, '#4a4650'); P(4, 2, 8, 13, '#9ab0d0'); P(3, 5, 10, 9, '#9ab0d0'); P(5, 3, 6, 10, '#d8e4f4'); P(6, 4, 2, 6, '#ffffff'); P(3, 14, 10, 1, '#2a2630');
      break;
    case 'J': // barn wall: faded red planks with dark seams and a white trim board
      P(0, 0, 16, 16, '#9a3a2c'); for (let x = 0; x < 16; x += 4) P(x, 0, 1, 16, '#6e2820');
      P(2, (h(1) * 14) | 0, 1, 2, '#b85040'); P(10, (h(2) * 14) | 0, 1, 2, '#b85040');
      if (drawMap && MAPS[drawMap].get(tx, ty + 1) !== 'J' && MAPS[drawMap].get(tx, ty + 1) !== 'I') P(0, 13, 16, 3, '#d8d2c4');
      break;
    case 'I': // the barn's open doorway: dark inside, a bit of straw on the floor
      P(0, 0, 16, 16, '#1e1612'); P(0, 0, 2, 16, '#d8d2c4'); P(14, 0, 2, 16, '#d8d2c4'); P(3, 12, 4, 1, '#c8a850'); P(8, 14, 5, 1, '#c8a850'); P(5, 10, 3, 1, '#a88838');
      break;
    case 'A': // barn roof: grey slates in rows, darker eave on the lower row
      P(0, 0, 16, 16, '#5a5650'); for (let y = 3; y < 16; y += 4) P(0, y, 16, 1, '#403c38');
      for (let y = 0; y < 16; y += 4) P(((y / 4) % 2) * 4 + 2, y, 1, 3, '#403c38');
      if (drawMap && MAPS[drawMap].get(tx, ty - 1) !== 'A') P(0, 0, 16, 2, '#78746c');
      if (drawMap && MAPS[drawMap].get(tx, ty + 1) !== 'A') P(0, 14, 16, 2, '#2e2a26');
      break;
    case 'Z': { // stepping stones: two small, uneven, rounded stones; at the banks in leaf-bare they sit in shore ice
      const wet = (t: string) => t === 'W' || t === 'Z';
      const edge = drawSeason === 'leaf-bare' && drawMap && wet(MAPS[drawMap].get(tx - 1, ty)) !== wet(MAPS[drawMap].get(tx + 1, ty));
      if (edge) {
        const open = wet(MAPS[drawMap!].get(tx + 1, ty)) ? 15 : 0; // the side facing open water
        P(0, 0, 16, 16, '#c4d8e2'); P(2, 2, 3, 1, '#a6c0ce'); P(10, 13, 3, 1, '#a6c0ce'); P(open, 0, 1, 16, '#7a9cb2');
      } else { P(0, 0, 16, 16, '#3572a6'); P(1, 2, 4, 1, '#6aa8d8'); P(10, 13, 4, 1, '#6aa8d8'); }
      const stone = (cx0: number, cy0: number, r: number) => {
        // A flat river stone: wider than tall, with no lone pixels at the top or bottom.
        const rx = r + 1.2, ry = r * 0.7 + 0.5, ny = Math.floor(ry);
        for (let y = -ny; y <= ny; y++) for (let x = -Math.ceil(rx); x <= Math.ceil(rx); x++) {
          const d = (x * x) / (rx * rx) + (y * y) / (ry * ry);
          if (d > 1) continue;
          P(cx0 + x, cy0 + y, 1, 1, d > 0.55 ? '#4a4740' : y < 0 && x < 1 ? '#b4b0a4' : '#8d8a80');
        }
        if (!edge) P(cx0 - r, cy0 + ny + 1, r * 2 + 1, 1, '#6aa8d8'); // ripple
      };
      stone(4 + ((h(1) * 3) | 0), 5 + ((h(2) * 3) | 0), 1 + ((h(3) * 2) | 0));
      stone(10 + ((h(4) * 3) | 0), 9 + ((h(5) * 3) | 0), 2 + ((h(6) * 2) | 0));
      break;
    }
    case 'W':
      if (drawSeason === 'leaf-bare' && drawMap && (MAPS[drawMap].get(tx - 1, ty) === 'W') !== (MAPS[drawMap].get(tx + 1, ty) === 'W')) {
        // Leaf-bare: a shelf of ice along the bank, cracked, with a darker edge where it meets open water.
        const shore = MAPS[drawMap].get(tx - 1, ty) === 'W' ? -1 : 16; // which side the open water is on
        P(0, 0, 16, 16, '#c4d8e2');
        for (let i = 0; i < 3; i++) P((h(i + 5) * 12) | 0, (h(i) * 14) | 0, 3, 1, '#a6c0ce');
        P((h(9) * 10) | 0, (h(8) * 10) | 0, 1, 4, '#8aa8ba'); P(3 + ((h(7) * 8) | 0), 2 + ((h(6) * 10) | 0), 2, 1, '#eef6fa');
        P(shore < 0 ? 0 : 15, 0, 1, 16, '#7a9cb2');
        break;
      }
      P(0, 0, 16, 16, '#3572a6');
      for (let i = 0; i < 3; i++) P((h(i + 5) * 10) | 0, (h(i) * 14) | 0, 5, 1, '#6aa8d8');
      P(0, 0, 16, 1, '#2a5e8a'); break;
    case 'F': { // the Twoleg fence, seen from above: one long run of weathered boards on a rail, with a post every few tiles
      base('#76b547', ['#8fcb5a']);
      // A fence running east–west is drawn the same way, turned on its side.
      const get = (dx: number, dy: number) => (drawMap ? MAPS[drawMap].get(tx + dx, ty + dy) : 'F');
      const horiz = (get(-1, 0) === 'F' || get(1, 0) === 'F') && get(0, -1) !== 'F' && get(0, 1) !== 'F';
      const at = (d: number) => (horiz ? get(d, 0) : get(0, d));
      const P0 = P;
      P = horiz ? (x, y, w, hh, c) => P0(y, x, hh, w, c) : P0;
      const top = at(-1) === 'F' ? 0 : 3, bot = at(1) === 'F' ? 16 : 13; // boards run on unbroken from tile to tile
      P(12, top, 3, bot - top, '#4a7a2c'); // its shadow on the grass
      P(3, top, 9, bot - top, '#a87444'); P(3, top, 1, bot - top, '#c89462'); P(11, top, 1, bot - top, '#6a4422');
      P(7, top, 1, bot - top, '#94623a'); // the rail down the middle
      for (let y = top + 1; y < bot; y += 4) { P(4, y, 3, 1, '#8a5a32'); P(8, y + 2 < bot ? y + 2 : y, 3, 1, '#8a5a32'); } // staggered board ends
      P(6 + ((h(1) * 3) | 0), top + ((h(2) * 10) | 0), 1, 2, '#6a4422'); // a knot
      if ((horiz ? tx : ty) % 4 === 0) { P(3, 5, 9, 6, '#7a4e26'); P(3, 5, 9, 1, '#a06c3a'); P(4, 6, 7, 4, '#8a5a32'); P(7, 7, 1, 1, '#3a2a1a'); } // a post
      if (at(-1) !== 'F') { P(4, 1, 3, 2, '#a87444'); P(8, 2, 2, 1, '#a87444'); P(5, 0, 1, 1, '#c89462'); } // splintered ends at the gap
      if (at(1) !== 'F') { P(5, 13, 2, 2, '#a87444'); P(8, 13, 2, 1, '#8a5a32'); P(7, 15, 1, 1, '#c89462'); }
      P = P0;
      break;
    }
    case 'H': { // Rusty's Twoleg nest: a little cottage with a thatched roof, whitewashed walls, a red door and a chimney
      const get = (dx: number, dy: number) => (drawMap ? MAPS[drawMap].get(tx + dx, ty + dy) : 'H');
      const wall = get(0, 2) !== 'H'; // the bottom two rows are wall, the rest roof
      const left = get(-1, 0) !== 'H', right = get(1, 0) !== 'H';
      if (!wall) {
        P(0, 0, 16, 16, '#c49a4a');
        for (let y = 1; y < 16; y += 3) for (let x = (y % 2) * 2; x < 16; x += 4) P(x, y, 2, 1, '#a87c34'); // straw texture
        if (get(0, 1) !== 'H' || get(0, 2) !== 'H') { P(0, 12, 16, 4, '#9a7030'); P(0, 15, 16, 1, '#6e4e20'); } // the thatch's thick eave
        if (get(0, -1) !== 'H') { P(0, 0, 16, 2, '#dcb460'); }
        if (left) P(0, 0, 2, 16, '#9a7030');
        if (right) P(14, 0, 2, 16, '#9a7030');
        if (get(0, -1) !== 'H' && get(-2, 0) === 'H' && get(1, 0) === 'H' && get(2, 0) !== 'H') { P(5, 0, 6, 10, '#8a4a34'); P(5, 0, 6, 2, '#5a3024'); for (let y = 3; y < 10; y += 3) P(5, y, 6, 1, '#6e3a28'); } // chimney
      } else {
        P(0, 0, 16, 16, '#efe6d0'); P(0, 0, 16, 2, '#b8a888'); // whitewash, in the eave's shadow at the top
        if (left) P(0, 0, 2, 16, '#6a4a2a');
        if (right) P(14, 0, 2, 16, '#6a4a2a');
        const door = get(-3, 0) === 'H' && get(3, 0) === 'H' && get(-4, 0) !== 'H' && get(0, 1) !== 'H'; // middle of the bottom row
        if (door) { P(4, 4, 8, 12, '#a83a2a'); P(4, 4, 8, 1, '#7a2a1e'); P(5, 6, 6, 1, '#8a2e22'); P(10, 10, 1, 1, '#e0c040'); P(3, 15, 10, 1, '#8a8a80'); }
        else if (tx % 2 === 0 && !left && !right) { // little cross-paned windows with flower boxes on the lower row
          P(4, 4, 8, 7, '#3a5a7a'); P(4, 4, 8, 1, '#5a3a20'); P(7, 4, 1, 7, '#f4f4f4'); P(4, 7, 8, 1, '#f4f4f4'); P(5, 5, 2, 2, '#6a8ab0');
          if (get(0, 1) !== 'H') { P(3, 11, 10, 3, '#7a4e26'); P(4, 10, 2, 1, '#ef6f90'); P(7, 10, 2, 1, '#f4e04a'); P(10, 10, 2, 1, '#ef6f90'); }
        }
      }
      break;
    }
    case 'K': P(0, 0, 16, 16, '#28401c'); P((h(11) * 14) | 0, (h(12) * 14) | 0, 2, 2, '#1a3814'); break; // under the bracken wall (props.ts)
    case 'N': { const u = groundUnder(tx, ty); if (u === 'G') grass(); else drawTile(g, u, tx, ty); break; } // a den or other feature (props.ts) stands here
    case 'e': if (drawMap === 'moor') drawTile(g, 'S', tx, ty); else drawTile(g, 'D', tx, ty); break; // entrance tunnel floor; the arch is in props.ts
    default: P(0, 0, 16, 16, '#000');
  }
}

const rendered = new Map<string, HTMLCanvasElement>();
/** Tall pine foliage, two tiles high: four stacked tiers rising from just above the trunk's base to the tile above. */
function tallPine(g: CanvasRenderingContext2D, tx: number, ty: number) {
  const X = tx * T, Y = ty * T, h = (i: number) => hash(tx, ty, i);
  const P = (x: number, y: number, w: number, hh: number, col: string) => { g.fillStyle = col; g.fillRect(X + x, Y + y, w, hh); };
  const lean = h(3) < 0.5 ? 0 : 1; // a little variety between trees
  for (let k = 0; k < 4; k++) {
    const top = -15 + k * 6, rows = 8, wide = 3 + k * 2;
    for (let r = 0; r < rows; r++) {
      const half = Math.round(1 + (r / (rows - 1)) * wide), y = top + r, x0 = 8 - half + lean, w = half * 2;
      P(x0 - 1, y, w + 2, 1, '#0e2618');
      P(x0, y, w, 1, k % 2 ? '#1d5034' : '#24603e');
      P(x0, y, Math.max(1, (w / 3) | 0), 1, k % 2 ? '#2c6a44' : '#347a4c');
    }
    P(8 - wide + lean, top + rows, wide * 2, 1, '#0e2618');
  }
}

/** A great oak (Fourtrees): a wide olive canopy with acorns, over a thick, rooted trunk. */
function greatOak(g: CanvasRenderingContext2D, tx: number, ty: number, part: 'trunk' | 'canopy' | 'bare') {
  const X = tx * T, Y = ty * T, h = (i: number) => hash(tx, ty, i);
  const P = (x: number, y: number, w: number, hh: number, col: string) => { g.fillStyle = col; g.fillRect(X + x, Y + y, w, hh); };
  // Trunk and roots
  if (part === 'trunk') {
  P(4, 2, 8, 14, '#2a180c'); P(5, 2, 6, 14, '#5a3a1e'); P(6, 3, 2, 12, '#74502a');
  P(1, 13, 4, 3, '#2a180c'); P(2, 14, 3, 2, '#5a3a1e'); P(11, 13, 4, 3, '#2a180c'); P(11, 14, 3, 2, '#5a3a1e');
    return;
  }
  if (part === 'bare') { // leaf-bare: a great spread of bare, snow-dusted limbs
    for (const a of [-2.25, -1.57, -0.9]) branches(P, 7, 4, 12, 4, 3, (i) => h(i + Math.round(a * 10)), a, true);
    return;
  }
  // Canopy: three overlapping lobes, so it reads as a broad oak rather than a round forest tree.
  const lobes: [number, number, number][] = [[8, -6, 13], [-1, -1, 9], [17, -1, 9]];
  const cols = ['#1f2a0e', '#3e5a1c', '#5f8228', '#8fb23e'];
  for (let y = -20; y < 10; y++) for (let x = -11; x < 28; x++) {
    let best = -1, k = 0;
    for (const [cx, cy, r] of lobes) {
      const dx = x + 0.5 - cx, dy = y + 0.5 - cy, d = Math.hypot(dx, dy);
      if (d >= r) continue;
      const kk = d > r - 1.2 ? 0 : dx + dy < -r * 0.45 ? 3 : dx + dy < r * 0.3 ? 2 : 1;
      if (best < 0 || kk > k) { best = 1; k = kk; }
    }
    if (best < 0) continue;
    if (k > 1 && h(x * 40 + y + 500) < 0.18) k--;
    P(x, y, 1, 1, cols[k]!);
  }
  for (let i = 0; i < 9; i++) P(((h(i + 70) * 30) | 0) - 6, ((h(i + 90) * 18) | 0) - 14, 2, 2, '#9a6a2a');
}

const overhead = new Map<string, HTMLCanvasElement | null>();
/** What's drawn over the cats (great oak canopies, pine foliage) in a season, or null if the map has none. */
export function overheadCanvas(id: MapId, season: Season = 'greenleaf'): HTMLCanvasElement | null {
  const key = id + ':' + season;
  if (!overhead.has(key)) {
    const m = MAPS[id];
    let c: HTMLCanvasElement | null = null;
    // Row by row, so nearer (lower) trees overlap the ones behind them.
    const each = (tile: string, f: (g: CanvasRenderingContext2D, x: number, y: number) => void) => {
      for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
        if (m.get(x, y) !== tile) continue;
        if (!c) { c = document.createElement('canvas'); c.width = m.w * T; c.height = m.h * T; }
        f(c.getContext('2d')!, x, y);
      }
    };
    // Oaks first, recoloured for the season (bare in leaf-bare); then pines, which stay green all year.
    each('O', (g, x, y) => greatOak(g, x, y, season === 'leaf-bare' ? 'bare' : 'canopy'));
    if (c) seasonal(c, season);
    each('P', tallPine);
    overhead.set(key, c);
  }
  return overhead.get(key)!;
}

/** The map's ground layer in a season (drawn once per map and season). */
export function mapCanvas(id: MapId, season: Season = 'greenleaf'): HTMLCanvasElement {
  const key = id + ':' + season;
  let c = rendered.get(key);
  if (!c) {
    const m = MAPS[id];
    c = document.createElement('canvas');
    c.width = m.w * T; c.height = m.h * T;
    const g = c.getContext('2d')!;
    moorGround = id === 'moor'; drawSeason = season; drawMap = id;
    for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) drawTile(g, m.get(x, y), x, y);
    moorGround = false; drawSeason = 'greenleaf'; drawMap = null;
    for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) if (m.get(x, y) === 'O') greatOak(g, x, y, 'trunk');
    seasonal(c, season);
    rendered.set(key, c);
  }
  return c;
}
