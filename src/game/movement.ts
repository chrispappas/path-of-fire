// Collision, pathfinding for tap-to-move, and what the player can interact with.
import { MAPS, SOLID, type MapId } from './maps';
import { S } from './state';
import { T, tp } from './util';
import { DENS, PREY, npcList, world, type Den, type Prey } from './world';
import { catName, knows } from './progress';

const solidAt = (px: number, py: number) => {
  const c = MAPS[S.map].get(Math.floor(px / T), Math.floor(py / T));
  // A pine blocks only at its trunk; cats can brush past the needles on either side.
  if (c === 'P') { const lx = px - Math.floor(px / T) * T, ly = py - Math.floor(py / T) * T; return lx >= 5 && lx < 11 && ly >= 6; }
  return SOLID.has(c);
};
/** Would the player's feet (a 10×5 box) overlap a solid tile at (x, y)? */
export const blocked = (x: number, y: number) =>
  solidAt(x - 5, y - 3) || solidAt(x + 5, y - 3) || solidAt(x - 5, y + 2) || solidAt(x + 5, y + 2);

/** Breadth-first path between tiles, as pixel waypoints. A solid goal walks to its nearest open neighbour. */
export function findPath(map: MapId, sx: number, sy: number, gx: number, gy: number): [number, number][] | null {
  const m = MAPS[map], W = m.w;
  if (SOLID.has(m.get(gx, gy))) {
    let best: [number, number] | null = null, bd = 1e9;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const x = gx + dx, y = gy + dy;
      if (SOLID.has(m.get(x, y))) continue;
      const d = Math.abs(x - sx) + Math.abs(y - sy);
      if (d < bd) { bd = d; best = [x, y]; }
    }
    return best && findPath(map, sx, sy, best[0], best[1]);
  }
  const start = sy * W + sx, goal = gy * W + gx;
  const prev = new Int32Array(W * m.h).fill(-1);
  prev[start] = start;
  const q = [start];
  for (let i = 0; i < q.length; i++) {
    const c = q[i]!;
    if (c === goal) break;
    const x = c % W, y = (c / W) | 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= W || ny >= m.h) continue;
      const n = ny * W + nx;
      if (prev[n] !== -1 || SOLID.has(m.get(nx, ny))) continue;
      prev[n] = c; q.push(n);
    }
  }
  if (prev[goal] === -1) return null;
  const out: [number, number][] = [];
  for (let c = goal; c !== start; c = prev[c]!) out.push([(c % W) * T + 8, ((c / W) | 0) * T + 9]);
  return out.reverse();
}

export type Interactable =
  | { kind: 'npc'; id: string; x: number; y: number; label: string }
  | { kind: 'prey'; p: Prey; x: number; y: number; label: string }
  | { kind: 'den'; d: Den; x: number; y: number; label: string };

export function interactables(): Interactable[] {
  const L: Interactable[] = npcList().map((n) => ({ kind: 'npc' as const, ...n, label: 'Talk to ' + (knows(n.id) ? catName(n.id) : 'this cat') }));
  for (const p of world.prey) L.push({ kind: 'prey', p, x: p.x, y: p.y, label: 'Stalk the ' + PREY[p.kind].n });
  if (S.map === 'camp') for (const d of DENS) { const [x, y] = tp(d.x, d.y); L.push({ kind: 'den', d, x, y: y + 6, label: 'Look: ' + d.n }); }
  return L;
}
export function nearest(range = 24): Interactable | null {
  let b: Interactable | null = null, bd = range;
  for (const o of interactables()) { const d = Math.hypot(o.x - S.x, o.y - S.y); if (d < bd) { bd = d; b = o; } }
  return b;
}
