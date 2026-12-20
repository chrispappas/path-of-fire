// The dialogue box: types out each line, shows the speaker's portrait, and offers choices.
import { useEffect, useRef, useState } from 'preact/hooks';
import { CATS } from '../game/data/cats';
import { catName, catSize } from '../game/progress';
import { catSpr, drawSpr } from '../game/sprites';
import { S } from '../game/state';
import { npcList } from '../game/world';
import { store } from './store';

/** Lets the canvas and keyboard advance the current line. */
export const dialogCtl = { advance: () => {} };

export function Dialogue() {
  const d = store.dialog;
  const [shown, setShown] = useState(0);
  const por = useRef<HTMLCanvasElement>(null);
  const btns = useRef<(HTMLButtonElement | null)[]>([]);
  const [sel, setSel] = useState(0);
  const text = d?.text ?? '';
  const done = shown >= text.length;

  useEffect(() => {
    setShown(d?.choices ? text.length : 0);
    if (!d || d.choices) return;
    const iv = setInterval(() => setShown((n) => { if (n + 2 >= text.length) clearInterval(iv); return n + 2; }), 16);
    return () => clearInterval(iv);
  }, [d]);

  useEffect(() => {
    if (!d) return;
    const who = d.who;
    const g = por.current?.getContext('2d');
    if (g && who) {
      // The portrait matches how the speaker is posed on the map right now (lying down, sitting...).
      // ...and faces the same way, using the same rule as the map (engine.ts render).
      const n = who === 'me' ? null : npcList().find((c) => c.id === who);
      const pose = n?.pose ?? 'stand';
      const flip = who === 'me' ? S.dir < 0 : n ? (n.walking ? !!n.left : S.x < n.x) : true;
      // Drawn at its real size (kits small, big warriors large) with its feet on the bottom of the frame.
      g.clearRect(0, 0, 24, 18);
      drawSpr(g, catSpr(who === 'me' ? 'rusty' : CATS[who]?.pal ?? 'shadow', 0, flip, pose === 'stretch' || pose === 'standlick' ? 'stand' : pose === 'sitlick' || pose === 'sittail' ? 'sit' : pose, catSize(who)), 12, 18);
    }
    if (d.choices) { setSel(0); setTimeout(() => btns.current[0]?.focus(), 30); }
  }, [d]);

  dialogCtl.advance = () => {
    if (!d || d.choices) return;
    if (!done) setShown(text.length); else store.answer(0);
  };

  useEffect(() => {
    if (!d) return;
    const key = (e: KeyboardEvent) => {
      if (store.menu) return; // menu open on top: its keys, not ours
      if (d.choices) {
        // Arrows (or W/S) pick a choice, Space/Enter answers it; number keys answer directly.
        const k = e.key.toLowerCase(), len = d.choices.length, n = parseInt(e.key);
        const go = (i: number) => { e.preventDefault(); setSel(i); btns.current[i]?.focus(); };
        if (k === 'arrowdown' || k === 's') go((sel + 1) % len);
        else if (k === 'arrowup' || k === 'w') go((sel + len - 1) % len);
        else if (k === ' ' || k === 'enter' || k === 'e') { e.preventDefault(); store.answer(sel); }
        else if (n >= 1 && n <= len) { e.preventDefault(); store.answer(n - 1); }
      } else if (e.key === ' ' || e.key === 'Enter' || e.key === 'e') { e.preventDefault(); dialogCtl.advance(); }
    };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  }, [d, done, sel]);

  if (!d) return null;
  return (
    <div id="dlg" onClick={() => dialogCtl.advance()}>
      <canvas id="por" ref={por} width={24} height={18} class={d.who ? '' : 'none'} />
      <div class="dbody">
        <div id="dname">{d.name ?? (d.who ? catName(d.who) : '')}</div>
        <div id="dtext">{text.slice(0, shown)}{done && !d.choices && <span id="more">▼</span>}</div>
        {d.choices && <div id="dchoices">
          {d.choices.map((c, i) => (
            <button key={c} ref={(el) => { btns.current[i] = el; }} class={i === sel ? 'sel' : ''} onMouseEnter={() => setSel(i)} onFocus={() => setSel(i)} onClick={(e) => { e.stopPropagation(); store.answer(i); }}>{i + 1}. {c}</button>
          ))}
        </div>}
      </div>
    </div>
  );
}
