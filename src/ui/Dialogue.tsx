// The dialogue box: types out each line, shows the speaker's portrait, and offers choices.
import { useEffect, useRef, useState } from 'preact/hooks';
import { CATS } from '../game/data/cats';
import { catName } from '../game/progress';
import { catSpr } from '../game/sprites';
import { store } from './store';

/** Lets the canvas and keyboard advance the current line. */
export const dialogCtl = { advance: () => {} };

export function Dialogue() {
  const d = store.dialog;
  const [shown, setShown] = useState(0);
  const por = useRef<HTMLCanvasElement>(null);
  const first = useRef<HTMLButtonElement>(null);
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
    if (g && who) { g.clearRect(0, 0, 16, 12); g.drawImage(catSpr(who === 'me' ? 'rusty' : CATS[who]?.pal ?? 'shadow', 0, who !== 'me'), 0, 0); }
    if (d.choices) setTimeout(() => first.current?.focus(), 30);
  }, [d]);

  dialogCtl.advance = () => {
    if (!d || d.choices) return;
    if (!done) setShown(text.length); else store.answer(0);
  };

  useEffect(() => {
    if (!d) return;
    const key = (e: KeyboardEvent) => {
      if (d.choices) {
        const n = parseInt(e.key);
        if (n >= 1 && n <= d.choices.length) { e.preventDefault(); store.answer(n - 1); }
      } else if (e.key === ' ' || e.key === 'Enter' || e.key === 'e') { e.preventDefault(); dialogCtl.advance(); }
    };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  }, [d, done]);

  if (!d) return null;
  return (
    <div id="dlg" onClick={() => dialogCtl.advance()}>
      <canvas id="por" ref={por} width={16} height={12} class={d.who ? '' : 'none'} />
      <div class="dbody">
        <div id="dname">{d.who ? catName(d.who) : ''}</div>
        <div id="dtext">{text.slice(0, shown)}{done && !d.choices && <span id="more">▼</span>}</div>
        {d.choices && <div id="dchoices">
          {d.choices.map((c, i) => (
            <button key={c} ref={i === 0 ? first : undefined} onClick={(e) => { e.stopPropagation(); store.answer(i); }}>{i + 1}. {c}</button>
          ))}
        </div>}
      </div>
    </div>
  );
}
