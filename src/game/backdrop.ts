// The scenery behind hunts and battles: each map's far view and ground, tall grass, night and drifting leaves.
import { rgb } from '../cinema/raster';
import type { MapId } from './maps';
import { seasonal, tint, type Season } from './seasons';
import { here } from './story/steps';
import { hash } from './util';

export const HUNT_W = 240, HUNT_H = 128;
export const LOOP = 480; // the backdrop repeats after this many pixels
export type G = CanvasRenderingContext2D;
export const box = (g: G, x: number, y: number, w: number, h: number, c: string) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
/** A blob of leaves, wrapped round the end of the loop so there's no seam. */
export function blob(g: G, cx: number, cy: number, rx: number, ry: number, c: string) {
  for (let y = -Math.floor(ry); y <= ry; y++) {
    const w = Math.round(rx * Math.sqrt(1 - (y / ry) ** 2));
    for (const o of [-LOOP, 0, LOOP]) box(g, cx - w + o, cy + y, w * 2, 1, c);
  }
}
export function canvas(paint: (g: G) => void, season: Season, w = LOOP, h = HUNT_H): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  paint(c.getContext('2d')!);
  seasonal(c, season);
  return c;
}

export const HORIZON = 62;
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
export function scenery(map: MapId, season: Season) {
  const key = map + season;
  let hit = layers.get(key);
  if (!hit) layers.set(key, (hit = [canvas((g) => paintFar(g, map), season), canvas((g) => paintGround(g, map), season)]));
  return hit;
}

export const LEAVES = ['#b8642a', '#d08a34', '#8a4a22', '#a87838', '#6e3e20'];
let lastTint = '' as Season, blades: string[] = [];
function bladeColors(season: Season) {
  if (season !== lastTint) {
    lastTint = season;
    blades = ['#3a7a2c', '#4c9438', '#62ac48', '#7cc45c'].map((c) => { const v = rgb(c), [r, g, b] = tint(v >> 16, (v >> 8) & 255, v & 255, season, 4); return `rgb(${r},${g},${b})`; });
  }
  return blades;
}
/** Tall grass, bending in the wind and away from the cat as it pushes through. */
export function grass(g: G, x0: number, x1: number, base: number, tall: number, cat: number, now: number, season: Season, row: number, gust = false) {
  const cols = bladeColors(season);
  for (let x = Math.round(x0), i = 0; x < x1; x += 2, i++) {
    const h = tall * (0.65 + hash(x, row, 70) * 0.5) * Math.min(1, 0.45 + Math.min(x - x0, x1 - x) / 7), near = Math.max(0, 1 - Math.abs(x - cat) / 9);
    const bend = Math.sin(now / (gust ? 160 : 520) + x * 0.09 + row) * 1.8 - (gust ? 4 : 0) + (x < cat ? -1 : 1) * near * 5, c = cols[(row + (hash(x, row, 71) * 3 | 0)) % 4]!;
    for (let k = 0; k < h; k += 2) box(g, x + bend * (k / h) ** 2, base - k - 2, k > h * 0.75 ? 1 : 2, 2, c);
  }
}
/** Leaves (or snow, in leaf-bare) drifting past on the wind. */
export function drift(g: G, now: number, season: Season, cam = 0) {
  for (let j = 0; j < (season === 'leaf-bare' ? 26 : season === 'leaf-fall' ? 12 : 4); j++) {
    const sp = 9 + hash(j, 82) * 12, t = now / 1000 + hash(j, 83) * 60, wrap = (v: number, m: number) => ((v % m) + m) % m;
    const x = wrap(-t * sp * 0.8 - cam * 0.8 + hash(j, 84) * 300 + Math.sin(t * 1.5) * 5, HUNT_W + 20) - 10, y = wrap(t * sp + hash(j, 85) * 200, HUNT_H + 10) - 5;
    if (season === 'leaf-bare') box(g, x, y, 1, 1, '#f4f8ff'); else { const flat = Math.sin(t * 4 + j) > 0; box(g, x, y, flat ? 3 : 2, flat ? 1 : 2, season === 'leaf-fall' ? LEAVES[j % 5]! : '#86c060'); }
  }
}
/** Night, if the step calls for it. */
export function dusk(g: G) {
  const nt = here().night, dark = typeof nt === 'function' ? nt() : nt ?? 0;
  if (dark > 0) box(g, 0, 0, HUNT_W, HUNT_H, `rgba(10,18,56,${dark})`);
}
