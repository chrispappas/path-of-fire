// The 16×12 cat sprite, recoloured per palette and cached.
import { PAL } from './data/palettes';

const BODY = [
  '...........o..o.',
  '..........oboobo',
  '..........obbbbo',
  '..........oebbeo',
  'o.........olnnlo',
  'ob........obllbo',
  '.bo.oooooooobbo.',
  '..obbdbbdbbdbbo.',
  '..obbbbbbbbbllo.',
  '..obllbbbbbbllo.',
];
const LEGS = [
  ['..ob.ob...ob.ob.', '..oo.oo...oo.oo.'],
  ['...obob....obob.', '...oooo....oooo.'],
];
const cache = new Map<string, HTMLCanvasElement>();

/** Sprite facing right (or left when flipped); frame 0/1 are the walk cycle. */
export function catSpr(pal: string, frame = 0, flip = false): HTMLCanvasElement {
  const k = `${pal}${frame}${flip}`;
  const hit = cache.get(k);
  if (hit) return hit;
  const p = PAL[pal] ?? PAL.rusty!;
  const c = document.createElement('canvas');
  c.width = 16; c.height = 12;
  const g = c.getContext('2d')!;
  const col: Record<string, string> = { o: p.o, b: p.b, d: p.d, l: p.l, e: p.e, n: '#d77a8a' };
  BODY.concat(LEGS[frame]!).forEach((r, y) => [...r].forEach((ch, x) => {
    const v = col[ch];
    if (v) { g.fillStyle = v; g.fillRect(flip ? 15 - x : x, y, 1, 1); }
  }));
  if (pal === 'clawface' || pal === 'tigerclaw') { g.fillStyle = '#d8a0a0'; g.fillRect(flip ? 3 : 12, 2, 1, 2); }
  if (pal === 'oneeye') { g.fillStyle = p.o; g.fillRect(flip ? 4 : 11, 3, 1, 1); }
  cache.set(k, c);
  return c;
}
