// Camp dens and other features that span several tiles (maps.ts FEATURES; features.ts lists the kinds and the tiles they cover), each drawn as one sprite, following the
// Warriors wiki's descriptions of the forest camps:
//  ThunderClan  warriors' thornbush, bramble nursery, fern apprentices' den with a mossy stump, the elders' fallen tree
//               (prisoner's nest at its root end), the medicine clearing's split rock and pool, the gorse entrance tunnel
//  WindClan     gorse dens round the hollow (hawthorn over the nursery, a boulder by the apprentices', a sandy scooped
//               cave and grinding stone for the medicine cat, hunting stones by the elders), the Tallrock, warriors' nests
// Coordinates are pixels relative to the feature's anchor tile (0..16 is that tile).
import type { FeatureKind } from './features';
import type { Season } from './seasons';
import { branches } from './tiles';

export type Paint = (x: number, y: number, w: number, h: number, c: string) => void;
export type Ellipse = [number, number, number, number];
export type Cols = [string, string, string, string];
type Lumps = (P: Paint, L: Ellipse[], cols: Cols, seed: (i: number) => number, grain?: number) => void;
type Fronds = (P: Paint, h: (i: number) => number, n: number, tall: number) => void;

const DARK: Cols = ['#0a0604', '#0e0a06', '#140e0a', '#1a130c'];
const GORSE: Cols = ['#1e2e14', '#34482a', '#46602e', '#5e7a3a'];
const ROCK: Cols = ['#36383a', '#5c6064', '#82868a', '#aaaeb2'];
const shift = (P: Paint, dx: number, dy: number): Paint => (x, y, w, hh, c) => P(x + dx, y + dy, w, hh, c);

/** A gorse mound with yellow flowers, and a dark way in on the side facing (ox, oy). */
function gorseDen(P: Paint, h: (i: number) => number, lumps: Lumps, ox: number, oy: number, big = 1) {
  lumps(P, [[8, 6, 12 * big, 9 * big], [1, 10, 7, 6], [15, 10, 7, 6]], GORSE, h, 0.3);
  for (let i = 0; i < 16; i++) P(-3 + ((h(i + 50) * 22) | 0), -2 + ((h(i + 60) * 16) | 0), 1, 1, i % 3 ? '#f0d030' : '#f8e870');
  lumps(P, [[8 + ox * 6, 10 + oy * 3, 4.5, 3.6]], DARK, h, 0);
}

export function drawFeature(kind: FeatureKind, P: Paint, h: (i: number) => number, season: Season, lumps: Lumps, fronds: Fronds,
  toCentre: [number, number]): number {
  const [ox, oy] = toCentre;
  switch (kind) {
    case 'thornbush': { // warriors' den: dark and thorny, branches hanging to the ground, a wide dark mouth facing the clearing
      lumps(P, [[8, -3, 25, 12], [-8, 6, 11, 9], [24, 6, 11, 9], [8, 5, 21, 10]], ['#14240e', '#22381a', '#2e4a22', '#3e5e2c'], h, 0.25);
      for (let i = 0; i < 45; i++) P(-14 + ((h(i + 100) * 44) | 0), -12 + ((h(i + 150) * 24) | 0), 1, 1, '#c8b890'); // thorns
      for (let i = 0; i < 12; i++) { // low branches sweeping the ground
        const x = -15 + i * 4 + ((h(i + 200) * 3) | 0), top = 4 + ((h(i + 210) * 5) | 0);
        P(x, top, 1, 15 - top, '#1a120a'); P(x - 1, top + 3, 1, 1, '#2e4a22'); P(x + 1, top + 6, 1, 1, '#3e5e2c');
      }
      lumps(P, [[8, 12, 8, 4.5]], DARK, h, 0);
      return 16;
    }
    case 'bramble': { // nursery: a dense bramble mound, canes looping over it, one narrow gap toward the clearing
      lumps(P, [[0, 0, 17, 15], [-11, 7, 8, 8], [11, 7, 8, 8]], ['#1a200e', '#2c3a18', '#3e4e22', '#566a2c'], h, 0.3);
      for (let i = 0; i < 11; i++) { // arching canes with thorns
        const cx = -14 + h(i + 300) * 28, cy = -12 + h(i + 310) * 20, r = 4 + h(i + 320) * 5, a0 = h(i + 330) * 6;
        for (let k = 0; k < 10; k++) {
          const a = a0 + (k / 10) * 2.4, x = Math.round(cx + Math.cos(a) * r), y = Math.round(cy + Math.sin(a) * r * 0.7);
          P(x, y, 1, 1, '#6a2e3e'); if (k % 3 === 1) P(x, y - 1, 1, 1, '#d8c8a0');
        }
      }
      const fruit = season === 'leaf-fall' ? '#2a1030' : season === 'leaf-bare' ? null : '#f4f0e6'; // flowers, then berries
      if (fruit) for (let i = 0; i < 8; i++) P(-12 + ((h(i + 340) * 24) | 0), -10 + ((h(i + 350) * 18) | 0), 2, 2, fruit);
      lumps(P, [[-10, 10, 3, 5]], DARK, h, 0);
      return 16;
    }
    case 'ferns': { // apprentices' den: a big fern clump, hollowed out inside
      lumps(P, [[16, 9, 17, 9]], ['#1a3412', '#24461a', '#2e5a1e', '#3a6c24'], h, 0.2);
      for (const [dx, k] of [[-2, 0], [8, 1], [18, 2]] as const) fronds(shift(P, dx, -3), (i) => h(i + 400 + k * 20), 11, 22);
      lumps(P, [[16, 12, 7, 4]], DARK, h, 0);
      fronds(shift(P, -4, 1), (i) => h(i + 470), 6, 12); fronds(shift(P, 22, 1), (i) => h(i + 490), 6, 12);
      return 16;
    }
    case 'stump': { // a mossy tree stump
      P(3, 8, 10, 7, '#3a2412'); P(4, 8, 8, 7, '#5a3a1e'); P(6, 9, 1, 5, '#4a2e18'); P(9, 10, 1, 4, '#4a2e18');
      P(1, 13, 3, 2, '#3a2412'); P(12, 13, 3, 2, '#3a2412');
      lumps(P, [[8, 8, 5, 2.4]], ['#3a2412', '#8a6a44', '#a8865a', '#c4a070'], h, 0);
      P(6, 8, 4, 1, '#8a6a44');
      lumps(P, [[5, 7.5, 3, 1.6], [4, 11, 1.8, 2.5]], ['#2a4a1a', '#3e6a24', '#5a8a30', '#7aaa44'], h, 0.2);
      return 14;
    }
    case 'log': { // elders' den: a fallen tree; its tangled crown at the west end shelters the den, its roots at the east end the prisoner's nest
      lumps(P, [[-8, 12, 6, 3.5]], DARK, h, 0); // the way in, under the branches
      for (let k = 0; k < 7; k++) branches(P, -6, 8, 8 + h(k + 500) * 6, 2.6, 2, (i) => h(i + k * 9 + 510), -Math.PI / 2 - 0.9 + k * 0.32, season === 'leaf-bare');
      if (season !== 'leaf-bare') for (let i = 0; i < 9; i++)
        lumps(P, [[-16 + h(i + 520) * 20, -12 + h(i + 530) * 16, 4 + h(i + 540) * 2, 3.5]], ['#1e3a14', '#2e5a1e', '#3e7228', '#5a9238'], (j) => h(j + i * 13), 0.2);
      P(-4, 1, 46, 13, '#24140a'); P(-3, 2, 44, 11, '#5a3a1e'); P(-3, 2, 44, 3, '#7a5430'); P(-3, 11, 44, 2, '#3e2612');
      for (let x = 0; x < 40; x += 5) P(x + ((h(x + 600) * 3) | 0), 6 + ((h(x + 610) * 4) | 0), 3, 1, '#3e2612'); // bark
      lumps(P, [[44, 6, 6, 10]], ['#24140a', '#4a3020', '#6a4a30', '#8a6a48'], h, 0.2); // root plate
      for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.28; P(Math.round(44 + Math.cos(a) * 8), Math.round(6 + Math.sin(a) * 11), 2, 1, '#3a2412'); }
      for (let i = 0; i < 12; i++) P(-2 + ((h(i + 620) * 42) | 0), 1 + ((h(i + 630) * 2) | 0), 1, 2, i % 2 ? '#4a8a30' : '#6aaa40'); // moss and grass in the cracks
      return 14;
    }
    case 'splitrock': { // medicine den: a big rock split down the middle, herbs tucked in the crack
      lumps(P, [[8, 13, 9, 13], [5, 22, 8, 9], [12, 22, 7, 9]], ROCK, h, 0.06);
      for (let y = 2; y < 29; y++) { const w = y < 18 ? 1 : 2 + ((y - 18) >> 2), x = 8 + (y % 4 < 2 ? 0 : 1) - (w >> 1); P(x, y, w, 1, '#141214'); }
      for (let i = 0; i < 6; i++) P(6 + ((h(i + 700) * 6) | 0), 18 + ((h(i + 710) * 9) | 0), 1, 2, i % 2 ? '#8ab040' : '#e0b030');
      return 30;
    }
    case 'pool': { // a small pool at the edge of the medicine clearing
      lumps(P, [[8, 9, 7, 4.5]], ['#3a3a36', '#2a5a7a', '#3572a6', '#6aa8d8'], h, 0);
      P(4, 8, 3, 1, '#9cc4e0');
      for (const x of [2, 13, 14]) { P(x, 2, 1, 8, '#4a6a2a'); P(x, 1, 1, 2, '#7a5a2a'); } // reeds
      return 2;
    }
    case 'gorseArch': case 'heatherArch': { // the camp entrance: a low tunnel of gorse (or heather) you walk under
      const heather = kind === 'heatherArch', w = heather ? 32 : 16; // the heather tunnel spans two tiles, west to east
      if (heather) lumps(P, [[w / 2, 1, w / 2 + 4, 6], [w / 2, -3, w / 2, 5]], ['#2a2420', '#4e3a4a', '#6a4a62', '#8a6a7a'], h, 0.35);
      else lumps(P, [[8, -4, 14, 8], [-4, 2, 6, 9], [20, 2, 6, 9]], GORSE, h, 0.3);
      for (let i = 0; i < 18; i++) P(-4 + ((h(i + 800) * (w + 8)) | 0), -8 + ((h(i + 810) * 13) | 0), 1, 1, heather ? (i % 2 ? '#9a5aa8' : '#c890d0') : i % 3 ? '#f0d030' : '#f8e870');
      return 40;
    }
    case 'tallrock': { // WindClan's Tallrock: a broad, craggy granite outcrop with a sloping flat top, wider than it is tall
      const poly: [number, number][] = [[-7, 15], [-6, 4], [-3, -3], [5, -7], [14, -5], [20, 0], [23, 9], [22, 15]];
      const inside = (x: number, y: number) => {
        let c = false;
        for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
          const [xi, yi] = poly[i]!, [xj, yj] = poly[j]!;
          if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
        }
        return c;
      };
      for (let y = -8; y < 16; y++) for (let x = -8; x < 24; x++) {
        const px = x + 0.5, py = y + 0.5;
        if (!inside(px, py)) continue;
        const edge = !inside(px - 1, py) || !inside(px + 1, py) || !inside(px, py - 1) || !inside(px, py + 1);
        const top = py < -3 + (px - 5) * 0.15 + 4; // the sloping top face catches the light
        const face = px < 6 + (py + 7) * 0.3 ? 2 : 1; // two facets down the front
        P(x, y, 1, 1, edge ? '#141418' : top ? '#74747c' : face === 2 ? '#55555c' : '#3a3a40');
      }
      for (const [x, y, w] of [[0, 6, 5], [10, 3, 6], [14, 9, 4]] as const) P(x, y, w, 1, '#26262c'); // cracks and ledges
      for (let i = 0; i < 16; i++) P(-4 + ((h(i + 900) * 24) | 0), -3 + ((h(i + 910) * 17) | 0), 1, 1, i % 2 ? '#8a8a92' : '#26262c'); // granite speckle
      lumps(P, [[-8, 13, 4, 2.5]], ['#141418', '#303036', '#4a4a52', '#6a6a74'], h, 0.1); // a loose stone at its foot
      return 14;
    }
    case 'leaderDen': gorseDen(P, h, lumps, ox, oy, 1.15); return 14;
    case 'eldersDen': gorseDen(P, h, lumps, ox, oy); return 14;
    case 'nurseryDen': { // under thick gorse, with a hawthorn's branches hanging over it
      gorseDen(P, h, lumps, ox, oy, 1.1);
      for (let k = 0; k < 4; k++) branches(P, 14, 0, 6 + h(k + 950) * 4, 1.5, 2, (i) => h(i + k * 7 + 960), -2.4 + k * 0.5);
      for (let i = 0; i < 7; i++) P(2 + ((h(i + 970) * 18) | 0), -14 + ((h(i + 980) * 10) | 0), 1, 1, season === 'leaf-fall' ? '#c8243e' : '#f4f0e8');
      return 14;
    }
    case 'apprenticesDen': gorseDen(P, h, lumps, ox, oy); lumps(P, [[16, 12, 4.5, 3.5]], ROCK, h, 0.05); return 14; // a smooth boulder holds back the roots
    case 'medicineDen': { // a sandy, scooped-out cave behind a screen of gorse
      lumps(P, [[8, 6, 11, 8]], ['#5a4a32', '#8a7650', '#a89068', '#c4ac80'], h, 0.1);
      lumps(P, [[8 + ox * 4, 9 + oy * 2, 6, 4.5]], DARK, h, 0);
      lumps(P, [[0, 8, 5, 7]], GORSE, h, 0.3);
      return 14;
    }
    case 'dirtplace': // scuffed, scraped sand behind the nursery
      for (let i = 0; i < 9; i++) { const x = ((h(i + 990) * 28) | 0), y = ((h(i + 995) * 28) | 0); P(x, y, 4, 2, '#a88a58'); P(x + 1, y + 2, 2, 1, '#8a6e44'); }
      return -20;
    case 'secretGap': // the back way into camp: just a soft shadow where the undergrowth parts, and a few bent stems
      lumps(P, [[8, 9, 6.5, 3.5]], ['#00000018', '#00000030', '#00000026', '#0000001c'], h, 0);
      for (const [x, y] of [[3, 8], [12, 9], [7, 11]] as const) { P(x, y, 1, 3, '#3e6e2c'); P(x + 1, y - 1, 2, 1, '#3e6e2c'); }
      return -20;
    case 'nest': // a warrior's nest out in the open: a ring of heather and moss
      lumps(P, [[8, 10, 6, 3]], ['#3a3020', '#5a5a32', '#6e7038', '#8a8a48'], h, 0.3);
      lumps(P, [[8, 10, 3.5, 1.6]], ['#4a3e28', '#6a7a3a', '#7a8a44', '#8a9a4e'], h, 0.2);
      return -20;
    case 'huntingStones': // smooth, low stones in the grass by the elders' den
      lumps(P, [[4, 11, 3.5, 2]], ROCK, h, 0); lumps(P, [[11, 12, 3, 1.8]], ROCK, (i) => h(i + 3), 0); lumps(P, [[8, 7, 2.5, 1.6]], ROCK, (i) => h(i + 6), 0);
      return -20;
    case 'grindingStone': // the medicine cat's wide, flat stone
      lumps(P, [[8, 11, 5.5, 2.6]], ['#4a4640', '#8a8478', '#a8a296', '#c4beb2'], h, 0);
      P(6, 10, 4, 1, '#6a8a3a');
      return -20;
  }
}
