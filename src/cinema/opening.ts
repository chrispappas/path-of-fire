// The opening: dusk over the forest, then down past the Highrock and the resting Clan to Firepaw, and the title.
// One long shot. A pixelvid video (see node_modules/pixelvid/skills/pixelvid/SKILL.md): every frame comes from `t` alone.
import { animation, clamp, every, noise, rect, type Ctx, type Sound } from 'pixelvid';
import { bigCat, type BigPose, type Look } from './cats';
import { DEPTH, W, canopy, ferns, hollow, shadow, sky, woods } from './camp';
import { TITLE_SECONDS, drawTitle, lands } from './lettering';
import type { Sheet } from './raster';

const H = 180, TOP = -40, END = DEPTH - H;
const BPM = 76, STEP = 30 / BPM;
/** The camera's move, and when the title begins: on the tune's change to a major key. */
const PAN = 1.4, REST = 11.2, TITLE = 32 * STEP, SECONDS = 50 * STEP;
const NIGHT = 0x0c0a20;

/** Who's resting where: colours, pose, feet, size, facing left, and head size for kits. Further back comes first. */
type Spot = [pal: string, pose: BigPose, x: number, y: number, scale: number, left?: boolean, head?: number];
const CLAN: Spot[] = [
  ['bluestar', 'sit', 158, 206, 0.36],
  ['spottedleaf', 'loaf', 78, 288, 0.36], ['whitestorm', 'sit', 246, 293, 0.42, true],
  ['lionheart', 'sit', 106, 303, 0.43], ['tigerclaw', 'sphinx', 212, 309, 0.5, true],
  ['elder', 'loaf', 34, 320, 0.45, true], ['longtail', 'groom', 158, 330, 0.46, true], ['oneeye', 'side', 92, 340, 0.47],
  ['frostfur', 'side', 272, 331, 0.5, true], ['cinderpaw', 'sit', 215, 340, 0.26, false, 1.3], ['brackenpaw', 'loaf', 234, 346, 0.27, true, 1.3],
  ['halftail', 'sit', 48, 370, 0.5], ['dustpaw', 'sphinx', 98, 392, 0.6], ['sandpaw', 'sit', 254, 406, 0.6, true],
  ['graypaw', 'sphinx', 62, 474, 0.78], ['ravenpaw', 'sit', 266, 476, 0.68, true],
];
const SHADOW: Record<BigPose, number> = { sit: 38, groom: 38, front: 40, sphinx: 62, loaf: 46, side: 60, stand: 46 };

/** What a cat is doing at `t`: blinks, tail flicks, ear turns, or licking a paw. Each keeps its own time. */
function look(i: number, pose: BigPose, t: number): Look {
  const beat = (every: number, long: number, n: number) => (t + noise(i * 7 + n) * every) % every < long;
  if (pose === 'groom') return { lick: (t * 2.6) % 6 < 4 ? Math.floor(t * 5.2) % 2 : 0 };
  return { shut: beat(3.4 + noise(i) * 2, 0.16, 1), tail: beat(2.8 + noise(i + 50) * 2, 0.7, 2) ? 1 : 0, ear: beat(4.6 + noise(i + 90) * 3, 0.22, 3) };
}

let set: { sky: Sheet; woods: Sheet; hollow: Sheet; canopy: [Sheet, Sheet]; ferns: Sheet } | undefined;
function paint() {
  const floor = hollow();
  for (const [pal, pose, x, y, scale] of CLAN) if (pal !== 'bluestar') shadow(floor, x, y, SHADOW[pose] * scale);
  shadow(floor, 160, 504, 42);
  // Draw every pose now, while the screen is still black, so nothing stutters later.
  for (const [pal, pose, , , scale, left, head] of CLAN)
    for (const l of pose === 'groom' ? [{ lick: 0 }, { lick: 1 }] : [0, 1].flatMap((tail) => [{ tail, shut: false, ear: false }, { tail, shut: true, ear: false }])) bigCat(pal, pose, scale, left, l, head);
  return { sky: sky(), woods: woods(), hollow: floor, canopy: canopy(), ferns: ferns() };
}

/** 0 to 1, gently away and gently to rest. */
const glide = (t: number) => { const k = clamp((t - PAN) / (REST - PAN)); return k * k * k * (k * (k * 6 - 15) + 10); };

function draw(ctx: Ctx, t: number) {
  const s = (set ??= paint()), k = glide(t), cam = Math.round(TOP + k * (END - TOP)), down = cam - TOP;
  /** Opens out of the dark; later the Clan falls into shadow behind the title. */
  const open = 1 - clamp(t / 1.6), dim = Math.max(open, clamp((t - TITLE + 0.9) / 1.4) * 0.68), near = Math.max(open, clamp((t - TITLE + 0.9) / 1.4) * 0.25);
  rect(ctx, '#0c0a20', 0, 0, W, H);
  // Far layers slide more slowly than the ground. All of them line up as the Highrock passes.
  const skyY = Math.round(-down * 0.4);
  if (cam < 260) {
    s.sky.draw(ctx, 0, skyY, H, open, NIGHT);
    for (let i = 0; i < 90; i++) {
      const x = noise(i) * W, y = noise(i + 200) ** 1.4 * 120 + skyY, glow = Math.sin(t * (1 + noise(i + 400) * 2) + i);
      if (glow > -0.5 && y > 0 && t > 0.5 + noise(i + 500) && Math.hypot(x - 236, y - 46 - skyY) > 22) rect(ctx, glow > 0.6 ? '#ffffff' : i % 3 ? '#a8a4d0' : '#e8c8b0', x, y, 1, 1);
    }
    s.woods.draw(ctx, 0, Math.round(32 - down * 0.8), H, open, NIGHT);
  }
  s.hollow.draw(ctx, 0, -cam, H, dim, NIGHT);
  CLAN.forEach(([pal, pose, x, y, scale, left, head], i) => {
    if (y - cam < -4 || y - cam > H + 100) return;
    bigCat(pal, pose, scale, left, look(i, pose, t), head).draw(ctx, x, y - cam, H, y > 440 ? near : dim, NIGHT);
  });

  // Fireflies drift over the clearing.
  for (let i = 0; i < 26; i++) {
    const x = noise(i + 700) * W + Math.sin(t * 0.5 + i * 2) * 14, y = 262 + noise(i + 750) * 230 + Math.sin(t * 0.8 + i) * 8 - cam, glow = Math.sin(t * 1.7 + i * 1.9);
    if (glow > 0.1) rect(ctx, glow > 0.65 ? '#ffe68a' : '#b08a4a', x, y, 1, 1);
  }

  // Firepaw is nearer than the Clan, so he rises faster as the camera comes down.
  const rise = Math.round((END - cam) * 0.35), blink = [REST + 0.5, REST + 0.78, TITLE + 3.4].some((at) => t >= at && t < at + 0.15);
  if (504 - cam + rise < H + 130)
    bigCat('rusty', 'front', 0.94, false, { shut: blink, ear: t > TITLE - 0.5 && t < TITLE - 0.22, tail: (t + 0.6) % 3.1 < 0.8 ? 1 : 0 }, 1.07).draw(ctx, 160, 504 - cam + rise, H, open, NIGHT);

  s.canopy.forEach((half, i) => half.draw(ctx, Math.round(down * (i ? 0.2 : -0.2)), Math.round(-down * 1.4), H, open, NIGHT));
  s.ferns.draw(ctx, Math.round(Math.sin(t * 0.9)), H - 84 + Math.round((END - cam) * 0.7), H, open, NIGHT);

  drawTitle(ctx, t - TITLE, 8, 5, H);
  // A few embers keep rising once it's lit.
  for (let i = 0; i < 22; i++) {
    const age = t - TITLE - 1 - noise(i + 60) * 2, life = (age * (0.25 + noise(i + 20) * 0.2)) % 1;
    if (age > 0) rect(ctx, life < 0.4 ? '#ffc050' : life < 0.75 ? '#e06a20' : '#80301a', noise(i + 800) * W + Math.sin(age * 2 + i) * 6, 70 - life * 70, 1, 1);
  }
}

// Sounds.
const wind: Sound = (s, at) => s.hiss(at, { freq: 420, to: 700, seconds: 5, attack: 2.2, volume: 0.1, focus: 1.5 });
const cricket: Sound = (s, at) => { for (let i = 0; i < 3; i++) s.tone(at + i * 0.07, { freq: 3900, seconds: 0.05, volume: 0.025, wave: 'sine' }); };
const ember: Sound = (s, at) => s.hiss(at, { freq: 700, to: 3200, seconds: 1.3, attack: 0.9, volume: 0.16, flutter: 26 });
const thud: Sound = (s, at) => { s.tone(at, { freq: 130, to: 48, seconds: 0.22, volume: 0.26, wave: 'triangle' }); s.hiss(at, { freq: 900, seconds: 0.07, volume: 0.1 }); };
const shine: Sound = (s, at) => [1175, 1480, 1760, 2349].forEach((freq, i) => s.tone(at + i * 0.07, { freq, seconds: 0.7, volume: 0.06, wave: 'sine' }));

export default animation({
  width: W, height: H, thumbnail: TITLE + TITLE_SECONDS + 1.5, ink: '#0c0a20',
  scenes: [{
    seconds: SECONDS,
    draw,
    sounds: [
      ...every(4, 0, 13, { sound: wind }),
      ...every(1.7, 0.8, 12, { sound: cricket }),
      { at: TITLE, sound: ember },
      ...[20, 55, 92, 128, 172, 210, 235, 280].map((x) => ({ at: TITLE + lands(x) + 0.2, sound: thud })),
      { at: TITLE + 3.2, sound: shine },
    ],
  }],
  // D minor while we look over the camp, D major for the title.
  music: {
    bpm: BPM, wave: 'triangle',
    lead: '. . . . D5 - - A4 - - F4 - G4 - A4 - D5 - - E5 F5 - - E5 - C5 - A4 - - - - D5 - A4 D5 F#5 - - G5 A5 - - - F#5 - D5 - - -',
    bass: 'D3 - - - D3 - - - F2 - - - C3 - - - A#2 - - - F2 - - - C3 - - - A2 - - - D2 - D3 - A2 - - - G2 - - - D3 - D2 - - -',
    drums: '. . . . . . . . . . . . . . . . . . . . . . . . . . . . . . k k k . . h k . . h k . . . k . . . . .',
  },
});
