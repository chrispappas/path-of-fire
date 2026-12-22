// Detailed cats for the cutscenes, in the colours of data/palettes.ts. Each pose is a set of smooth shapes about
// 100 units tall (sitting), so a cat keeps the same size of pixel whether it's far away or filling the screen.
import { PAL } from '../game/data/palettes';
import { hash } from '../game/util';
import { Sheet, curl, limb, mix, oval, path, rgb, type Rgb, type Shape, type Tint } from './raster';

export type BigPose = 'sit' | 'front' | 'sphinx' | 'loaf' | 'side' | 'stand' | 'groom';
/** tabby: stripes all over. backstripe: one dark stripe from the brow to the tail. patched: tortoiseshell and white. */
type Coat = 'plain' | 'tabby' | 'backstripe' | 'patched';
export interface Look {
  /** Eyes shut. */ shut?: boolean;
  /** Tail position, 0 or 1. */ tail?: number;
  /** One ear turned out. */ ear?: boolean;
  /** Grooming: the paw at the mouth (1) or just below it (0). */ lick?: number;
}

const COATS: Record<string, Coat> = {
  rusty: 'tabby', tigerclaw: 'tabby', longtail: 'tabby', dustpaw: 'tabby', halftail: 'tabby', sandpaw: 'tabby', brackenpaw: 'tabby',
  graypaw: 'backstripe', spottedleaf: 'patched',
};
/** Long-furred cats: shaggy edges, a ruff round the neck and a thick tail. */
const SHAGGY = new Set(['graypaw', 'tigerclaw', 'lionheart', 'bluestar', 'whitestorm', 'frostfur', 'spottedleaf', 'yellowfang']);
/** How pale the chest is, from the coat's own colour (0) to its light one (1, if not listed). */
const CHEST: Record<string, number> = { rusty: 0.62, graypaw: 0.4, bluestar: 0.35, tigerclaw: 0.55, sandpaw: 0.7, dustpaw: 0.6, lionheart: 0.55, elder: 0.5, halftail: 0.5, oneeye: 0.6, cinderpaw: 0.4 };
/** Where the light catches: warm on most coats, bluish on black and dark gray ones. */
const COOL = rgb('#7c88ac'), LIGHT = rgb('#ffc684'), INK = rgb('#0c0a14'), PINK = rgb('#c8707c');

/** How the faces of near cats are drawn: 'simple' gives them the flat block eyes of the distant ones, 'detailed' almond eyes,
 *  a mouth, whiskers and hair. */
const FACES = 'simple' as 'simple' | 'detailed';

const cache = new Map<string, Sheet>();
export function bigCat(pal: string, pose: BigPose, scale: number, flip = false, look: Look = {}, headSize = 1): Sheet {
  const key = [pal, pose, scale, flip, look.shut, look.tail, look.ear, look.lick, headSize].join();
  let hit = cache.get(key);
  if (!hit) cache.set(key, (hit = flip ? bigCat(pal, pose, scale, false, look, headSize).mirrored() : paint(pal, pose, scale, look, headSize)));
  return hit;
}

function paint(pal: string, pose: BigPose, s: number, look: Look, hs: number): Sheet {
  const p = PAL[pal]!, [b, d, e] = [rgb(p.b), rgb(p.d), rgb(p.e)], coat = COATS[pal] ?? 'plain', shaggy = SHAGGY.has(pal);
  const l = pal === 'spottedleaf' ? rgb('#f2e8da') : rgb(p.l), chest = mix(b, l, CHEST[pal] ?? 1), stripe = mix(d, b, pal === 'rusty' || pal === 'sandpaw' ? 0.3 : 0.1);
  const sheet = new Sheet(Math.ceil(180 * s) + 6, Math.ceil(125 * s) + 6, Math.round(90 * s) + 3, Math.round(121 * s) + 3, s);
  const line = mix(d, INK, 0.4);

  /** Single hairs: streaks a pixel wide and a few long, lighter or darker than the fur round them. From -0.5 to 0.5. */
  const hair = (x: number, y: number) => {
    const col = Math.floor(x * s + y * s * 0.25), long = shaggy ? 6 : 4;
    return hash(col, Math.floor((y * s) / long + hash(col, 7) * 9), 21) - 0.5;
  };
  /** Lit from the upper left, in small steps broken up by the hairs. */
  const lit = (base: Rgb, nx: number, ny: number, x: number, y: number, hairs = 1) => {
    const k = Math.round((-nx * 0.5 - ny * 0.8 + hairs * hair(x, y) * (s > 0.6 ? 0.7 : 0.4)) * 4) / 4;
    return k > 0 ? mix(base, (base & 255) + ((base >> 8) & 255) + (base >> 16) < 330 && pal !== 'tigerclaw' && coat !== 'tabby' ? COOL : LIGHT, Math.min(0.36, k * 0.34)) : mix(base, INK, Math.min(0.5, -k * 0.5));
  };
  const patch = (x: number, y: number) => {
    const n = Math.sin(x * 0.17 + Math.sin(y * 0.13) * 2) + Math.sin(y * 0.2 + x * 0.07 + 2);
    return n > 0.7 ? d : n < -0.8 ? l : b;
  };
  /** Fur, with stripes running across the body for tabbies. `along` turns a place into a distance down the stripes' axis. */
  const fur = (along?: (x: number, y: number) => number): Tint => (x, y, nx, ny) => {
    const h = hair(x, y);
    if (coat === 'patched') return lit(patch(x + h * 3, y), nx, ny, x, y);
    if (coat === 'backstripe' && along && ny < -0.5 + h * 0.4) return lit(mix(d, INK, 0.25), nx, ny, x, y);
    if (coat === 'tabby' && along) {
      const w = Math.sin(along(x, y) * 0.62 + Math.sin(x * 0.3 + y * 0.22) * 0.9) + h * 0.55;
      if (w > 0.55 + Math.max(0, ny) * 0.9) return lit(stripe, nx, ny, x, y);
    }
    return lit(b, nx, ny, x, y);
  };
  const white: Tint = (x, y, nx, ny) => lit(l, nx, ny, x, y);
  /** Pale fur that thins out into the coat at its edges. */
  const pale: Tint = (x, y, nx, ny) => (nx * nx + ny * ny > 0.75 + hair(x, y) * 0.9 ? null : lit(chest, nx * 0.5, ny * 0.5, x, y));
  const part = (shapes: Shape | Shape[], tint: Tint = fur()) => sheet.fill(shapes, tint, { line });
  const byX = (x: number) => x, byY = (_x: number, y: number) => y, lean = (x: number, y: number) => y + x * 0.5;
  const paw = (x: number, y = -4, r = 7.5) => part(oval(x, y, r, 4.6), CHEST[pal] ? fur() : white);
  const ruff = (x: number, y: number, rx: number, ry: number) => sheet.fill(oval(x, y, rx, ry * 1.2), pale, { clip: true });
  /** The thick collar of a long-furred cat, hung round the neck in front of the body. */
  const collar = (x: number, y: number) => { if (shaggy) sheet.fill([oval(x, y, 17, 14), oval(x + 1, y + 9, 12, 12)], (px, py, nx, ny) => lit(mix(b, chest, 0.5 + hair(px, py)), nx, ny, px, py)); };
  const flick = look.tail ?? 0;
  /** Halftail has only a stump. */
  const tail = (...pts: [number, number, number][]) => curl(...(pal === 'halftail' ? pts.slice(0, 2) : pts).map(([x, y, r], i) => [x, y, shaggy && i ? r * 1.5 + 0.5 : r] as [number, number, number]));

  // Bodies, from the back to the front. Every cat faces right with its feet at y = 0.
  let head: [number, number] = [13, -80];
  switch (pose) {
    case 'sit': case 'groom': {
      part(flick ? tail([-26, -8, 6], [-42, -10, 6], [-52, -24, 5.5], [-47, -40, 4]) : tail([-26, -7, 6], [-44, -6, 6], [-58, -9, 5.5], [-66, -18, 4]), fur(byX));
      part(limb([19, -42, 7], [22, -6, 5.5])); paw(25);
      part([oval(-10, -22, 25, 22), limb([-9, -28, 21], [6, -56, 14], [11, -72, 11])], fur(lean));
      ruff(13, -52, 9, 15); collar(12, -62);
      part(oval(-12, -17, 19, 17), fur(byX)); paw(4, -4, 10);
      if (pose === 'groom') {
        head = [18, look.lick ? -75 : -78];
        part(limb([10, -44, 7], [22, -42, 6], look.lick ? [33, -60, 5.5] : [34, -50, 5.5]));
      } else { part(limb([11, -42, 7], [13, -6, 5.8])); paw(16); }
      break;
    }
    case 'front': {
      part(flick ? tail([20, -8, 7], [40, -8, 7], [54, -20, 6.5], [54, -38, 5.5], [47, -48, 3.5]) : tail([20, -8, 7], [40, -7, 7], [54, -14, 6.5], [60, -28, 5.5], [56, -40, 3.5]), fur((x, y) => x - y));
      part(oval(-17, -13, 13, 13.5), fur(byY)); part(oval(17, -13, 13, 13.5), fur(byY));
      paw(-20, -4, 8); paw(20, -4, 8);
      part([oval(0, -30, 18, 29), limb([-7, -54, 12], [7, -54, 12]), limb([0, -56, 18], [0, -78, 13.5])], fur((x, y) => y - Math.abs(x) * 0.7));
      part(limb([-9, -46, 7.5], [-8.5, -24, 6], [-8, -6, 5.5]), fur(byY)); part(limb([9, -46, 7.5], [8.5, -24, 6], [8, -6, 5.5]), fur(byY));
      sheet.fill([oval(0, -52, 15, 14), limb([-9, -44, 7], [9, -44, 7])], fur((x, y) => y - Math.abs(x) * 0.7), { clip: true }); // shoulders over the tops of the legs
      ruff(0, -53, 11, 17); collar(0, -62);
      paw(-8.5, -4, 7.5); paw(8.5, -4, 7.5);
      head = [0, -84];
      break;
    }
    case 'sphinx': {
      part(flick ? tail([-46, -9, 6], [-60, -10, 6], [-70, -22, 5], [-66, -36, 3.5]) : tail([-46, -8, 6], [-62, -6, 6], [-74, -8, 5], [-80, -14, 3.5]), fur(byX));
      part(limb([16, -9, 6], [50, -5.5, 5])); 
      part(limb([-34, -19, 18], [-8, -20, 17], [14, -26, 15], [23, -42, 11]), fur(byX));
      ruff(24, -27, 9, 14); collar(24, -36);
      part(oval(-36, -16, 19, 16), fur(byX)); paw(-20, -4, 10);
      part(limb([10, -10, 7], [40, -5.5, 5.5])); paw(43);
      head = [26, -52];
      break;
    }
    case 'loaf': {
      part([oval(-6, -20, 40, 20), oval(14, -22, 20, 20)], fur(byX));
      ruff(25, -20, 9, 12); collar(24, -27);
      part(flick ? tail([-42, -10, 6], [-28, -4.5, 5.5], [-10, -5, 5], [2, -9, 3.5]) : tail([-42, -10, 6], [-28, -4.5, 5.5], [-8, -4.5, 5], [8, -4.5, 3.5]), fur(byX));
      head = [25, -43];
      break;
    }
    case 'side': {
      part(flick ? tail([-44, -8, 6], [-58, -8, 5.5], [-68, -18, 4]) : tail([-44, -8, 6], [-60, -5, 5.5], [-74, -6, 4]), fur(byX));
      part([oval(-10, -15, 39, 15), oval(16, -15, 20, 14)], fur(byX));
      sheet.fill(oval(-2, -5, 30, 5), white, { clip: true });
      part(oval(-32, -13, 17, 13), fur(byX));
      part(limb([-30, -6, 6], [-8, -4.5, 4.8])); part(limb([14, -8, 6], [42, -4.5, 4.8]));
      head = [36, -20];
      break;
    }
    case 'stand': {
      part(flick ? tail([-40, -52, 6], [-54, -62, 6], [-56, -80, 5], [-48, -92, 3.5]) : tail([-40, -52, 6], [-56, -56, 6], [-66, -70, 5], [-66, -86, 3.5]), fur(byY));
      part(limb([-22, -36, 9], [-20, -5, 5.5])); paw(-18); part(limb([26, -36, 8], [27, -5, 5.5])); paw(29);
      part(limb([-28, -46, 17], [0, -46, 16], [24, -50, 16], [33, -64, 11]), fur(byX));
      ruff(33, -50, 9, 15); collar(33, -58);
      part(limb([-34, -38, 12], [-36, -5, 5.8]), fur(byY)); paw(-34); part(limb([16, -38, 9], [15, -5, 5.8]), fur(byY)); paw(17);
      head = [36, -74];
      break;
    }
  }

  const simple = FACES === 'simple';
  // The head always turns toward us, as in the game's own sprites.
  const [hx, hy] = head, sleepy = look.shut || pose === 'side' || pose === 'groom';
  const X = (x: number) => hx + x * hs, Y = (y: number) => hy + y * hs;
  const poly = (pts: [number, number][]) => path('M' + pts.map(([x, y]) => `${X(x)} ${Y(y)}`).join('L') + 'Z');
  const O = (x: number, y: number, rx: number, ry: number) => oval(X(x), Y(y), rx * hs, ry * hs);
  if (pal === 'lionheart') sheet.fill([O(-12, 7, 14, 15), O(12, 7, 14, 15), O(0, 15, 17, 14)], (x, y, nx, ny) => lit(mix(b, l, 0.4), nx, ny, x, y), { line }); // mane
  for (const side of [-1, 1]) { // broad at the base, set wide, with a tuft of hair inside
    const [tx, ty] = look.ear && side > 0 ? [24, -20] : [18, -27.5];
    const ear = (k: number) => path(`M${X(side * (18.5 - k))} ${Y(-3 - k)}Q${X(side * (20.5 - k))} ${Y(-15)} ${X(side * (tx! - k * 0.4))} ${Y(ty! + k * 1.6)}Q${X(side * (9 + k * 0.6))} ${Y(-21 + k)} ${X(side * (3 + k))} ${Y(-14)}Z`);
    part(ear(0), (x, y, nx, ny) => lit(coat === 'patched' && side > 0 ? d : b, nx, ny, x, y));
    sheet.fill(ear(3.4), (x, y) => (!simple && hair(x, y) > 0.22 ? mix(chest, b, 0.3) : mix(PINK, mix(b, INK, 0.35), 0.5)), { clip: true });
  }
  const face: Tint = (x, y, nx, ny) => {
    const u = (x - hx) / hs, v = (y - hy) / hs, h = simple ? 0 : hair(x, y), hairs = simple ? 0 : 1;
    if (coat === 'patched') return lit(Math.abs(u) < 2.6 + Math.max(0, v) * 0.9 ? l : u > 0 && v < 4 ? d : b, nx, ny, x, y, hairs);
    if (coat === 'backstripe' && v < -3 && Math.abs(u) < 3.5 - v * 0.15 + h * 3) return lit(mix(d, INK, 0.25), nx, ny, x, y, hairs);
    if (!simple && Math.abs(u) < 2.8 && v > -4 && v < 5) return lit(mix(b, chest, 0.35), nx, ny, x, y, hairs); // bridge of the nose
    return lit(b, nx, ny, x, y, hairs);
  };
  // A wedge: broad across the brow and cheekbones, narrowing to the muzzle.
  part([O(0, -2.5, 18.5, 14.5), O(-10.5, 4, 9.5, 8), O(10.5, 4, 9.5, 8), O(0, 8, 9.5, 8.2)], face);
  if (coat === 'tabby') {
    for (const x of [-7, -2.4, 2.4, 7]) sheet.fill(limb([X(x * 0.75), Y(-7), 1 * hs], [X(x * 1.1), Y(-15), 1.3 * hs]), stripe, { clip: true });
    for (const side of [-1, 1]) for (const [y0, y1] of [[-1.5, 1.5], [3.5, 7]]) sheet.fill(limb([X(side * 13), Y(y0!), 0.8 * hs], [X(side * 20), Y(y1!), 1.2 * hs]), stripe, { clip: true });
  }
  sheet.fill([O(-3.8, 8.8, 5, 3.9), O(3.8, 8.8, 5, 3.9), O(0, 12.3, 4.6, 3.4)], (x, y, nx, ny) => lit(mix(chest, l, 0.5), nx, ny, x, y, simple ? 0 : 1), { clip: true });

  /** Small features: at least one pixel, whatever the scale. */
  const dot = (x: number, y: number, w: number, h: number, c: Rgb) => {
    const pw = Math.max(1, Math.round(w * hs * s)), ph = Math.max(1, Math.round(h * hs * s));
    sheet.rect(Math.round(X(x) * s + sheet.ox - pw / 2), Math.round(Y(y) * s + sheet.oy - ph / 2), pw, ph, c);
  };
  const near = !simple && s * hs > 0.62, rim = mix(d, INK, 0.75);
  for (const side of [-1, 1]) {
    const blind = pal === 'oneeye' && side > 0;
    if (sleepy || blind) {
      if (near) sheet.fill(limb([X(side * 3.8), Y(0.2), 0.8], [X(side * 8), Y(1), 0.9], [X(side * 12.6), Y(-1.4), 0.8]), rim);
      else dot(side * 8, 0, 7, 1, rim);
    } else if (near) {
      // Almond eyes, the outer corners higher, rimmed dark and then pale.
      const eye = (k: number) => path(`M${X(side * (3.4 - k))} ${Y(1.6 + k * 0.5)}Q${X(side * 6.5)} ${Y(-7.4 - k)} ${X(side * (13 + k))} ${Y(-3.2 - k * 0.6)}Q${X(side * 11.5)} ${Y(3.8 + k * 1.4)} ${X(side * (3.4 - k))} ${Y(1.6 + k * 0.5)}Z`);
      sheet.fill(eye(2.2), mix(b, chest, 0.75), { clip: true });
      sheet.fill(eye(1.1), rim);
      sheet.fill(limb([X(side * 3.4), Y(1.6), 0.7], [X(side * 2.6), Y(4), 0.5]), rim);
      sheet.fill(eye(0), (_x, y) => (y < Y(-2.6) ? mix(e, INK, 0.35) : y > Y(-0.2) ? mix(e, 0xffffff, 0.3) : e));
      sheet.fill(O(side * 8, -1.1, 1.3, 3), INK);
      dot(side * 8 - 1.8, -2, 1.3, 1.3, 0xffffff);
    } else if (s * hs > 0.55) { // a block of colour under a dark lid, always a pixel thick
      const w = Math.round(4.8 * hs * s), h = Math.round(4.4 * hs * s), x = Math.round(X(side * 8) * s + sheet.ox - w / 2), y = Math.round(Y(-1) * s + sheet.oy - h / 2);
      sheet.rect(x - 1, y - 1, w + 2, h + 1, rim); sheet.rect(x, y, w, h, e);
    } else {
      dot(side * 8, -1.2, 7, 5, rim); dot(side * 8, -0.8, 4.6, 3.4, e);
    }
  }
  if (near) {
    sheet.fill(poly([[-2.8, 4], [2.8, 4], [0, 7]]), PINK);
    sheet.fill([limb([X(0), Y(7), 0.6], [X(0), Y(9), 0.6]), limb([X(0), Y(9), 0.6], [X(-3), Y(10.4), 0.5], [X(-5.6), Y(10), 0.4]), limb([X(0), Y(9), 0.6], [X(3), Y(10.4), 0.5], [X(5.6), Y(10), 0.4])], mix(l, INK, 0.55));
  } else dot(0, 5.5, 4, 2.5, PINK);
  if (pose === 'groom') { // the paw comes up over the chin
    part(oval(look.lick ? 33 : 35, look.lick ? -65 : -54, 6.5, 6), white);
    if (look.lick) dot(11, 10, 4, 4, PINK);
  }
  if (pal === 'tigerclaw') sheet.fill(limb([X(-13), Y(-9), 0.9], [X(-5), Y(6), 0.9]), rgb('#d8a0a0'), { clip: true });

  if (shaggy) { // locks of fur breaking up the outline, pointing down and out
    const was = sheet.px.slice(), W = sheet.w, at = (x: number, y: number) => (x < 0 || y < 0 || x >= W || y >= sheet.h ? -1 : was[y * W + x]!);
    const top = (hy - 8 * hs) * s + sheet.oy;
    for (let y = Math.ceil(top); y < sheet.oy - 3; y++) for (let x = 0; x < W; x++) for (const side of [-1, 1])
      if (at(x, y) >= 0 && at(x + side, y) < 0 && (y + (hash(x >> 2, 3) * 3 | 0)) % (s > 0.6 ? 4 : 3) === 0) {
        sheet.set(x + side, y, at(x, y)); sheet.set(x + side, y + 1, at(x, y));
        if (s > 0.6) sheet.set(x + side * 2, y + 1, at(x, y));
      }
  }

  // Evening light catching the fur along the top, then a dark line round the whole cat.
  sheet.each((c, x, y, out) => (out(-1, 0) && !out(1, 0) && y > 0) || out(0, -1) ? mix(c, LIGHT, 0.5 + hash(x, y, 3) * 0.2) : out(0, 1) || out(1, 0) ? mix(c, INK, 0.3) : c);
  sheet.outline(mix(rgb(p.o), INK, 0.5));
  if (near) for (const side of [-1, 1]) for (const [y0, y1] of [[7, 4], [9.5, 10.5]]) // whiskers
    sheet.fill(limb([X(side * 11), Y(y0!), 0.5], [X(side * 28), Y(y1!), 0.5]), mix(l, 0xffffff, 0.4));
  return sheet;
}
