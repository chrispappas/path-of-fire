// Page layout: top bar, the game stage, dialogue, and full-screen overlays.
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { eng, interact } from '../game/engine';
import { nearest } from '../game/movement';
import { chapter, objective } from '../game/progress';
import { Battle } from './Battle';
import { DevBar } from './DevBar';
import { settings } from './settings';
import { Dialogue } from './Dialogue';
import { Hunt } from './Hunt';
import { Interlude } from './Interlude';
import { Menu } from './Menu';
import { Stage } from './Stage';
import { Title } from './Title';
import { store, useStore } from './store';

/** The goal line. When it's wider than the bar, it slides back and forth to show all of it. */
function Goal({ text }: { text: string }) {
  const box = useRef<HTMLDivElement>(null), inner = useRef<HTMLSpanElement>(null);
  const [over, setOver] = useState(0);
  useLayoutEffect(() => {
    const measure = () => setOver(Math.max(0, inner.current!.scrollWidth - box.current!.clientWidth));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(box.current!);
    return () => ro.disconnect();
  }, [text]);
  const style = { '--d': `${-over}px`, '--t': `${2 + over / 25}s` } as Record<string, string>;
  return (
    <div id="obj" ref={box}>
      <span ref={inner} key={text} class={over ? 'marq' : ''} style={style}>{text && <><b>Goal:</b> {text}</>}</span>
    </div>
  );
}

const MOVE_KEYS = ['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd'];

export function App() {
  useStore();

  // Overworld keys. Dialogue, battle, hunt and menu handle their own keys while open.
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (store.screen !== 'play' || store.battle || store.hunt || store.interlude || store.menu) return;
      const k0 = e.key.toLowerCase();
      // The menu can open over a dialogue; the dialogue waits underneath.
      if (store.dialog) { if (k0 === 'm' || k0 === 'escape') { e.preventDefault(); store.set({ menu: 'cats' }); } return; }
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
        <Goal text={obj} />
        <button id="menuBtn" class="btn" onClick={() => { if (playing && !store.interlude && (!eng.busy || store.dialog)) store.set({ menu: 'cats' }); }}>Menu</button>
      </header>
      <Stage><Dialogue /></Stage>
      {(import.meta.env.DEV || settings.dev) && <DevBar />}
      {store.screen === 'title' && <Title />}
      {store.battle && <Battle s={store.battle} />}
      {store.hunt && <Hunt s={store.hunt} />}
      {store.interlude && <Interlude key={store.interlude} name={store.interlude} onDone={() => store.played()} />}
      {store.menu && <Menu tab={store.menu} />}
      <div id="fade" class={store.fading ? 'on' : ''} />
    </div>
  );
}
