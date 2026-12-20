// Collision, pathfinding for tap-to-move, and what the player can interact with.
import { MAPS, SLOW, SOLID, type MapId } from './maps';
import { S } from './state';
import { T, tp } from './util';
import { DENS, PREY, caches, npcList, world, type Cache, type Den, type Herb, type Prey } from './world';
import { catName, knows } from './progress';

const solidOn = (map: MapId, px: number, py: number) => {
  const tx = Math.floor(px / T), ty = Math.floor(py / T), c = MAPS[map].get(tx, ty);
  // A pine blocks only at its trunk; cats can brush past the needles on either side.
  if (c === 'P') { const lx = px - tx * T, ly = py - ty * T; return lx >= 5 && lx < 11 && ly >= 6; }
  return SOLID.has(c);
};
/** Would a cat's feet (a 10×5 box) at (x, y) on this map overlap something solid? */
const blockedOn = (map: MapId, x: number, y: number) =>
  solidOn(map, x - 5, y - 3) || solidOn(map, x + 5, y - 3) || solidOn(map, x - 5, y + 2) || solidOn(map, x + 5, y + 2);
/** Walking speed on this spot: half speed pushing through bushes and bracken. */
export const paceAt = (x: number, y: number) => (SLOW.has(MAPS[S.map].get(Math.floor(x / T), Math.floor(y / T))) ? 0.5 : 1);
/** Would the player's feet overlap something solid at (x, y)? */
export const blocked = (x: number, y: number) => blockedOn(S.map, x, y);

/** Pathfinding works on a 4px grid, so routes can squeeze past pine trunks the way the joystick can. */
const G = 4;

/** Path between pixel positions, as waypoints. If the goal is inside something solid, walks to the nearest open spot. */
export function findPathPx(map: MapId, sx: number, sy: number, gx: number, gy: number): [number, number][] | null {
  const m = MAPS[map], W = (m.w * T) / G, H = (m.h * T) / G;
  const free = (i: number, j: number) => i >= 0 && j >= 0 && i < W && j < H && !blockedOn(map, i * G, j * G);
  const si = Math.round(sx / G), sj = Math.round(sy / G);
  // The goal: the open node nearest the target, within about a tile and a half.
  let gi = -1, gj = -1, bd = 1e9;
  const ti = Math.round(gx / G), tj = Math.round(gy / G);
  for (let dj = -6; dj <= 6; dj++) for (let di = -6; di <= 6; di++) {
    const d = di * di + dj * dj;
    if (d < bd && free(ti + di, tj + dj)) { bd = d; gi = ti + di; gj = tj + dj; }
  }
  if (gi < 0) return null;
  const start = sj * W + si, goal = gj * W + gi;
  const prev = new Int32Array(W * H).fill(-1);
  prev[start] = start;
  const q = [start];
  for (let i = 0; i < q.length; i++) {
    const c = q[i]!;
    if (c === goal) break;
    const x = c % W, y = (c / W) | 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const nx = x + dx, ny = y + dy, n = ny * W + nx;
      if (!free(nx, ny) || prev[n] !== -1) continue;
      prev[n] = c; q.push(n);
    }
  }
  if (prev[goal] === -1) return null;
  const pts: [number, number][] = [];
  for (let c = goal; c !== start; c = prev[c]!) pts.push([(c % W) * G, ((c / W) | 0) * G]);
  pts.reverse();
  // Smooth the grid path: from each point, head straight for the furthest point ahead with a clear line,
  // so the cat walks diagonals instead of staircases.
  const clear = (ax: number, ay: number, bx: number, by: number) => {
    const n = Math.ceil(Math.hypot(bx - ax, by - ay) / 2);
    for (let k = 1; k <= n; k++) if (blockedOn(map, ax + ((bx - ax) * k) / n, ay + ((by - ay) * k) / n)) return false;
    return true;
  };
  const out: [number, number][] = [];
  let cx = sx, cy = sy, i = 0;
  while (i < pts.length) {
    let j = i;
    while (j + 1 < pts.length && clear(cx, cy, pts[j + 1]![0], pts[j + 1]![1])) j++;
    out.push(pts[j]!); [cx, cy] = pts[j]!; i = j + 1;
  }
  return out;
}

/** Path between tiles (used by the tests): tile centres in, pixel waypoints out. */
export function findPath(map: MapId, sx: number, sy: number, gx: number, gy: number): [number, number][] | null {
  return findPathPx(map, sx * T + 8, sy * T + 9, gx * T + 8, gy * T + 9);
}

export type Interactable =
  | { kind: 'npc'; id: string; x: number; y: number; label: string }
  | { kind: 'prey'; p: Prey; x: number; y: number; label: string }
  | { kind: 'den'; d: Den; x: number; y: number; label: string }
  | { kind: 'herb'; h: Herb; x: number; y: number; label: string }
  | { kind: 'cache'; c: Cache; x: number; y: number; label: string };

export function interactables(): Interactable[] {
  const L: Interactable[] = npcList().map((n) => ({ kind: 'npc' as const, ...n, label: 'Talk to ' + (knows(n.id) ? catName(n.id) : 'this cat') }));
  for (const p of world.prey) L.push({ kind: 'prey', p, x: p.x, y: p.y, label: 'Stalk the ' + PREY[p.kind].n });
  for (const h of world.herbs) if (h.map === S.map) L.push({ kind: 'herb', h, x: h.x, y: h.y, label: 'Pick the ' + h.name });
  for (const c of caches()) if (c.map === S.map) L.push({ kind: 'cache', c, x: c.x, y: c.y, label: 'Dig up the ' + c.name });
  if (S.map === 'camp') for (const d of DENS) { const [x, y] = tp(d.x, d.y); L.push({ kind: 'den', d, x, y: y + 6, label: 'Look: ' + d.n }); }
  return L;
}
export function nearest(range = 24): Interactable | null {
  let b: Interactable | null = null, bd = range;
  for (const o of interactables()) { const d = Math.hypot(o.x - S.x, o.y - S.y); if (d < bd) { bd = d; b = o; } }
  return b;
}
