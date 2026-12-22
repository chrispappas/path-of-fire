// A tiny software canvas for the cutscenes. Art is described as smooth shapes, turned into hard-edged pixels once,
// then drawn each frame as runs of colour, which is all a pixelvid scene may use.
import type { Ctx } from 'pixelvid';

export type Rgb = number; // 0xrrggbb
export const rgb = (hex: string): Rgb => parseInt(hex.slice(1), 16);
export const mix = (a: Rgb, b: Rgb, k: number): Rgb =>
  [16, 8, 0].reduce((sum, s) => sum | (Math.round(((a >> s) & 255) * (1 - k) + ((b >> s) & 255) * k) << s), 0);
const hex = (c: Rgb) => '#' + c.toString(16).padStart(6, '0');

/** Is the point inside, and which way does the surface face there (x, y from -1 to 1, for shading)? */
export type Shape = { box: [number, number, number, number]; at: (x: number, y: number) => [number, number] | null };

export function oval(cx: number, cy: number, rx: number, ry: number, turn = 0): Shape {
  const c = Math.cos(turn), s = Math.sin(turn), r = Math.max(rx, ry);
  return {
    box: [cx - r, cy - r, cx + r, cy + r],
    at: (x, y) => {
      const dx = x - cx, dy = y - cy, u = (dx * c + dy * s) / rx, v = (dy * c - dx * s) / ry;
      return u * u + v * v <= 1 ? [u * c - v * s, u * s + v * c] : null;
    },
  };
}
/** A limb or tail: a line through the points, as thick as the radius given at each. */
export function limb(...pts: [x: number, y: number, r: number][]): Shape {
  const big = Math.max(...pts.map((p) => p[2])), xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  return {
    box: [Math.min(...xs) - big, Math.min(...ys) - big, Math.max(...xs) + big, Math.max(...ys) + big],
    at: (x, y) => {
      let best: [number, number] | null = null, bestD = 1;
      for (let i = 1; i < pts.length; i++) {
        const [ax, ay, ar] = pts[i - 1]!, [bx, by, br] = pts[i]!, dx = bx - ax, dy = by - ay;
        const k = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
        const r = ar + (br - ar) * k, u = (x - ax - dx * k) / r, v = (y - ay - dy * k) / r, d = u * u + v * v;
        if (d <= bestD) { bestD = d; best = [u, v]; }
      }
      return best;
    },
  };
}
/** A smooth curve through the points, for tails. */
export function curl(...pts: [number, number, number][]): Shape {
  const out: [number, number, number][] = [], at = (i: number) => pts[Math.max(0, Math.min(pts.length - 1, i))]!;
  for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < 6; k++) {
    const t = k / 6, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    out.push([0, 1, 2].map((j) => 0.5 * (2 * b[j]! + (c[j]! - a[j]!) * t + (2 * a[j]! - 5 * b[j]! + 4 * c[j]! - d[j]!) * t * t + (3 * b[j]! - a[j]! - 3 * c[j]! + d[j]!) * t ** 3)) as [number, number, number]);
  }
  return limb(...out, pts[pts.length - 1]!);
}
/** An outline in SVG path letters (M, L, Q, Z; absolute). Holes work as in even-odd filling. */
export function path(d: string): Shape {
  const loops: [number, number][][] = [];
  let loop: [number, number][] = [];
  for (const [, op, args] of d.matchAll(/([MLQZ])([^MLQZ]*)/g)) {
    const n = args!.trim().split(/[\s,]+/).filter(Boolean).map(Number);
    if (op === 'M') { loop = [[n[0]!, n[1]!]]; loops.push(loop); }
    else if (op === 'L') for (let i = 0; i < n.length; i += 2) loop.push([n[i]!, n[i + 1]!]);
    else if (op === 'Q') for (let i = 0; i < n.length; i += 4) {
      const [x0, y0] = loop[loop.length - 1]!;
      for (let k = 1; k <= 10; k++) {
        const t = k / 10, u = 1 - t;
        loop.push([u * u * x0 + 2 * u * t * n[i]! + t * t * n[i + 2]!, u * u * y0 + 2 * u * t * n[i + 1]! + t * t * n[i + 3]!]);
      }
    }
  }
  const xs = loops.flat().map((p) => p[0]), ys = loops.flat().map((p) => p[1]);
  return {
    box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)],
    at: (x, y) => {
      let inside = false;
      for (const l of loops) for (let i = 0, j = l.length - 1; i < l.length; j = i++) {
        const [xi, yi] = l[i]!, [xj, yj] = l[j]!;
        if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
      }
      return inside ? [0, 0] : null;
    },
  };
}

/** The colour of a pixel: fixed, or worked out from its place and the way the surface faces. Null leaves it alone. */
export type Tint = Rgb | ((x: number, y: number, nx: number, ny: number) => Rgb | null);

export class Sheet {
  readonly px: Int32Array;
  private rows: Uint16Array[] | null = null; // x, length, colour number, x, length, …
  private colors: Rgb[] = [];
  private shades = new Map<string, string[]>();

  /** `ox`, `oy` is where shape coordinate 0, 0 falls, and `scale` how many pixels one unit is. */
  constructor(readonly w: number, readonly h: number, readonly ox = 0, readonly oy = 0, readonly scale = 1) {
    this.px = new Int32Array(w * h).fill(-1);
  }
  get(x: number, y: number) { return x < 0 || y < 0 || x >= this.w || y >= this.h ? -1 : this.px[y * this.w + x]!; }
  set(x: number, y: number, c: Rgb) { if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.px[y * this.w + x] = c; }
  rect(x: number, y: number, w: number, h: number, c: Rgb) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(Math.round(x) + i, Math.round(y) + j, c);
  }

  /** Paints shapes as one piece. `line` draws its edge, inside the piece; `clip` keeps to pixels already painted. */
  fill(shapes: Shape | Shape[], tint: Tint, { line, clip = false }: { line?: Rgb; clip?: boolean } = {}) {
    const list = Array.isArray(shapes) ? shapes : [shapes], { scale: s, ox, oy } = this;
    const at = (x: number, y: number) => {
      const ux = (x + 0.5 - ox) / s, uy = (y + 0.5 - oy) / s;
      let best: [number, number] | null = null;
      for (const sh of list) {
        if (ux < sh.box[0] || uy < sh.box[1] || ux > sh.box[2] || uy > sh.box[3]) continue;
        const n = sh.at(ux, uy);
        if (n && (!best || n[0] ** 2 + n[1] ** 2 < best[0] ** 2 + best[1] ** 2)) best = n;
      }
      return best;
    };
    const lo = (k: 0 | 1, o: number) => Math.max(0, Math.floor(Math.min(...list.map((l) => l.box[k])) * s + o) - 1);
    const hi = (k: 2 | 3, o: number, max: number) => Math.min(max - 1, Math.ceil(Math.max(...list.map((l) => l.box[k])) * s + o) + 1);
    for (let y = lo(1, oy); y <= hi(3, oy, this.h); y++) for (let x = lo(0, ox); x <= hi(2, ox, this.w); x++) {
      const n = at(x, y);
      if (!n || (clip && this.get(x, y) < 0)) continue;
      const edge = line !== undefined && (!at(x - 1, y) || !at(x + 1, y) || !at(x, y - 1) || !at(x, y + 1));
      const c = edge ? line : typeof tint === 'number' ? tint : tint((x + 0.5 - ox) / s, (y + 0.5 - oy) / s, n[0], n[1]);
      if (c !== null) this.set(x, y, c);
    }
  }
  /** Changes every painted pixel. `out(dx, dy)` says whether the neighbour that way is empty. */
  each(f: (c: Rgb, x: number, y: number, out: (dx: number, dy: number) => boolean) => Rgb) {
    const was = this.px.slice(), { w, h } = this;
    const empty = (x: number, y: number) => x < 0 || y < 0 || x >= w || y >= h || was[y * w + x]! < 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!empty(x, y)) this.px[y * w + x] = f(was[y * w + x]!, x, y, (dx, dy) => empty(x + dx, y + dy));
  }
  /** A line all the way round the outside. */
  outline(c: Rgb) {
    const was = this.px.slice(), full = (x: number, y: number) => x >= 0 && y >= 0 && x < this.w && y < this.h && was[y * this.w + x]! >= 0;
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++)
      if (!full(x, y) && (full(x - 1, y) || full(x + 1, y) || full(x, y - 1) || full(x, y + 1))) this.set(x, y, c);
  }
  mirrored() {
    const m = new Sheet(this.w, this.h, this.w - this.ox, this.oy, this.scale);
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) m.set(this.w - 1 - x, y, this.get(x, y));
    return m;
  }

  private freeze() {
    const seen = new Map<Rgb, number>();
    this.rows = Array.from({ length: this.h }, (_, y) => {
      const runs: number[] = [];
      for (let x = 0, to = 0; x < this.w; x = to) {
        const c = this.get(x, y);
        for (to = x + 1; to < this.w && this.get(to, y) === c;) to++;
        if (c < 0) continue;
        if (!seen.has(c)) { seen.set(c, this.colors.length); this.colors.push(c); }
        runs.push(x, to - x, seen.get(c)!);
      }
      return Uint16Array.from(runs);
    });
    return this.rows;
  }
  /** Draws with 0, 0 of the art at x, y. `fade` (0 to 1, in 16 steps) moves every colour toward `into`. */
  draw(ctx: Ctx, x: number, y: number, height: number, fade = 0, into: Rgb = 0) {
    const rows = this.rows ?? this.freeze(), step = Math.round(fade * 16), key = `${step},${into}`;
    let shade = this.shades.get(key);
    if (!shade) this.shades.set(key, (shade = this.colors.map((c) => hex(mix(c, into, step / 16)))));
    const left = Math.round(x) - Math.round(this.ox), top = Math.round(y) - Math.round(this.oy);
    for (let r = Math.max(0, -top); r < Math.min(this.h, height - top); r++) {
      const runs = rows[r]!;
      for (let i = 0; i < runs.length; i += 3) { ctx.fillStyle = shade[runs[i + 2]!]!; ctx.fillRect(left + runs[i]!, top + r, runs[i + 1]!, 1); }
    }
  }
}
