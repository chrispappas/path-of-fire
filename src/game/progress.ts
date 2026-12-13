// Story progress: dialogue helpers, learning, XP, objectives and the guide arrow's target.
import { CATS } from './data/cats';
import { LORE } from './data/lore';
import { MOVES } from './data/combat';
import type { MapId } from './maps';
import { S, save } from './state';
import { T } from './util';
import { MARKERS, camFocus, npcList, syncPrey, world } from './world';
import { store } from '../ui/store';

/** Display name: the player's changes with the story, Graypaw's after the ceremony. */
export function catName(id: string): string {
  if (id === 'me') return S.name;
  if (id === 'graypaw' && S.flags.graystripe) return 'Graystripe';
  // Book 2: Sandpaw and Dustpaw have earned their warrior names.
  if (S.step >= 100 && id === 'sandpaw') return 'Sandstorm';
  if (S.step >= 100 && id === 'dustpaw') return 'Dustpelt';
  return CATS[id]?.n ?? id;
}

/** Has this cat spoken to you yet? (Older saves only recorded lore-book cats, so count those too.) */
export const knows = (id: string) => !!(S.known[id] || S.codex[id]);

export const flash = (t: string) => store.flash(t);
export function learn(id: string) {
  if (!S.codex[id] && CATS[id]?.d) { S.codex[id] = 1; flash('Lore: ' + CATS[id]!.n); }
}
export function learnLore(id: string) {
  if (!S.lore[id]) { S.lore[id] = 1; flash('Lore: ' + LORE[id]![0]); }
}

/** A cat speaks (id), the player speaks ('me'), or narration (null). Meeting a cat adds it to the lore book. */
export async function say(id: string | null, text: string) {
  if (id && id !== 'me') {
    S.known[id] = 1;
    learn(id);
    // Look at the speaker if they're standing on this map; otherwise keep the current view.
    const n = npcList().find((c) => c.id === id);
    if (n) camFocus.at = { x: n.x, y: n.y };
  }
  await store.ask({ who: id, text });
}
export const narr = (text: string) => say(null, text);
export const choose = (choices: string[], who: string | null = 'me') => store.ask({ who, text: who === 'me' ? 'What do you say?' : '', choices });

export async function learnMove(m: string) {
  if (S.moves.includes(m)) return;
  S.moves.push(m);
  await narr(`You learned a new battle move: ${MOVES[m]!.n}! (${MOVES[m]!.d})`);
}
export async function gainXP(n: number) {
  S.xp += n;
  while (S.xp >= S.lvl * 20) {
    S.xp -= S.lvl * 20; S.lvl++; S.max += 6; S.str++; S.agi++; S.def++; S.hp = S.max;
    await narr(`Level up! You are now level ${S.lvl}. You feel stronger, faster and tougher.`);
  }
}

export function setStep(n: number) { S.step = n; syncPrey(); save(); store.emit(); }

export function chapter(): string {
  const s = S.step;
  return s < 10 ? '1 · The kittypet' : s < 20 ? '2 · A new name' : s < 30 ? '3 · The territory' : s < 40 ? '4 · The prisoner'
    : s < 50 ? '5 · Secrets' : s < 70 ? '6 · Fire will save the Clan' : s < 100 ? 'The end of the beginning'
    : s < 110 ? 'B2 · 1 · New apprentices' : 'B2 · 2 · Bringing WindClan home';
}

export const PLACES = ['sandy', 'snake', 'sunning', 'tallpines', 'fourtrees'];

export function objective(): string {
  const f = S.flags;
  switch (S.step) {
    case 0: return 'Talk to Smudge in the garden';
    case 1: return 'Slip through the gap in the fence';
    case 2: return 'Catch a mouse in the woods';
    case 10: return 'Clan meeting';
    case 11: return `Meet your Clanmates (${Object.keys(S.met).length}/5)`;
    case 12: return 'Ask Lionheart about the territory';
    case 20: return 'Explore: ' + PLACES.filter((p) => !S.visited[p]).map((p) => LORE[p]![0]).join(', ');
    case 21: return 'Return to camp and find Ravenpaw';
    case 30: return S.caught < 3 ? `Hunt for the elders (${S.caught}/3)` : 'Take the fresh-kill to the elders';
    case 31: return 'Check the strange scent at Tallpines';
    case 32: return ['Care for Yellowfang:', f.ygHerbs ? '' : 'herbs from Spottedleaf', f.ygPrey ? '' : 'catch her some prey', f.ygHerbs && f.ygPrey ? 'talk to her' : ''].filter(Boolean).join(' ');
    case 40: return 'Talk to Graypaw';
    case 41: return 'Lead Ravenpaw to Fourtrees';
    case 42: return 'Return to camp';
    case 50: return 'Track Yellowfang to the ShadowClan border';
    case 70: return 'Talk to Bluestar';
    case 100: return 'Clan meeting: talk to Bluestar';
    case 101: return 'Take Cinderpaw to Sandy Hollow';
    case 102: return 'Show Cinderpaw how to hunt';
    case 103: return 'Report to Bluestar';
    case 110: return 'To be continued: chapter 2 is on its way';
    default: return '';
  }
}

interface Spot { map: MapId; x: number; y: number }
const at = (map: MapId, x: number, y: number): Spot => ({ map, x: x * T + 8, y: y * T + 8 });
const nearestPrey = (): Spot | null => {
  let b = null as (typeof world.prey)[number] | null;
  for (const p of world.prey) if (!b || Math.hypot(p.x - S.x, p.y - S.y) < Math.hypot(b.x - S.x, b.y - S.y)) b = p;
  return b && { map: b.map, x: b.x, y: b.y };
};

/** Where the current goal is, on whichever map. */
export function goal(): Spot | null {
  const f = S.flags;
  switch (S.step) {
    case 0: return at('garden', 10, 16);
    case 1: return at('garden', 14, 11);
    case 2: return nearestPrey();
    case 12: return at('camp', 11, 8);
    case 20: {
      const left = MARKERS.forest.filter((m) => PLACES.includes(m.id) && !S.visited[m.id]);
      left.sort((a, b) => Math.hypot(a.x * T - S.x, a.y * T - S.y) - Math.hypot(b.x * T - S.x, b.y * T - S.y));
      return left[0] ? at('forest', left[0].x, left[0].y) : null;
    }
    case 21: return at('camp', 12, 15);
    case 30: if (S.caught >= 3) return at('camp', 6, 9); return (S.map === 'forest' && nearestPrey()) || at('forest', 30, 30);
    case 31: return at('forest', 13, 37);
    case 32:
      if (!f.ygHerbs) return at('camp', 24, 11);
      if (!f.ygPrey) return (S.map === 'forest' && nearestPrey()) || at('forest', 30, 30);
      return at('camp', 25, 13);
    case 40: return at('camp', 10, 13);
    case 41: return at('forest', 36, 8);
    case 42: return at('camp', 15, 15);
    case 50: return at('forest', 20, 42);
    case 70: case 100: case 103: return at('camp', 15, 6);
    case 101: return at('forest', 30, 34);
    case 102: return (S.map === 'forest' && nearestPrey()) || at('forest', 30, 34);
    default: return null;
  }
}

/** Exit tile on each map toward each other map. */
const LINKS: Record<MapId, Partial<Record<MapId, [number, number]>>> = {
  garden: { forest: [33, 11], camp: [33, 11] },
  forest: { garden: [0, 20], camp: [32, 21] },
  camp: { forest: [15, 21], garden: [15, 21] },
};
/** The goal if it is on this map, otherwise the exit that leads toward it. */
export function goalHere(): Spot | null {
  const g = goal();
  if (!g || g.map === S.map) return g;
  const l = LINKS[S.map][g.map];
  return l ? at(S.map, l[0], l[1]) : null;
}
