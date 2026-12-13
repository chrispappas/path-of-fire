// The game canvas: fills its box at a whole-number pixel scale, runs the overworld loop,
// turns taps into movement, and shows the action button.
import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { cam, eng, interact, render, tapAt, update } from '../game/engine';
import { nearest } from '../game/movement';
import { catName, knows } from '../game/progress';
import { S } from '../game/state';
import { npcList } from '../game/world';
import { VH, VW, setView } from '../game/util';
import { dialogCtl } from './Dialogue';
import { Joystick } from './Joystick';
import { settings } from './settings';
import { store } from './store';

/** Screen pixels per game pixel: the short side shows about 190 game pixels (12 tiles). */
const scaleFor = (w: number, h: number) => Math.max(2, Math.floor(Math.min(w, h) / 190));

export function Stage({ children }: { children?: ComponentChildren }) {
  const box = useRef<HTMLDivElement>(null);
  const ref = useRef<HTMLCanvasElement>(null);
  const tags = useRef<HTMLDivElement>(null);
  const me = useRef<HTMLDivElement>(null);
  const [act, setAct] = useState<string | null>(null);
  const [css, setCss] = useState({ w: 0, h: 0 });

  useEffect(() => {
    const ro = new ResizeObserver(() => {
      const r = box.current!.getBoundingClientRect(), s = scaleFor(r.width, r.height);
      const w = Math.ceil(r.width / s), h = Math.ceil(r.height / s);
      setView(w, h);
      const c = ref.current!;
      c.width = w; c.height = h;
      c.getContext('2d')!.imageSmoothingEnabled = false;
      setCss({ w: w * s, h: h * s });
      cam(true);
    });
    ro.observe(box.current!);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const cx = ref.current!.getContext('2d')!;
    /** Name tags are HTML, not canvas, so they stay sharp at any scale. Reuses one div per cat. */
    const placeTags = () => {
      const layer = tags.current!, c = ref.current!;
      const k = c.clientWidth / VW, offX = c.offsetLeft;
      const m = me.current!;
      m.style.display = store.screen === 'play' ? '' : 'none';
      m.style.transform = `translate(${Math.round(offX + (Math.round(S.x) - eng.camX) * k)}px, ${Math.round((Math.round(S.y) - eng.camY - 13) * k)}px) translate(-50%, -100%)`;
      const cats = store.screen === 'play' ? npcList().filter((n) => knows(n.id)) : [];
      while (layer.children.length < cats.length) layer.appendChild(document.createElement('div'));
      [...layer.children].forEach((el, i) => {
        const n = cats[i], d = el as HTMLDivElement;
        const sx = n ? Math.round(n.x) - eng.camX : -99, sy = n ? Math.round(n.y) - eng.camY : -99;
        if (!n || sx < -20 || sx > VW + 20 || sy < 0 || sy > VH + 20) { d.style.display = 'none'; return; }
        d.style.display = '';
        if (d.textContent !== catName(n.id)) d.textContent = catName(n.id);
        d.style.transform = `translate(${Math.round(offX + sx * k)}px, ${Math.round((sy - 13) * k)}px) translate(-50%, -100%)`;
      });
    };
    let last = performance.now(), raf = 0, label: string | null = null;
    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      update(dt); cam(); render(cx, now); placeTags();
      const n = eng.busy || store.screen !== 'play' ? null : nearest();
      const l = n?.label ?? null;
      if (l !== label) { label = l; setAct(l); }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, []);

  const onDown = (e: PointerEvent) => {
    if (store.dialog) { dialogCtl.advance(); return; }
    const r = ref.current!.getBoundingClientRect();
    tapAt(((e.clientX - r.left) / r.width) * VW + eng.camX, ((e.clientY - r.top) / r.height) * VH + eng.camY);
  };

  return (
    <div id="stage" ref={box}>
      <canvas id="cv" ref={ref} style={{ width: css.w + 'px', height: css.h + 'px' }} onPointerDown={onDown} />
      <div class="tags" ref={tags} aria-hidden="true" />
      <div class="tags" aria-hidden="true"><div class="me" ref={me}><i /></div></div>
      <div id="banner" style={{ opacity: store.banner ? 1 : 0 }}>{store.banner}</div>
      {act && !store.dialog && <button id="act" class={settings.stick === 'right' ? 'left' : ''} onClick={() => void interact(nearest())}>{act}</button>}
      {settings.stick !== 'off' && !store.dialog && store.screen === 'play' && <Joystick side={settings.stick} />}
      {children}
    </div>
  );
}
