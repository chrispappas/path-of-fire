// Dev-only toolbar (npm run dev): step back and forth through the story, or jump a chapter at a time.
import { eng, fadeTo } from '../game/engine';
import { goal, setStep } from '../game/progress';
import { chapterOf, stepIds } from '../game/story/steps';
import { S, fresh, reset, save } from '../game/state';
import { camFocus, scripted } from '../game/world';
import type { MapId } from '../game/maps';
import { tp } from '../game/util';
import { store, useStore } from './store';

/** Every story step, in order (see CLAUDE.md). */
const STEPS = stepIds();
/** Where to put the player after a jump, if the goal doesn't say. */
const SPAWN: Record<MapId, [number, number]> = { garden: [4, 7], forest: [32, 25], camp: [15, 18], moor: [2, 17], highstones: [12, 27] };
/** Chapter number across all books (1, 2, …), from the step tables. */
const CHAPTERS = [...new Set(STEPS.map((s) => chapterOf(s)))];
const chapterNo = (s: number) => CHAPTERS.indexOf(chapterOf(s)) + 1;

/** What the save looked like when each step began, so paging back puts knowledge, flags and cats back as they were. */
const SNAP = new Map<number, string>();
store.subscribe(() => { if (store.screen === 'play' && !SNAP.has(S.step)) SNAP.set(S.step, JSON.stringify(S)); });

async function jump(to: number) {
  if (eng.jumping) return;
  eng.jumping = true;
  // Skipping mid-scene: drop whatever dialog, battle or hunt is open. The scene that was waiting on it is abandoned.
  store.abandon();
  scripted.clear(); camFocus.at = null; eng.playerPose = 'stand'; eng.busy = false;
  const back = to < S.step, snap = SNAP.get(to);
  if (back) {
    // Forget everything learned after that step: restore the save from when it began, or start over from scratch.
    reset(snap ? JSON.parse(snap) : { ...fresh(), lvl: S.lvl, max: S.max, str: S.str, agi: S.agi, def: S.def });
    for (const k of [...SNAP.keys()]) if (k > to) SNAP.delete(k);
  }
  // Things the story sets along the way that later steps rely on.
  S.name = to >= 80 ? 'Fireheart' : to >= 10 ? 'Firepaw' : 'Rusty';
  if (to >= 80) S.flags.graystripe = 1; else delete S.flags.graystripe;
  delete S.flags.vigil; delete S.flags.ghost;
  S.step = to;
  const g = goal(), map: MapId = g?.map ?? (to < 10 ? 'garden' : 'camp');
  await fadeTo(map, ...tp(...SPAWN[map]));
  setStep(to);
  save(); store.emit();
  eng.jumping = false;
}

export function DevBar() {
  useStore();
  if (store.screen !== 'play') return null;
  const i = Math.max(0, STEPS.findIndex((s) => s >= S.step));
  const ch = chapterNo(S.step);
  const firstOf = (c: number) => STEPS.find((s) => chapterNo(s) === c);
  const off = !!eng.jumping;
  return (
    <div class="devbar" title="Dev only: jump through the story">
      <button disabled={off || ch <= 1} onClick={() => jump(firstOf(ch - 1)!)}>⏮</button>
      <button disabled={off || i <= 0} onClick={() => jump(STEPS[i - 1]!)}>◀</button>
      <span>step {S.step} · ch {ch}</span>
      <button disabled={off || i >= STEPS.length - 1} onClick={() => jump(STEPS[i + 1]!)}>▶</button>
      <button disabled={off || ch >= CHAPTERS.length} onClick={() => jump(firstOf(ch + 1)!)}>⏭</button>
    </div>
  );
}
