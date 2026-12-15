// The story as data: one entry per step (S.step) saying everything that is special about it.
// Engine, world, talk and scene code ask `here()` instead of testing step numbers.
// Each book (or chapter) file exports a table; add a new chapter by adding a table to BOOKS below.
import type { MapId } from '../maps';
import type { Season } from '../seasons';
import type { FireLevel } from '../fire';
import type { NpcDef } from '../world';
import { S } from '../state';
import { T } from '../util';
import { world } from '../world';
import { BOOK1 } from './book1';
import { B2CH1 } from './book2/ch1';
import { B2CH2 } from './book2/ch2';
import { B2CH3 } from './book2/ch3';
import { B2CH4 } from './book2/ch4';
import { B2CH5 } from './book2/ch5';
import { B2CH6 } from './book2/ch6';
import { B3CH1 } from './book3/ch1';
import { B3CH2 } from './book3/ch2';
import { B3CH3 } from './book3/ch3';
import { B3CH4 } from './book3/ch4';
import { B3CH5 } from './book3/ch5';
import { B4CH1 } from './book4/ch1';
import { B4CH2, B4CH3, B4CH4, B4CH5 } from './book4/rest';
import { BOOK5 } from './book5';
import { BOOK6 } from './book6';

export interface Spot { map: MapId; x: number; y: number }
type Run = () => Promise<unknown>;

export interface Step {
  /** Set on the first step of a chapter; later steps inherit it. 'B2 · 1 · New apprentices'. */
  chapter?: string;
  /** The season from this step on, until a later step changes it. */
  season?: Season;
  /** HUD goal text. */
  goal: string | (() => string);
  /** Where the guide paw/arrow points. */
  target?: () => Spot | null;
  /** How much prey to keep on a map. */
  prey?: (map: MapId) => number;
  /** Play the hunting tutorial for prey caught at this step. */
  tutorialHunt?: boolean;
  /** What happens when you catch prey (its name); otherwise a generic line. */
  caught?: (name: string) => Promise<unknown>;
  /** Cats that walk behind you: [cat id, how far back along your trail]. */
  followers?: (map: MapId) => [string, number][];
  /** Darkness over the map, 0–1. */
  night?: number | (() => number);
  /** Cats who appear at this step only (a patrol, a cat waiting somewhere). They replace that cat's usual spot on the same map. `far`: out of reach on purpose (across the river). */
  cats?: (Omit<NpcDef, 'when'> & { when?: () => boolean; far?: boolean })[];
  /** Cats missing from their usual spots at this step (e.g. Graystripe off at the river). Their `cats` scene spots still show. */
  away?: string[];
  /** Things drawn on the ground at this step (tile x, y), e.g. a hole in the river ice. */
  marks?: { map: MapId; x: number; y: number; kind: 'icehole'; when?: () => boolean }[];
  /** Cats that sit still at a given tile at this step, instead of their usual spot. */
  sit?: Record<string, [number, number]>;
  /** The forest fire on each map at this step (fire.ts). */
  fire?: Partial<Record<MapId, FireLevel>>;
  /** Camp cats stand on edge (stand/arch/sit only). */
  tense?: boolean;
  /** Maps you can't leave yet, with the message shown. */
  stay?: Partial<Record<MapId, string>>;
  /** Step-only lines or scenes when you talk to a cat. Cats not listed use their usual lines (talk.ts). */
  talk?: Record<string, Run>;
  /** After any talk at this step (e.g. counting cats met). */
  afterTalk?: (id: string) => Promise<unknown>;
  /** Reaching a named place (world MARKERS id). */
  places?: Record<string, Run>;
  /** Arriving on a map. */
  enter?: Partial<Record<MapId, Run>>;
  /** Loading a save at this step: put things right before play (e.g. restart a scene). */
  resume?: () => void;
}

export type StepTable = Record<number, Step>;

// Every book and chapter, in story order.
const books = () => [BOOK1, B2CH1, B2CH2, B2CH3, B2CH4, B2CH5, B2CH6, B3CH1, B3CH2, B3CH3, B3CH4, B3CH5, B4CH1, B4CH2, B4CH3, B4CH4, B4CH5, BOOK5, BOOK6];
let table: StepTable | null = null;
// Built on first use (not at import), so book files can import scene and progress code freely.
const all = () => (table ??= Object.assign({}, ...books().map((b) => b())) as StepTable);

/** Every step number, in order. */
export const stepIds = () => Object.keys(all()).map(Number).sort((a, b) => a - b);
const NONE: Step = { goal: '' };
/** The definition of a step (the current one by default). */
export const here = (n = S.step): Step => all()[n] ?? NONE;
/** The chapter a step belongs to: the nearest earlier step that names one. */
export function chapterOf(n = S.step): string {
  for (const id of stepIds().reverse()) if (id <= n && all()[id]!.chapter) return all()[id]!.chapter!;
  return '';
}
/** The season at a step: the nearest earlier step that sets one. */
export function seasonOf(n = S.step): Season {
  for (const id of stepIds().reverse()) if (id <= n && all()[id]!.season) return all()[id]!.season!;
  return 'greenleaf';
}

/* helpers for step tables */
export const at = (map: MapId, x: number, y: number): Spot => ({ map, x: x * T + 8, y: y * T + 8 });
export const nearestPrey = (): Spot | null => {
  let b = null as (typeof world.prey)[number] | null;
  for (const p of world.prey) if (!b || Math.hypot(p.x - S.x, p.y - S.y) < Math.hypot(b.x - S.x, b.y - S.y)) b = p;
  return b && { map: b.map, x: b.x, y: b.y };
};
/** Point at the nearest prey when you're on the hunting map, or at a hunting spot (tile x, y) on that map when you're elsewhere. */
export const huntTarget = (x: number, y: number, map: MapId = 'forest') => () => (S.map === map && nearestPrey()) || at(map, x, y);
