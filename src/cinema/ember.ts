// A wordless interlude for a new beginning: before dawn a leaf falls, catches fire, and drifts over the valley to become the sunrise.
// Nobody appears in it, so it suits any moment when a life changes. Every frame comes from `t` alone.
import { animation, clamp, ease, every, noise, rect, type Ctx, type Sound } from 'pixelvid';
import { hash } from '../game/util';
import { Sheet, limb, mix, path, rgb, type Rgb } from './raster';

const W = 320, H = 180, NIGHT = 0x0b0f26, BLACK = 0x05060e;
/** The leaf lets go, kindles, slips behind the hills; the sun follows it up; the picture closes. */
const FALL = 1.8, KINDLE = 4.6, BEHIND = 8.3, SET = 9.4, SUN = 9.9, SECONDS = 17;
const SUN_X = 222, HORIZON = 112;
const hex = (c: Rgb) => '#' + c.toString(16).padStart(6, '0');
const smooth = (k: number) => k * k * (3 - 2 * k);

/** Rolling ground from a height line, lighter along its top edge, with rows of tiny trees. */
function hills(seed: number, height: (x: number) => number, cols: Rgb[], trees: number): Sheet {
  const s = new Sheet(W, H);
  for (let i = 0; i < trees; i++) {
    const x = hash(i, 1, seed) * W, y = height(x) + 2, h = 5 + hash(i, 2, seed) * 7 + seed;
    s.fill(path(`M${x} ${y - h}L${x + h * 0.32} ${y}L${x - h * 0.32} ${y}Z`), (px) => (px > x ? cols[1]! : cols[2]!));
  }
  for (let x = 0; x < W; x++) for (let y = Math.round(height(x)); y < H; y++) {
    const d = y - height(x), rough = hash(x >> 1, y >> 1, seed) * 7;
    s.set(x, y, d + rough < 5 ? cols[0]! : d + rough < 16 ? cols[1]! : cols[2]!);
  }
  return s;
}

const knoll = (x: number) => 150 + ((x - 60) / 26) ** 2 * 0.32 - (x > 60 ? Math.min(6, (x - 60) * 0.03) : 0);
function tree(): Sheet {
  const s = new Sheet(W, H), bark = (x: number, _y: number, nx: number) => (nx > 0.35 ? 0xb0703c : nx > -0.3 ? 0x6e432c : hash(Math.floor(x), 1, 3) > 0.5 ? 0x3d2826 : 0x4a2e28);
  s.fill([
    limb([54, 156, 9], [57, 128, 5.5], [55, 98, 4.5], [60, 70, 3], [58, 44, 1.4]),
    limb([56, 104, 3.6], [76, 84, 2.6], [98, 76, 1.6], [118, 78, 0.8]), limb([82, 81, 1.8], [94, 62, 1.1], [104, 54, 0.6]),
    limb([56, 96, 3.2], [36, 76, 2.2], [16, 68, 1.4], [2, 70, 0.8]), limb([34, 75, 1.6], [26, 56, 1], [22, 44, 0.6]),
    limb([59, 72, 2.2], [74, 52, 1.4], [82, 34, 0.7]), limb([59, 66, 1.8], [46, 46, 1.1], [42, 30, 0.6]),
  ], bark);
  // The last leaves of autumn, thick near the twigs.
  const twigs = [[104, 54, 15], [82, 34, 15], [42, 30, 16], [22, 44, 15], [6, 68, 13], [58, 42, 16], [96, 72, 13], [70, 52, 12], [34, 60, 12]];
  twigs.forEach(([cx, cy, r], i) => {
    for (let n = 0; n < 46; n++) {
      const a = hash(n, i, 7) * 6.283, d = Math.sqrt(hash(n, i, 8)) * r!, x = cx! + Math.cos(a) * d, y = cy! + Math.sin(a) * d * 0.7;
      s.rect(x, y, 2, hash(n, i, 9) > 0.5 ? 2 : 1, [0x8c3a22, 0xc4562a, 0xe8843a, 0xf4b050][Math.floor(clamp(hash(n, i, 10) * 0.6 + (x - cx!) / r! * 0.25 + 0.2) * 3.99)]!);
    }
  });
  return s;
}
function ground(): Sheet {
  const s = hills(3, knoll, [0x9a9a48, 0x5c6e38, 0x34482e], 0);
  for (let i = 0; i < 420; i++) { // grass, longer toward the camera
    const x = hash(i, 1, 21) * W, y = knoll(x) + hash(i, 2, 21) ** 2 * 34, h = 2 + hash(i, 3, 21) * 4 + (y - 145) * 0.08;
    s.rect(x, y - h, 1, h, [0x34482e, 0x5c6e38, 0x9a9a48, 0xd0b45a][Math.floor(hash(i, 4, 21) * 3.99)]!);
  }
  return s;
}

let set: { far: Sheet; mid: Sheet; near: Sheet; tree: Sheet; ground: Sheet } | undefined;
const paint = () => ({
  far: hills(1, (x) => HORIZON + Math.sin(x * 0.021 + 1) * 7 + Math.sin(x * 0.053) * 3, [0xd08a78, 0xa86a78, 0x8a5a74], 0),
  mid: hills(2, (x) => 126 + Math.sin(x * 0.026 + 3.4) * 8 + Math.sin(x * 0.07) * 2, [0xb88a58, 0x7c6a56, 0x5a5452], 90),
  near: hills(4, (x) => 143 + Math.sin(x * 0.019 + 5.2) * 9, [0xa08c48, 0x66683e, 0x465038], 46),
  tree: tree(), ground: ground(),
});

const DARK = ['#090c22', '#0e1330', '#151b40', '#1f264e', '#2c3158', '#3c3b60'].map(rgb), DAWN = ['#4a5a94', '#7a74a4', '#bc88a0', '#f0a07c', '#ffc070', '#ffe09a'].map(rgb);
const band = (cols: Rgb[], k: number) => { const i = Math.min(cols.length - 2, Math.floor(k * (cols.length - 1))); return mix(cols[i]!, cols[i + 1]!, k * (cols.length - 1) - i); };

/** Where the leaf is: swinging down from its twig, caught by the wind, then away to the horizon. */
function leafAt(t: number): [number, number] {
  const a = clamp((t - FALL) / (KINDLE - FALL)), b = smooth(clamp((t - KINDLE) / (SET - KINDLE)));
  const x = 104 + a * 22 + Math.sin(a * 9) * 9 * (1 - b), y = 56 + a * 62 - Math.abs(Math.cos(a * 9)) * 5 * (1 - b);
  return [x + (SUN_X - 126) * b + Math.sin(b * 11) * 5 * (1 - b), y + (HORIZON + 6 - 118) * b - Math.sin(b * Math.PI) * 58 + Math.sin(b * 14) * 3 * (1 - b)];
}

/** The leaf, its glow once it's alight, and the sparks that hang where it has been. */
function leaf(ctx: Ctx, t: number, tone: (c: Rgb) => string) {
  const [lx, ly] = leafAt(t), lit = clamp((t - KINDLE) / 0.7);
  // Sparks: a trail that hangs where the leaf has been.
  for (let i = 0; i < 90; i++) {
    const born = KINDLE + (i / 90) * (SET - KINDLE), age = t - born;
    if (age < 0 || age > 1.6) continue;
    const [x, y] = leafAt(born);
    rect(ctx, tone(age < 0.4 ? 0xffe08a : age < 0.9 ? 0xf08a30 : 0x8a3a28), x + (noise(i + 90) - 0.5) * age * 16, y + age * 7 + (noise(i + 120) - 0.5) * 6, 1, 1);
  }
  if (t < SET) {
    const away = clamp((t - KINDLE - 1) / (SET - KINDLE - 1)), turn = Math.sin(t * 5) > 0 && t > FALL, x = Math.round(lx), y = Math.round(ly);
    if (lit > 0) for (const [r, k] of [[8, 0.16], [5, 0.34]] as const) {
      const size = Math.max(2, Math.round(r * lit * (1 - away * 0.55) + Math.sin(t * 17) * 0.6));
      for (let j = -size; j <= size; j++) { const half = Math.round(Math.sqrt(size * size - j * j)); rect(ctx, tone(mix(0x1a2048, 0xff8a34, k + 0.1)), x - half, y + j, half * 2 + 1, 1); }
    }
    const rim = tone(mix(0x6a3040, 0xff7a28, lit)), heart = tone(mix(0x9a4a3c, 0xfff0b0, lit));
    if (away > 0.6) { rect(ctx, rim, x - 1, y - 1, 3, 3); rect(ctx, heart, x, y, 1, 1); }
    else if (turn) { rect(ctx, rim, x - 3, y, 6, 2); rect(ctx, rim, x - 1, y - 1, 3, 4); rect(ctx, heart, x - 1, y, 3, 1); }
    else { rect(ctx, rim, x - 1, y - 3, 2, 6); rect(ctx, rim, x - 2, y - 1, 4, 3); rect(ctx, heart, x - 1, y - 1, 1, 3); }
  }
}

function draw(ctx: Ctx, t: number) {
  const s = (set ??= paint()), day = smooth(clamp((t - SUN + 0.6) / 5)), shut = Math.max(1 - clamp(t / 1.4), clamp((t - SECONDS + 1.1) / 1));
  const tone = (c: Rgb) => hex(mix(c, BLACK, Math.round(shut * 16) / 16));
  const sunY = HORIZON + 16 - ease(t, SUN, SECONDS + 1) * 58;
  for (let y = 0; y < H; y += 3) rect(ctx, tone(mix(band(DARK, Math.min(1, y / 130)), band(DAWN, Math.min(1, y / 126)), day)), 0, y, W, 3);

  for (let i = 0; i < 110; i++) { // stars go out one by one, lowest first
    const x = noise(i) * W, y = noise(i + 200) * 108, glow = Math.sin(t * (1 + noise(i + 400) * 2) + i);
    if (glow > -0.6 && day < 0.12 + (1 - y / 108) * 0.4) rect(ctx, tone(glow > 0.6 ? 0xffffff : i % 4 ? 0x9aa0d0 : 0xe8d0b8), x, y, 1, 1);
  }
  if (t > SUN - 0.4) { // the sun, in rings of light, each a little stronger
    const up = clamp((t - SUN + 0.4) / 2.5);
    for (const [r, k] of [[74, 0.14], [54, 0.24], [38, 0.4], [27, 0.6], [17, 1]] as const) {
      const size = Math.round(r * (r === 17 ? 1 : 0.4 + up * 0.6 + Math.sin(t * 1.3 + r) * 0.015));
      for (let j = -size; j < size; j += 1) {
        const half = Math.round(Math.sqrt(size * size - (j + 0.5) ** 2)), y = Math.round(sunY) + j;
        if (y < 0 || y > 135) continue;
        const under = mix(band(DARK, Math.min(1, y / 130)), band(DAWN, Math.min(1, y / 126)), day);
        rect(ctx, tone(mix(under, r === 17 ? 0xfff2c0 : 0xffb85c, k * (r === 17 ? 1 : up))), SUN_X - half, y, half * 2, 1);
      }
    }
  }
  // The same hills, sunk in night and lifted out of it; the far ones wake first.
  const layer = (sheet: Sheet, late: number, deep: number) => {
    const dark = (1 - clamp((day - late) / (1 - late))) * deep;
    sheet.draw(ctx, 0, 0, H, Math.max(dark, shut), shut > dark ? BLACK : NIGHT);
  };
  if (t >= BEHIND) leaf(ctx, t, tone);
  layer(s.far, 0, 0.74); layer(s.mid, 0.08, 0.82);
  // Mist lies in the valley and burns away.
  for (let i = 0; i < 12; i++) {
    const w = 50 + noise(i + 30) * 70, x = ((noise(i + 40) * (W + 140) + t * (2 + noise(i) * 3)) % (W + 140)) - 120, y = 128 + noise(i + 50) * 14;
    if (day < 0.5 + noise(i + 60) * 0.5) rect(ctx, tone(mix(0x2a3158, 0xe8a88c, day)), x, y, w, 1);
  }
  layer(s.near, 0.16, 0.86); layer(s.tree, 0.2, 0.84); layer(s.ground, 0.24, 0.86);

  const [lx, ly] = leafAt(t), lit = clamp((t - KINDLE) / 0.7);
  if (lit > 0 && t < BEHIND) { // firelight on the grass beneath
    for (let i = 0; i < 46; i++) {
      const x = lx + (noise(i + 300) - 0.5) * 90, y = knoll(x) + noise(i + 350) * 14, near = 1 - Math.hypot(x - lx, (y - ly) * 0.7) / 70;
      if (near * clamp((BEHIND - t) / 2) > 0.1 && y < H) rect(ctx, tone(mix(0x1a2030, 0xe0803a, near * lit * clamp((BEHIND - t) / 2))), x, y - 2, 1, 3);
    }
  }
  if (t < BEHIND) leaf(ctx, t, tone);
  // Birds cross the new sky, and more leaves let go, bright now.
  for (let i = 0; i < 7; i++) {
    const age = t - 12.2 - noise(i + 70) * 0.8, x = 330 - age * 34 + noise(i + 71) * 40, y = 34 + noise(i + 72) * 26 - age * 2, flap = Math.sin(t * 9 + i * 2) > 0 ? -1 : 1;
    if (age < 0) continue;
    const c = tone(0x54405e);
    rect(ctx, c, x, y, 1, 1); rect(ctx, c, x - 2, y + flap, 2, 1); rect(ctx, c, x + 1, y + flap, 2, 1);
  }
  for (let i = 0; i < 16; i++) {
    const age = t - 11.4 - noise(i + 500) * 4;
    if (age > 0) rect(ctx, tone(i % 3 ? 0xf09040 : 0xffd070), 20 + noise(i + 510) * 90 + age * 22 + Math.sin(age * 3 + i) * 5, 40 + noise(i + 520) * 40 + age * 15, 2, Math.sin(age * 6 + i) > 0 ? 1 : 2);
  }
}

// Sounds.
const wind: Sound = (s, at) => s.hiss(at, { freq: 380, to: 640, seconds: 5, attack: 2, volume: 0.09, focus: 1.5 });
const kindle: Sound = (s, at) => { s.hiss(at, { freq: 600, to: 3000, seconds: 1.4, attack: 0.5, volume: 0.13, flutter: 24 }); s.tone(at + 0.1, { freq: 880, to: 1320, seconds: 0.9, volume: 0.04, wave: 'sine' }); };
const swell: Sound = (s, at) => [147, 220, 294, 370, 440].forEach((freq, i) => s.tone(at + i * 0.16, { freq, seconds: 3.2, volume: 0.045, wave: 'sine' }));
const bird: Sound = (s, at) => [0, 0.13, 0.24].forEach((d, i) => s.tone(at + d, { freq: 2600 + i * 260, to: 3100 - i * 200, seconds: 0.09, volume: 0.03, wave: 'sine' }));

export default animation({
  width: W, height: H, thumbnail: 14, ink: '#05060e',
  scenes: [{
    seconds: SECONDS, draw,
    sounds: [...every(4, 0, 4, { sound: wind }), { at: KINDLE, sound: kindle }, { at: SUN, sound: swell }, ...[12.3, 13.5, 14.2, 15.3].map((at) => ({ at, sound: bird }))],
  }],
  // Sparse and low in B minor at night; it opens into D major with the sun (half-beat 24 is 10 seconds in).
  music: {
    bpm: 72, wave: 'triangle',
    lead: '. . . . B4 - - - F#4 - - - A4 - B4 - D5 - - - C#5 - A4 - D5 - F#5 - A5 - - - G5 - F#5 - D5 - - - .',
    bass: 'B2 - - - B2 - - - G2 - - - G2 - - - E2 - - - A2 - - - D3 - - - D3 - - - G2 - A2 - D2 - - - .',
    drums: '.',
  },
});
