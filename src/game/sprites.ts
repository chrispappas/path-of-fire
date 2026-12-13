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
/** Sitting upright, tail laid round to the front. Same letters as BODY. */
const SIT = [
  '........o..o....',
  '.......oboobo...',
  '.......obbbbo...',
  '.......oebbeo...',
  '.......olnnlo...',
  '......oobllboo..',
  '.....obbbllbbo..',
  '.....obdbllbbo..',
  '....obbdbllbbo..',
  '....obbbbllbbo..',
  '.oooobbbbolblo..',
  'obbbbooooooooo..',
];
/** Loafing: tucked into a low bundle, paws hidden. */
const LOAF = [
  '................',
  '................',
  '................',
  '................',
  '..........o..o..',
  '.........oboobo.',
  '...oooooobbbbbo.',
  '..obbdbbdoebbeo.',
  '.obbbdbbdolnnlo.',
  '.obbbbbbbbbllbo.',
  'obbbbbbbbbllllo.',
  '.ooooooooooooo..',
];
/** Stretching: front paws reaching forward and low, rump up, tail high. */
const STRETCH = [
  'o...............',
  'ob..............',
  '.bo.............',
  '..oooooo..o..o..',
  '..obbdbbooboobo.',
  '..obbbdbbobbbbo.',
  '..obbbbdboebbeo.',
  '..obbobbbolnnlo.',
  '..obbo.ooobllbo.',
  '..obbo..obbbbbbo',
  '..olbo...ollollo',
  '..oooo....oooooo',
];
/** Lying on its side, eyes closed, dozing. */
const SIDE = [
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
  '..........o..o..',
  '..ooooooooboobo.',
  '.obbdbbdbobbbbo.',
  'obllbbbbbobddbo.',
  'obllllllbolnnlo.',
  '.ooooooooooooo..',
];
/** Ready to fight: back arched high, tail up, legs stiff. */
const ARCH = [
  '.o..............',
  'obo...ooo.......',
  'obo.oobbboo..o..',
  'obooobdbboboobo.',
  '.obbbbbbbobbbbo.',
  '..obbbbbboebbeo.',
  '..obbo.obolnnlo.',
  '..obbo.ob.oooo..',
  '..obbo.obo......',
  '..obbo.obo......',
  '..olbo.olo......',
  '..oooo.ooo......',
];
/** Extra poses, each a full 16×12 grid. */
const POSES: Record<string, string[]> = { sit: SIT, loaf: LOAF, stretch: STRETCH, side: SIDE, arch: ARCH };
/** Where the head sits in each pose, relative to standing (for scars and one-eye marks). */
const HEAD: Record<string, [number, number]> = { sit: [-3, 0], loaf: [-1, 5], stretch: [-1, 4], side: [-1, 7], arch: [-1, 2] };

export type Pose = 'stand' | 'walk' | 'sit' | 'loaf' | 'stretch' | 'side' | 'arch';
const cache = new Map<string, HTMLCanvasElement>();
/** Mix a #rrggbb colour halfway toward a pale blue-white. */
const pale = (hex: string) => '#' + [1, 3, 5].map((i, k) => Math.round((parseInt(hex.slice(i, i + 2), 16) + [220, 235, 255][k]!) / 2).toString(16).padStart(2, '0')).join('');

/** Sprite facing right (or left when flipped); frame 0/1 are the walk cycle; pose picks sit and the like. */
export function catSpr(pal: string, frame = 0, flip = false, pose: Pose = 'stand'): HTMLCanvasElement {
  const k = `${pal}${frame}${flip}${pose}`;
  const hit = cache.get(k);
  if (hit) return hit;
  // 'name:ghost' draws that cat pale, as a StarClan spirit: every colour mixed halfway to a cool white.
  const ghost = pal.endsWith(':ghost'), base = ghost ? pal.slice(0, -6) : pal;
  const p0 = PAL[base] ?? PAL.rusty!;
  const p = ghost ? Object.fromEntries(Object.entries(p0).map(([k, v]) => [k, pale(v as string)])) as unknown as typeof p0 : p0;
  const c = document.createElement('canvas');
  c.width = 16; c.height = 12;
  const g = c.getContext('2d')!;
  const col: Record<string, string> = { o: p.o, b: p.b, d: p.d, l: p.l, e: p.e, n: ghost ? pale('#d77a8a') : '#d77a8a' };
  const grid = POSES[pose] ?? BODY.concat(LEGS[frame]!), [hx, hy] = HEAD[pose] ?? [0, 0];
  grid.forEach((r, y) => [...r].forEach((ch, x) => {
    const v = col[ch];
    if (v) { g.fillStyle = v; g.fillRect(flip ? 15 - x : x, y, 1, 1); }
  }));
  if (base === 'clawface' || base === 'tigerclaw') { g.fillStyle = '#d8a0a0'; g.fillRect(flip ? 3 - hx : 12 + hx, 2 + hy, 1, 2); }
  if (base === 'oneeye') { g.fillStyle = p.o; g.fillRect(flip ? 4 - hx : 11 + hx, 3 + hy, 1, 1); }
  cache.set(k, c);
  return c;
}
