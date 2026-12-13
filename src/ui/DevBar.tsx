// Dev-only toolbar (npm run dev): step back and forth through the story, or jump a chapter at a time.
import { eng, fadeTo } from '../game/engine';
import { goal, setStep } from '../game/progress';
import { S, save } from '../game/state';
import type { MapId } from '../game/maps';
import { tp } from '../game/util';
import { store, useStore } from './store';

/** Every story step, in order (see CLAUDE.md). */
const STEPS = [0, 1, 2, 10, 11, 12, 20, 21, 30, 31, 32, 40, 41, 42, 50, 60, 70, 80, 100, 101, 102, 103, 110];
/** Where to put the player after a jump, if the goal doesn't say. */
const SPAWN: Record<MapId, [number, number]> = { garden: [4, 7], forest: [32, 25], camp: [15, 18] };
const chapterOf = (s: number) => (s < 10 ? 1 : s < 20 ? 2 : s < 30 ? 3 : s < 40 ? 4 : s < 50 ? 5 : s < 70 ? 6 : s < 100 ? 7 : s < 110 ? 8 : 9);

async function jump(to: number) {
  if (eng.busy || store.dialog || store.battle || store.hunt) return;
  // Things the story sets along the way that later steps rely on.
  S.name = to >= 80 ? 'Fireheart' : to >= 10 ? 'Firepaw' : 'Rusty';
  if (to >= 80) S.flags.graystripe = 1; else delete S.flags.graystripe;
  delete S.flags.vigil; delete S.flags.ghost;
  S.step = to;
  const g = goal(), map: MapId = g?.map ?? (to < 10 ? 'garden' : 'camp');
  await fadeTo(map, ...tp(...SPAWN[map]));
  setStep(to);
  save(); store.emit();
}

export function DevBar() {
  useStore();
  if (store.screen !== 'play') return null;
  const i = Math.max(0, STEPS.findIndex((s) => s >= S.step));
  const ch = chapterOf(S.step);
  const firstOf = (c: number) => STEPS.find((s) => chapterOf(s) === c);
  const off = eng.busy || !!store.dialog || !!store.battle || !!store.hunt;
  return (
    <div class="devbar" title="Dev only: jump through the story">
      <button disabled={off || ch <= 1} onClick={() => jump(firstOf(ch - 1)!)}>⏮</button>
      <button disabled={off || i <= 0} onClick={() => jump(STEPS[i - 1]!)}>◀</button>
      <span>step {S.step} · ch {ch}</span>
      <button disabled={off || i >= STEPS.length - 1} onClick={() => jump(STEPS[i + 1]!)}>▶</button>
      <button disabled={off || ch >= 9} onClick={() => jump(firstOf(ch + 1)!)}>⏭</button>
    </div>
  );
}
