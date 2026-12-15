// The forest fire (book 4, chapter 4), drawn over the map: a step's `fire` field says how bad it is on each map.
//  smoke  an orange-brown haze with smoke rolling past and embers in the air
//  blaze  all that, plus flames licking up the trees, bushes and bracken (west of the river: the fire comes from there)
//  ashes  after the fire has passed: everything dark and scorched, thin smoke rising, a few embers still glowing
import { MAPS, type MapId } from './maps';
import { T, VH, VW, hash } from './util';

export type FireLevel = 'smoke' | 'blaze' | 'ashes';
const BURNS = 'TKBkP';

/** One flickering flame: three tongues, red at the root and yellow at the tip. */
function flame(cx: CanvasRenderingContext2D, x: number, y: number, now: number, seed: number, size: number) {
  for (let k = 0; k < 3; k++) {
    const hgt = Math.round(size * (0.6 + 0.4 * Math.sin(now / 85 + seed * 20 + k * 2.1)) + (k === 1 ? 3 : 0));
    const fx = Math.round(x + (k - 1) * 3 + Math.sin(now / 130 + k + seed * 9));
    for (let i = 0; i < hgt; i++) {
      const t = i / hgt, w = t < 0.35 ? 3 : t < 0.75 ? 2 : 1;
      cx.fillStyle = t < 0.3 ? '#c8301a' : t < 0.65 ? '#f07a1a' : '#ffd040';
      cx.fillRect(fx - (w >> 1), y - i, w, 1);
    }
  }
}

/** Drifting puffs and rising embers, the same every frame for the same time, so no state is kept. */
function smoke(cx: CanvasRenderingContext2D, now: number, n: number, col: string) {
  for (let i = 0; i < n; i++) {
    const s = hash(i, 1, 9), speed = 0.6 + hash(i, 2, 9) * 0.8, r = 16 + hash(i, 3, 9) * 30;
    const x = ((s * (VW + 80) + now * 0.018 * speed) % (VW + 80)) - 40;
    const y = VH + 40 - ((hash(i, 4, 9) * (VH + 80) + now * 0.012 * speed) % (VH + 80));
    const g = cx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, col); g.addColorStop(1, 'rgba(64,56,52,0)');
    cx.fillStyle = g; cx.fillRect(x - r, y - r, r * 2, r * 2);
  }
}
function embers(cx: CanvasRenderingContext2D, now: number, n: number) {
  for (let i = 0; i < n; i++) {
    const speed = 0.5 + hash(i, 6, 9);
    const x = ((hash(i, 5, 9) * VW + Math.sin(now / 400 + i) * 12 + now * 0.01) % VW + VW) % VW;
    const y = VH - ((hash(i, 7, 9) * VH + now * 0.03 * speed) % VH);
    cx.fillStyle = i % 3 ? '#ff9a30' : '#ffd060';
    cx.fillRect(Math.round(x), Math.round(y), 1, 1);
  }
}

export function drawFire(cx: CanvasRenderingContext2D, level: FireLevel, map: MapId, camX: number, camY: number, now: number) {
  if (level === 'ashes') {
    cx.fillStyle = 'rgba(28,18,12,0.5)'; cx.fillRect(0, 0, VW, VH);
    smoke(cx, now * 0.6, 10, 'rgba(60,56,54,0.26)');
    embers(cx, now, 12);
    return;
  }
  if (level === 'blaze') {
    const m = MAPS[map];
    cx.save(); cx.globalCompositeOperation = 'lighter';
    const burning: [number, number, number][] = [];
    for (let ty = Math.floor(camY / T) - 1; ty <= Math.floor((camY + VH) / T) + 1; ty++)
      for (let tx = Math.floor(camX / T) - 1; tx <= Math.floor((camX + VW) / T) + 1; tx++) {
        if (!BURNS.includes(m.get(tx, ty)) || (map === 'forest' && tx > 49) || hash(tx, ty, 77) > 0.45) continue;
        const x = tx * T + 8 - camX, y = ty * T + (m.get(tx, ty) === 'T' ? 2 : 12) - camY;
        burning.push([x, y, hash(tx, ty, 78)]);
        const g = cx.createRadialGradient(x, y, 1, x, y, 18);
        g.addColorStop(0, 'rgba(255,120,30,0.35)'); g.addColorStop(1, 'rgba(255,80,20,0)');
        cx.fillStyle = g; cx.fillRect(x - 18, y - 18, 36, 36);
      }
    cx.restore();
    for (const [x, y, s] of burning) flame(cx, x, y, now, s, 9 + s * 7);
  }
  cx.fillStyle = level === 'blaze' ? 'rgba(190,80,20,0.2)' : 'rgba(130,90,50,0.22)';
  cx.fillRect(0, 0, VW, VH);
  smoke(cx, now, level === 'blaze' ? 26 : 18, 'rgba(64,56,52,0.32)');
  embers(cx, now, level === 'blaze' ? 40 : 16);
}
