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
/** Sphinx: lying chest-down, head up and alert, forepaws stretched out in front. */
/** Grooming, standing or sitting: lift a forepaw, lick it (head bent to it, tongue out), and (sitting) wipe it over the face. */
const SPHINX = [
  '................',
  '................',
  '................',
  '.......o..o.....',
  '......oboobo....',
  '......obbbbo....',
  '......oebbeo....',
  '..ooooolnnlo....',
  '.obbdbbobllbo...',
  'obbbdbbbbbbboooo',
  'obbbbbbbbllllllo',
  '.ooooooooooooooo',
];
const STAND_LIFT = [
  '...........o..o.',
  '..........oboobo',
  '..........obbbbo',
  '..........oebbeo',
  'o.........olnnlo',
  'ob........obllbo',
  '.bo.oooooooobbo.',
  '..obbdbbdbbdbbo.',
  '..obbbbbbbbbbllo',
  '..obllbbbbbbo.o.',
  '..ob.ob...ob....',
  '..oo.oo...oo....',
];
const STAND_LICK = [
  '................',
  '................',
  '...........o..o.',
  '..........oboobo',
  'o.........obbbbo',
  'ob........odbbdo',
  '.bo.oooooooolnno',
  '..obbdbbdbbdbnlo',
  '..obbbbbbbbbbllo',
  '..obllbbbbbbo.o.',
  '..ob.ob...ob....',
  '..oo.oo...oo....',
];
const SIT_LIFT = [
  '........o..o....',
  '.......oboobo...',
  '.......obbbbo...',
  '.......oebbeo...',
  '.......olnnlo...',
  '......oobllbooo.',
  '.....obbbllbbllo',
  '.....obdblbbboo.',
  '....obbdblbbbo..',
  '....obbbblbbbo..',
  '.oooobbbbolblo..',
  'obbbbooooooooo..',
];
const SIT_LICK = [
  '................',
  '........o..o....',
  '.......oboobo...',
  '.......obbbbo...',
  '.......odbbdo...',
  '.......olnnlo...',
  '......oobnllooo.',
  '.....obbbllllbo.',
  '.....obdblbbbo..',
  '....obbdblbbbo..',
  '.oooobbbbolblo..',
  'obbbbooooooooo..',
];
const SIT_WASH = [
  '........o..o....',
  '.......oboobo...',
  '.......obllbo...',
  '.......ollllo...',
  '.......olnnlo...',
  '......oobl.boo..',
  '.....obbblbbbo..',
  '.....obdblbbbo..',
  '....obbdblbbbo..',
  '....obbbblbbbo..',
  '.oooobbbbolblo..',
  'obbbbooooooooo..',
];
/** Sitting with the tail curled up over the back (it flicks up, then drops again). */
const SIT_TAILUP = [
  '........o..o....',
  '.......oboobo...',
  '.......obbbbo...',
  '.......oebbeo...',
  '..o....olnnlo...',
  '.obo..oobllboo..',
  '.ob..obbbllbbo..',
  '..ob.obdbllbbo..',
  '...oobbdbllbbo..',
  '....obbbbllbbo..',
  '....obbbbolblo..',
  '....oooooooooo..',
];
/** Extra poses, each a full 16×12 grid, or several frames played in turn (grooming). */
const POSES: Record<string, string[]> = { sit: SIT, loaf: LOAF, stretch: STRETCH, side: SIDE, arch: ARCH, sphinx: SPHINX };
const FRAMES: Record<string, string[][]> = { standlick: [STAND_LIFT, STAND_LICK], sitlick: [SIT_LIFT, SIT_LICK, SIT_WASH], sittail: [SIT, SIT_TAILUP] };
for (const [k, f] of Object.entries(FRAMES)) POSES[k] = f[0]!;
/** Each animated pose's frames are cut down or grown like the plain pose they come from. */
const LIKE: Record<string, string> = { sphinx: 'loaf', standlick: 'stand', sitlick: 'sit', sittail: 'sit' };
/** Where the head sits in each pose, relative to standing (for scars and one-eye marks). */
const HEAD: Record<string, [number, number]> = { sit: [-3, 0], loaf: [-1, 5], stretch: [-1, 4], side: [-1, 7], arch: [-1, 2], sphinx: [-4, 3], sitlick: [-3, 0], sittail: [-3, 0], standlick: [0, 0] };

export type Pose = 'stand' | 'walk' | 'sit' | 'loaf' | 'stretch' | 'side' | 'arch' | 'sphinx' | 'standlick' | 'sitlick' | 'sittail';
/** A grooming cat's frames over time: lift the paw, lick it a few times, (sitting) wash the face, lick again, rest. */
const GROOM: Record<string, number[]> = { standlick: [0, 0, 1, 0, 1, 0, 1, 1, 0, 0], sitlick: [0, 1, 0, 1, 0, 1, 2, 2, 2, 1, 0, 1, 2, 2, 0, 0], sittail: [0, 1, 1, 1, 1, 1, 0, 0] };
export const GROOM_STEP_MS = 260;
/** Which frame of a grooming pose to show, ms after it began. */
export const groomFrame = (pose: string, ms: number) => { const g = GROOM[pose]; return g ? g[Math.floor(ms / GROOM_STEP_MS) % g.length]! : 0; };
/** How big a cat is drawn: kits and apprentices get smaller grids; big warriors are drawn scaled up. */
export type Size = 'kit' | 'app' | 'adult' | 'big';
/** Rows and columns cut out of each pose's grid to make an apprentice or a kit: body rows and mid-body columns,
 *  so the head keeps its size (young cats look all head) and the feet stay on the ground. */
const CUT: Record<'kit' | 'app', Record<string, [number[], number[]]>> = {
  app: { stand: [[8], [8, 9]], sit: [[8], []], loaf: [[], [4, 5]], stretch: [[], [6, 7]], side: [[], [4, 5]], arch: [[8], []] },
  kit: { stand: [[7, 8], [6, 7, 8, 9]], sit: [[6, 8], [5]], loaf: [[], [3, 4, 5]], stretch: [[8], [5, 6, 7]], side: [[], [3, 4, 5, 6]], arch: [[7, 8], [7]] },
};
function shrink(grid: string[], [rows, cols]: [number[], number[]]): string[] {
  const kept = grid.filter((_, y) => !rows.includes(y)).map((r) => [...r].filter((_, x) => !cols.includes(x)).join(''));
  const pad = '.'.repeat(cols.length);
  return [...rows.map(() => '.'.repeat(16)), ...kept.map((r) => pad + r)];
}
/** Rows and columns doubled in each pose's grid to draw a big warrior: a deeper, longer body and thicker legs, on a
 *  head the same size, so he reads as heavier rather than just zoomed in. The sprite is bigger than 16×12. */
const GROW: Record<string, [number[], number[]]> = {
  stand: [[7, 8], [7, 8, 9]], sit: [[7, 9], [5, 6]], loaf: [[8, 9], [4, 5, 6]], stretch: [[], [5, 6, 7]], side: [[], [3, 4, 5, 6]], arch: [[8, 9], [3, 6]],
};
function grow(grid: string[], [rows, cols]: [number[], number[]]): string[] {
  const widen = (r: string) => [...r].flatMap((ch, x) => (cols.includes(x) ? [ch, ch] : [ch])).join('');
  return grid.flatMap((r, y) => (rows.includes(y) ? [widen(r), widen(r)] : [widen(r)]));
}
/** Halftail's stump: per pose, pixels of the tail to clear ('.') or cap with outline ('o'), as [x, y, letter]. */
const STUMP: Record<string, [number, number, string][]> = {
  stand: [[0, 4, '.'], [0, 5, '.'], [1, 5, '.'], [1, 6, 'o']],
  walk: [[0, 4, '.'], [0, 5, '.'], [1, 5, '.'], [1, 6, 'o']],
  sit: [[0, 11, '.'], [1, 11, '.'], [2, 11, '.'], [1, 10, '.'], [2, 10, '.'], [3, 11, 'o']],
  // Tail flicked up over the back: only the root of it rises.
  sittailup: [[2, 4, '.'], [1, 5, '.'], [2, 5, '.'], [3, 5, '.'], [1, 6, '.'], [2, 6, '.']],
  stretch: [[0, 0, '.'], [0, 1, '.'], [1, 1, '.'], [1, 2, 'o']],
  arch: [[1, 0, '.'], [0, 1, '.'], [1, 1, '.'], [2, 1, '.'], [0, 2, '.'], [1, 2, 'o'], [2, 2, '.']],
};
function dock(grid: string[], pose: string): string[] {
  const g = grid.map((r) => [...r]);
  for (const [x, y, ch] of STUMP[pose] ?? []) if (g[y]) g[y]![x] = ch;
  return g.map((r) => r.join(''));
}
const cache = new Map<string, HTMLCanvasElement>();
/** Mix a #rrggbb colour halfway toward a pale blue-white. */
const pale = (hex: string) => '#' + [1, 3, 5].map((i, k) => Math.round((parseInt(hex.slice(i, i + 2), 16) + [220, 235, 255][k]!) / 2).toString(16).padStart(2, '0')).join('');

/** Sprite facing right (or left when flipped); frame 0/1 are the walk cycle; pose picks sit and the like. */
export function catSpr(pal: string, frame = 0, flip = false, pose: Pose = 'stand', size: Size = 'adult'): HTMLCanvasElement {
  const k = `${pal}${frame}${flip}${pose}${size}`;
  const hit = cache.get(k);
  if (hit) return hit;
  // 'name:ghost' draws that cat pale, as a StarClan spirit: every colour mixed halfway to a cool white.
  const ghost = pal.endsWith(':ghost'), base = ghost ? pal.slice(0, -6) : pal;
  const p0 = PAL[base] ?? PAL.rusty!;
  const p = ghost ? Object.fromEntries(Object.entries(p0).map(([k, v]) => [k, pale(v as string)])) as unknown as typeof p0 : p0;
  const col: Record<string, string> = { o: p.o, b: p.b, d: p.d, l: p.l, e: p.e, n: ghost ? pale('#d77a8a') : '#d77a8a' };
  const whole = FRAMES[pose]?.[frame % FRAMES[pose]!.length] ?? POSES[pose] ?? BODY.concat(LEGS[frame]!), [hx, hy0] = HEAD[pose] ?? [0, 0];
  const like = LIKE[pose] ?? (POSES[pose] ? pose : 'stand');
  const full = base === 'halftail' ? dock(whole, whole === SIT_TAILUP ? 'sittailup' : like) : whole;
  const cut = size === 'kit' || size === 'app' ? CUT[size][like] : undefined;
  const big = size === 'big' ? GROW[like]! : undefined;
  const grid = cut ? shrink(full, cut) : big ? grow(full, big) : full;
  const hy = hy0 + (cut ? cut[0].filter((r) => r > 2 + hy0).length : big ? big[0].filter((r) => r < 2 + hy0).length : 0);
  const hxs = big ? big[1].filter((x) => x < 12 + hx).length : 0; // head marks shift right by the widened columns before them
  const W = grid[0]!.length, H = grid.length;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d')!;
  grid.forEach((r, y) => [...r].forEach((ch, x) => {
    const v = col[ch];
    if (v) { g.fillStyle = v; g.fillRect(flip ? W - 1 - x : x, y, 1, 1); }
  }));
  if (base === 'clawface' || base === 'tigerclaw') { g.fillStyle = '#d8a0a0'; g.fillRect(flip ? W - 13 - hx - hxs : 12 + hx + hxs, 2 + hy, 1, 2); }
  if (base === 'oneeye') { g.fillStyle = p.o; g.fillRect(flip ? W - 12 - hx - hxs : 11 + hx + hxs, 3 + hy, 1, 1); }
  cache.set(k, c);
  return c;
}

/** A big dog from the pack, 22×14, facing right (or left when flipped); frame 0/1 are its run cycle. A mastiff: low, heavy body,
 *  deep chest, big square head with a dark mask and floppy ears, short thick legs. Drawn with rectangles:
 *  outline first (the silhouette nudged one pixel each way), then the colours on top. */
const dogCache = new Map<string, HTMLCanvasElement>();
export function dogSpr(frame = 0, flip = false, lead = false): HTMLCanvasElement {
  const k = `${frame}${flip}${lead}`;
  const hit = dogCache.get(k);
  if (hit) return hit;
  const c = document.createElement('canvas');
  c.width = 22; c.height = 14;
  const g = c.getContext('2d')!;
  // Fawn with a black mask; the pack leader is a dark brindle.
  const [b, d, m] = lead ? ['#5a4632', '#2e2218', '#120c08'] : ['#b88e58', '#86643a', '#2a2018'];
  const legs = frame ? [[2, 10, 2, 2], [6, 10, 2, 3], [11, 10, 2, 2], [15, 10, 2, 3]] : [[3, 10, 2, 3], [6, 10, 2, 3], [12, 10, 2, 3], [15, 10, 2, 3]];
  const shape: [number, number, number, number, string][] = [
    [1, 4, 1, 1, b], [1, 5, 2, 1, b], // short stubby tail
    [2, 5, 13, 5, b], [3, 5, 10, 1, d], // low, heavy body
    [12, 4, 5, 7, b], // deep chest and shoulders
    [14, 2, 6, 6, b], [14, 3, 2, 3, d], // big square head, floppy ear
    [18, 4, 3, 4, m], [20, 4, 1, 1, '#000'], // short dark muzzle, nose
    [17, 3, 1, 1, '#f0c020'], // eye
    [19, 8, 2, 1, m], [19, 7, 1, 1, '#f4f0e8'], // heavy jowl, a fang
    ...legs.map(([x, y, w, h]) => [x!, y!, w!, h!, d] as [number, number, number, number, string]),
  ];
  const put = (x: number, y: number, w: number, h: number, col: string) => { g.fillStyle = col; g.fillRect(flip ? 22 - x - w : x, y, w, h); };
  for (const [x, y, w, h] of shape) for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) put(x + dx!, y + dy!, w, h, '#120c08');
  for (const [x, y, w, h, col] of shape) put(x, y, w, h, col);
  dogCache.set(k, c);
  return c;
}

/** Draw a cat sprite of any size with its feet at (x, bottom), centred, `scale` pixels per sprite pixel. */
export function drawSpr(g: CanvasRenderingContext2D, c: HTMLCanvasElement, x: number, bottom: number, scale = 1) {
  g.drawImage(c, Math.round(x - (c.width * scale) / 2), Math.round(bottom - c.height * scale), c.width * scale, c.height * scale);
}
