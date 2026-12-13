// Page layout: top bar, the game stage, dialogue, and full-screen overlays.
import { useEffect } from 'preact/hooks';
import { eng, interact } from '../game/engine';
import { nearest } from '../game/movement';
import { chapter, objective } from '../game/progress';
import { Battle } from './Battle';
import { Dialogue } from './Dialogue';
import { Hunt } from './Hunt';
import { Menu } from './Menu';
import { Stage } from './Stage';
import { Title } from './Title';
import { store, useStore } from './store';

const MOVE_KEYS = ['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd'];

export function App() {
  useStore();

  // Overworld keys. Dialogue, battle, hunt and menu handle their own keys while open.
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (store.screen !== 'play' || store.dialog || store.battle || store.hunt || store.menu) return;
      if (k === ' ' || k === 'enter' || k === 'e') { e.preventDefault(); void interact(nearest()); return; }
      if (k === 'm' || k === 'escape') { if (!eng.busy) store.set({ menu: 'cats' }); return; }
      if (MOVE_KEYS.includes(k)) { eng.keys[k] = true; if (k.startsWith('arrow')) e.preventDefault(); }
    };
    const up = (e: KeyboardEvent) => { eng.keys[e.key.toLowerCase()] = false; };
    addEventListener('keydown', down);
    addEventListener('keyup', up);
    return () => { removeEventListener('keydown', down); removeEventListener('keyup', up); };
  }, []);

  const playing = store.screen === 'play';
  const obj = playing ? objective() : '';
  return (
    <div class="root">
      <header id="hud">
        <div id="chap">{playing ? 'Chapter ' + chapter() : 'Path of Fire'}</div>
        <div id="obj">{obj && <><b>Goal:</b> {obj}</>}</div>
        <button id="menuBtn" class="btn" onClick={() => { if (playing && !eng.busy) store.set({ menu: 'cats' }); }}>Menu</button>
      </header>
      <Stage><Dialogue /></Stage>
      {store.screen === 'title' && <Title />}
      {store.battle && <Battle s={store.battle} />}
      {store.hunt && <Hunt s={store.hunt} />}
      {store.menu && <Menu tab={store.menu} />}
      <div id="fade" class={store.fading ? 'on' : ''} />
    </div>
  );
}
