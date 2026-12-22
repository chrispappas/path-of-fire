// Story progress: dialogue helpers, learning, XP, objectives and the guide arrow's target.
import { CATS } from './data/cats';
import type { Size } from './sprites';
import { LORE } from './data/lore';
import { MOVES } from './data/combat';
import { HUNT_SKILLS } from './data/hunting';
import { S, save } from './state';
import { SEASON_NAME } from './seasons';
import { at, chapterOf, here, seasonOf, type Spot } from './story/steps';
import { camFocus, exitToward, npcList, syncPrey } from './world';
import { store } from '../ui/store';

/** Display name: the player's changes with the story, Graypaw's after the ceremony. */
const BIG = new Set(['bone', 'tigerclaw', 'lionheart', 'whitestorm', 'clawface', 'brokenstar', 'crookedstar']);
/** How big a cat is at this point in the story: kits grow into apprentices, apprentices into warriors. */
export function catSize(id: string): Size {
  const s = S.step;
  if (id === 'me') return s < 70 ? 'app' : 'adult';
  if (id === 'cloudkit') return s < 310 ? 'kit' : 'app';
  if (id === 'graypaw') return S.flags.graystripe ? 'adult' : 'app';
  if (id === 'sandpaw' || id === 'dustpaw') return s < 100 ? 'app' : 'adult';
  if (id === 'cinderpaw') return s < 330 ? 'app' : 'adult';
  if (id === 'ravenpaw' || id === 'brackenpaw') return 'app';
  return BIG.has(id) ? 'big' : 'adult';
}

export function catName(id: string): string {
  if (id === 'me') return S.name;
  if (id === 'graypaw' && S.flags.graystripe) return 'Graystripe';
  // Book 2: Sandpaw and Dustpaw have earned their warrior names.
  if (S.step >= 100 && id === 'sandpaw') return 'Sandstorm';
  if (S.step >= 100 && id === 'dustpaw') return 'Dustpelt';
  if (S.step >= 310 && id === 'cloudkit') return 'Cloudpaw';
  if (S.step >= 330 && id === 'cinderpaw') return 'Cinderpelt';
  if (S.step >= 340 && id === 'tigerclaw') return 'Tigerstar';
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
export async function say(id: string | null, text: string, stranger?: string) {
  if (id && id !== 'me' && !(stranger && !knows(id))) {
    S.known[id] = 1;
    learn(id);
    // Look at the speaker if they're standing on this map; otherwise keep the current view.
    const n = npcList().find((c) => c.id === id);
    if (n) camFocus.at = { x: n.x, y: n.y };
  }
  await store.ask({ who: id, text, name: stranger && id && !knows(id) ? stranger : undefined });
}
export const narr = (text: string) => say(null, text);
export const choose = (choices: string[], who: string | null = 'me') => store.ask({ who, text: who === 'me' ? 'What do you say?' : '', choices });

/** A question menu: ask about as many topics as you like, in any order. Each topic goes away once asked; the last
 *  choice, `leave`, always moves the conversation on. */
export async function questions(topics: [string, () => Promise<unknown>][], leave: string) {
  const left = [...topics];
  while (left.length) {
    const i = await choose([...left.map(([q]) => q), leave]);
    if (i >= left.length) return;
    const [, answer] = left.splice(i, 1)[0]!;
    await answer();
  }
}

export async function learnMove(m: string) {
  if (S.moves.includes(m)) return;
  S.moves.push(m);
  await narr(`You learned a new battle move: ${MOVES[m]!.n}! (${MOVES[m]!.d})`);
}
/** The next hunting skill you're ready for, if any. Lessons start once you train as an apprentice. */
export const nextSkill = () => (S.step >= 20 ? HUNT_SKILLS.find((k) => S.lvl >= k.lvl && !S.skills.includes(k.id)) : undefined);
/** Learn it, at the start of a hunt so you can try it at once. One a hunt, so an older save catches up gently. */
export async function learnSkill() {
  const k = nextSkill();
  if (!k) return;
  S.skills.push(k.id);
  await narr(`As you drop into a crouch, you remember something ${catName(k.from)} told you: “${k.lesson}”`);
  await narr(`You learned a new hunting skill: ${k.n}! ${k.d}`);
}
export async function gainXP(n: number) {
  S.xp += n;
  while (S.xp >= S.lvl * 20) {
    S.xp -= S.lvl * 20; S.lvl++; S.max += 6; S.str++; S.agi++; S.def++; S.hp = S.max;
    await narr(`Level up! You are now level ${S.lvl}. You feel stronger, faster and tougher.`);
    if (S.step >= 20 && HUNT_SKILLS.some((k) => k.lvl === S.lvl)) await narr('You feel ready for a new hunting skill. Stalk some prey to try it.');
  }
}

export function setStep(n: number) {
  const was = seasonOf();
  S.step = n; syncPrey(); save(); store.emit();
  if (seasonOf() !== was) flash(SEASON_NAME[seasonOf()] + ' has come to the forest');
}

export const chapter = () => chapterOf();

export const PLACES = ['sandy', 'snake', 'sunning', 'tallpines', 'fourtrees'];

/** The HUD goal text for the current step. */
export function objective(): string {
  const g = here().goal;
  return typeof g === 'function' ? g() : g;
}

/** Where the current goal is, on whichever map. */
export const goal = () => here().target?.() ?? null;

/** The goal if it is on this map, otherwise the exit that leads toward it. */
export function goalHere(): Spot | null {
  const g = goal();
  if (!g || g.map === S.map) return g;
  const e = exitToward(S.map, g.map);
  return e ? at(S.map, e.mark[0], e.mark[1]) : null;
}
