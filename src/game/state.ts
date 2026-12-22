// The save: everything about the player and story progress. Mutated in place; saved to localStorage.
import type { HuntSkill } from './data/hunting';
import type { MapId } from './maps';
import { T } from './util';

export interface GameState {
  step: number; map: MapId; x: number; y: number; dir: number; name: string;
  lvl: number; xp: number; max: number; hp: number; str: number; agi: number; def: number;
  moves: string[]; herbs: number; trust: number; friend: number;
  flags: Record<string, number | string>;
  met: Record<string, 1>;
  /** Cats who have spoken to you: their name tags show. */
  known: Record<string, 1>;
  codex: Record<string, 1>; lore: Record<string, 1>; visited: Record<string, 1>;
  caught: number;
  /** Hunting skills learned (data/hunting.ts). */
  skills: HuntSkill[];
}

export const fresh = (): GameState => ({
  step: 0, map: 'garden', x: 8 * T + 8, y: 7 * T + 8, dir: 1, name: 'Rusty',
  lvl: 1, xp: 0, max: 30, hp: 30, str: 6, agi: 6, def: 4,
  moves: ['scratch', 'dodge'], herbs: 0, trust: 0, friend: 0,
  flags: {}, met: {}, known: {}, codex: { me: 1 }, lore: {}, visited: {}, caught: 0, skills: [],
});

/** The live game. Import it anywhere; never reassign it (use reset). */
export const S: GameState = fresh();
export const reset = (n: GameState) => { Object.assign(S, fresh(), n); };

// Key kept from the first single-file version, so old saves still load.
const KEY = 'pathOfFire.v1';
export const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* storage unavailable */ } };
export const load = (): GameState | null => {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    return v && typeof v.step === 'number' ? { ...fresh(), ...v } : null;
  } catch { return null; }
};
export const wipe = () => { try { localStorage.removeItem(KEY); } catch { /* ignore */ } };
