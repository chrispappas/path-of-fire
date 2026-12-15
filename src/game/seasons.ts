// Seasons: the story sets one (Step.season in the step tables, carried forward like chapters), and the map art is
// recoloured to match. Greenleaf is the art as drawn; the others shift every leafy green and the water.
export type Season = 'newleaf' | 'greenleaf' | 'leaf-fall' | 'leaf-bare';
export const SEASON_NAME: Record<Season, string> = { newleaf: 'Newleaf', greenleaf: 'Greenleaf', 'leaf-fall': 'Leaf-fall', 'leaf-bare': 'Leaf-bare' };

function toHsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  if (!d) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1));
  const h = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}
function fromHsl(h: number, s: number, l: number): [number, number, number] {
  const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = l - c / 2;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255)];
}
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const lerpHue = (a: number, b: number, k: number) => a + (b - a) * k;

/** Is this colour leaves or grass (yellow-green to green)? */
function isLeafy(r: number, g: number, b: number) { const [h, s] = toHsl(r, g, b); return h >= 55 && h <= 170 && s > 0.12; }

/** One colour in a season. Only leaves/grass (yellow-green to green) and water (blue) change. */
export function tint(r: number, g: number, b: number, season: Season, variant = 0): [number, number, number] {
  if (season === 'greenleaf') return [r, g, b];
  const [h, s, l] = toHsl(r, g, b);
  const leafy = h >= 55 && h <= 170 && s > 0.12;
  const water = h >= 185 && h <= 240 && s > 0.2;
  if (leafy) {
    if (season === 'newleaf') return fromHsl(h - 10, clamp01(s * 1.12), clamp01(l * 1.08));
    // Leaf-fall: russet through gold, drifting gradually across the map (variant 0–7).
    if (season === 'leaf-fall') return fromHsl(lerpHue(h, 24 + variant * 3.5, 0.95), clamp01(s * 1.1 + 0.04), clamp01(l * 1.04));
    return fromHsl(lerpHue(h, 95, 0.3), s * 0.32, clamp01(l * 0.85 + 0.1)); // leaf-bare: dull and frosty
  }
  if (water && season === 'leaf-bare') return fromHsl(h, s * 0.55, clamp01(l + 0.12));
  return [r, g, b];
}

/** Smooth 0–1 noise (bilinear between random values on a coarse grid), for gradual colour drift. */
function smooth(x: number, y: number) {
  const r = (a: number, b: number) => { const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return n - Math.floor(n); };
  const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0;
  const top = r(x0, y0) * (1 - fx) + r(x0 + 1, y0) * fx, bot = r(x0, y0 + 1) * (1 - fx) + r(x0 + 1, y0 + 1) * fx;
  return top * (1 - fy) + bot * fy;
}

/** Recolour a finished map canvas for a season. In leaf-bare, a sprinkle of snow settles on the leafy parts. */
/** ox, oy: where the canvas sits on the map, so small sprites drift in colour with the map around them. */
export function seasonal(c: HTMLCanvasElement, season: Season, ox = 0, oy = 0) {
  if (season === 'greenleaf') return;
  const g = c.getContext('2d')!, img = g.getImageData(0, 0, c.width, c.height), d = img.data;
  const memo = new Map<number, [number, number, number]>();
  for (let i = 0; i < d.length; i += 4) {
    if (!d[i + 3]) continue;
    const p0 = i / 4, variant = Math.min(7, Math.floor(smooth((ox + (p0 % c.width)) / 96, (oy + p0 / c.width) / 96) * 8));
    const key = (((d[i]! << 16) | (d[i + 1]! << 8) | d[i + 2]!) * 8) + variant;
    let t = memo.get(key);
    if (!t) memo.set(key, (t = tint(d[i]!, d[i + 1]!, d[i + 2]!, season, variant)));
    // Snow settles on land (leaves and grass), not on the water.
    const onLand = season === 'leaf-bare' && isLeafy(d[i]!, d[i + 1]!, d[i + 2]!);
    [d[i], d[i + 1], d[i + 2]] = t;
    if (onLand) {
      const p = i / 4, x = ox + (p % c.width), y = oy + ((p / c.width) | 0);
      const n = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
      if (n - Math.floor(n) < 0.035) { d[i] = 240; d[i + 1] = 244; d[i + 2] = 250; }
    }
  }
  g.putImageData(img, 0, 0);
}
