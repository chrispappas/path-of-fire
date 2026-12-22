// The "Path of Fire" title: hand-drawn capitals in the spirit of the book covers (flared stems, blade-like serifs, an
// oversized first letter), lit like fire and cut from a solid block. It arrives as embers that land and cool.
import { clamp, ease, noise, type Ctx } from 'pixelvid';
import { Sheet, mix, path, rgb, type Rgb } from './raster';

/** An upright with a waist and sharp serifs. */
const stem = (x: number, w: number, top = 0, bot = 40, s = 4.5) =>
  `M${x - s} ${top}Q${x - 0.5} ${top + 2} ${x} ${top + 10}L${x} ${bot - 10}Q${x - 0.5} ${bot - 2} ${x - s} ${bot}L${x + w + s} ${bot}Q${x + w + 0.5} ${bot - 2} ${x + w} ${bot - 10}L${x + w} ${top + 10}Q${x + w + 0.5} ${top + 2} ${x + w + s} ${top}Z`;
/** An upright that runs down to a claw point. */
const claw = (x: number, w: number, top: number, bot: number, s = 4.5) =>
  `M${x - s} ${top}Q${x - 0.5} ${top + 2} ${x} ${top + 10}L${x + 0.5} ${bot - 16}Q${x + 0.5} ${bot - 5} ${x - 3} ${bot}Q${x + w - 1} ${bot - 6} ${x + w} ${bot - 18}L${x + w} ${top + 8}L${x + w + 2} ${top}Z`;

/** Each letter: how far it moves the next one along, and its pieces. Capitals are 40 units tall. */
const GLYPHS: Record<string, [number, string[]]> = {
  P: [42, [claw(9, 9, -9, 53), 'M-9 -4Q2 -13 22 -12Q48 -11 48 8Q48 29 17 27L17 23Q37 25 37 8Q37 -7 20 -7Q4 -8 -9 -4Z']],
  A: [40, ['M17 -5L22 3L8 33Q6 38 11 40L-5 40Q1 39 4 33Z', 'M14 -7Q19 -6 22 0L36 32Q38 38 44 40L24 40Q28 38 26 33L13 2Z', 'M9 25L28 25L30 29L7 29Z']],
  T: [36, [claw(14, 8, 3, 44, 0), 'M-3 11Q-3 3 -5 -2Q17 4 41 -3Q39 4 39 11Q34 5 18 6Q4 5 -3 11Z']],
  H: [42, [stem(4, 8), stem(28, 8, -2, 40), 'M10 17L30 16L30 20L10 21Z']],
  O: [46, ['M22 -1Q43 -1 43 20Q43 41 21 41Q0 41 0 20Q0 -1 22 -1ZM23 4Q11 4 10 18Q10 35 20 36Q33 36 33 21Q33 5 23 4Z']],
  f: [36, [stem(4, 8), 'M8 0L33 -1Q31 5 32 10Q28 4 10 4Z', 'M10 18L25 17Q24 20 25 25Q22 21 10 22Z']],
  F: [42, [claw(9, 9, -9, 53), 'M-9 -3Q2 -12 14 -11L46 -13Q42 -4 44 4Q38 -6 16 -6Q2 -7 -9 -3Z', 'M16 15L36 13Q34 18 36 25Q31 19 16 19Z']],
  I: [18, [stem(4, 9)]],
  R: [42, [stem(4, 8), 'M8 0Q36 -3 36 11Q36 22 11 23L11 19Q26 19 26 11Q26 3 11 4Z', 'M14 20L22 18Q32 34 50 43Q58 47 66 46Q52 54 40 46Q28 38 14 20Z']],
  E: [36, [stem(4, 8), 'M8 0L33 -2Q31 4 32 10Q27 4 10 4Z', 'M10 17L26 16Q25 19 26 24Q22 21 10 21Z', 'M8 40L36 41Q35 33 39 27Q32 36 10 36Z']],
};
const LINE: [string, number, number][] = [ // letter, size, extra space before it
  ['P', 1, 10], ['A', 1, 0], ['T', 1, -1], ['H', 1, 1], ['O', 0.62, 6], ['f', 0.62, 0], ['F', 1, 12], ['I', 1, 1], ['R', 1, 2], ['E', 1, 2],
];
const SCALE = 0.765, CELL = 4, W = 304, H = 64, TOP = 14;
const FIRE: Rgb[] = ['#fff0ae', '#ffd668', '#ffb43c', '#ff9226', '#f06a1c', '#cc4616'].map(rgb);

function letters(): Sheet {
  const face = new Sheet(W, H, 0, TOP, SCALE);
  let x = 0;
  for (const [ch, size, gap] of LINE) {
    x += gap;
    const [wide, parts] = GLYPHS[ch]!;
    // Small letters stand on the same line as the big ones.
    const put = (d: string) => d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, a, b) => `${x + Number(a) * size} ${40 + (Number(b) - 40) * size}`);
    for (const d of parts) face.fill(path(put(d)), 0);
    x += wide * size;
  }
  // Bright at the top and deep orange at the foot, with a chiselled edge.
  face.each((_c, px, y, out) => {
    const k = clamp((y - 4) / 43) * (FIRE.length - 1), i = Math.floor(k + ((px + y) % 2 ? 0.25 : -0.25) + 0.25);
    const base = FIRE[Math.max(0, Math.min(FIRE.length - 1, i))]!;
    return out(0, -1) || out(-1, 0) ? mix(base, 0xffffe0, 0.6) : out(0, 1) || out(1, 0) ? mix(base, 0x7a1c08, 0.5) : base;
  });
  const block = new Sheet(W, H);
  const copy = (dx: number, dy: number, c?: Rgb) => { for (let y = 0; y < H; y++) for (let i = 0; i < W; i++) if (face.get(i, y) >= 0) block.set(i + dx, y + dy, c ?? face.get(i, y)); };
  for (let k = 4; k > 0; k--) copy(k, k, mix(0x8a2a0e, 0x2e0c0a, k / 4));
  copy(0, 0);
  block.outline(0x12080c);
  return block;
}

let whole: Sheet | undefined, cells: { x: number; y: number; art: Sheet }[] = [];
function build() {
  whole = letters();
  for (let y = 0; y < H; y += CELL) for (let x = 0; x < W; x += CELL) {
    const art = new Sheet(CELL, CELL);
    for (let j = 0; j < CELL; j++) for (let i = 0; i < CELL; i++) { const c = whole.get(x + i, y + j); if (c >= 0) art.set(i, j, c); }
    if (art.px.some((c) => c >= 0)) cells.push({ x, y, art });
  }
  return whole;
}

/** When the block at `x` lands, in seconds from the start of the title. */
export const lands = (x: number) => 0.7 + (x / W) * 1.3;
/** Everything has landed and cooled by now. */
export const TITLE_SECONDS = 2.8;
const GLINT = 3.2;

export function drawTitle(ctx: Ctx, t: number, left: number, top: number, height: number) {
  if (t < 0) return;
  const full = whole ?? build(), sweep = (t - GLINT) * 420;
  if (t > TITLE_SECONDS && (sweep < -40 || sweep > W + 80)) { full.draw(ctx, left, top, height); return; }
  cells.forEach(({ x, y, art }, i) => {
    const land = lands(x) + noise(i) * 0.4, flight = 0.65 + noise(i + 900) * 0.3, k = clamp((t - land + flight) / flight);
    if (k <= 0) return;
    if (k < 1) { // an ember on its way up
      const far = 1 - ease(k, 0, 1), px = left + x + Math.sin(k * 5 + i) * 14 * far + (noise(i + 300) - 0.5) * 70 * far, py = top + y + (50 + noise(i + 600) * 90) * far;
      const size = k < 0.4 ? 1 : k < 0.75 ? 2 : 3;
      ctx.fillStyle = k < 0.4 ? '#e0521a' : k < 0.75 ? '#ff9a30' : '#ffe07a';
      ctx.fillRect(Math.round(px), Math.round(py), size, size);
      return;
    }
    const near = Math.abs(x + y * 0.6 - sweep);
    const hot = Math.max(1 - (t - land) / 0.4, near < 14 ? 0.75 : near < 26 ? 0.35 : 0, 0);
    art.draw(ctx, left + x, top + y, height, hot, 0xfff2b8);
  });
}
