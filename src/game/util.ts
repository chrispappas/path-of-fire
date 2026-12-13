// Small shared helpers: view size, hashing, seeded random, timing.
export const T = 16;
/** The view in game pixels. Changes with the screen: the Stage calls setView on resize. */
export let VW = 256;
export let VH = 144;
export const setView = (w: number, h: number) => { VW = w; VH = h; };

/** Stable 0..1 noise for tile (x, y), channel i. */
export const hash = (x: number, y: number, i = 0): number => {
  let h = Math.imul(x + 1013, 374761393) ^ Math.imul(y + 7919, 668265263) ^ Math.imul(i + 31, 2246822519);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

/** Seeded random generator (mulberry32), so maps come out the same every time. */
export const rng = (s: number) => (): number => {
  s |= 0; s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

let speed = 1;
/** Scale every story pause; tests set 0. */
export const setSpeed = (s: number) => { speed = s; };
export const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms * speed));
export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export const pick = <X,>(a: readonly X[]): X => a[(Math.random() * a.length) | 0]!;
/** Centre of tile (x, y) in pixels. */
export const tp = (x: number, y: number): [number, number] => [x * T + 8, y * T + 8];
