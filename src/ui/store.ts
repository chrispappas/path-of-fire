// UI state. Game code mutates S and the sessions below, then calls emit() so Preact re-renders.
// Story code waits on promises (ask, battle, hunt) that the UI resolves when the player acts.
import { useEffect, useReducer } from 'preact/hooks';
import type { BattleSession } from '../game/battle';
import type { HuntSession } from '../game/hunt';

export type MenuTab = 'cats' | 'lore' | 'stats' | 'settings' | 'end';
/** A line of dialogue (no choices) or a question (choices). who: cat id, 'me', or null for narration. */
export interface Dialog { who: string | null; text: string; choices?: string[]; /** Shown instead of the cat's name before you've met it. */ name?: string }

/** Cutscenes the story can play (src/ui/Interlude.tsx). */
export type InterludeName = 'ember';

class Store {
  screen: 'title' | 'play' = 'title';
  dialog: Dialog | null = null;
  battle: BattleSession | null = null;
  hunt: HuntSession | null = null;
  interlude: InterludeName | null = null;
  menu: MenuTab | null = null;
  banner: string | null = null;
  fading = false;
  /** Tests: answer every dialog, battle and hunt instantly. */
  auto = false;
  autoChoice: (choices: string[]) => number = () => 0;
  transcript: string[] = [];
  private answerFn: ((i: number) => void) | null = null;
  private playedFn: (() => void) | null = null;
  private subs = new Set<() => void>();
  private bannerTimer: ReturnType<typeof setTimeout> | undefined;

  subscribe(f: () => void): () => void { this.subs.add(f); return () => { this.subs.delete(f); }; }
  emit(): void { for (const f of this.subs) f(); }
  set(patch: Partial<Pick<Store, 'screen' | 'menu' | 'battle' | 'hunt' | 'fading'>>): void {
    Object.assign(this, patch);
    this.emit();
  }

  flash(text: string): void {
    this.banner = text;
    clearTimeout(this.bannerTimer);
    this.bannerTimer = setTimeout(() => { this.banner = null; this.emit(); }, 2200);
    this.emit();
  }

  /** Show a dialog and wait for the player: resolves with the chosen index (0 for plain lines). */
  ask(d: Dialog): Promise<number> {
    if (this.auto) {
      const i = d.choices ? this.autoChoice(d.choices) : 0;
      this.transcript.push(d.choices ? `? ${d.choices[i]}` : `${d.who ?? '~'}: ${d.text}`);
      return Promise.resolve(i);
    }
    return new Promise((res) => {
      this.dialog = d;
      this.answerFn = res;
      this.emit();
    });
  }
  /** Play a cutscene and wait until it ends or is skipped. */
  play(name: InterludeName): Promise<void> {
    if (this.auto) { this.transcript.push(`* ${name}`); return Promise.resolve(); }
    return new Promise((res) => { this.interlude = name; this.playedFn = res; this.emit(); });
  }
  played(): void {
    const f = this.playedFn;
    this.playedFn = null;
    this.interlude = null;
    this.emit();
    f?.();
  }
  /** Dev toolbar: close any open dialog, cutscene, battle or hunt without answering it. */
  abandon(): void {
    this.answerFn = null;
    this.playedFn = null;
    Object.assign(this, { dialog: null, interlude: null, battle: null, hunt: null, menu: null, fading: false });
    this.emit();
  }
  answer(i = 0): void {
    const f = this.answerFn;
    this.answerFn = null;
    this.dialog = null;
    this.emit();
    f?.(i);
  }
}

export const store = new Store();

export function useStore(): void {
  const [, bump] = useReducer((x: number) => x + 1, 0);
  useEffect(() => store.subscribe(() => bump(0)), []);
}
