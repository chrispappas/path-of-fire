// The game canvas: runs the overworld loop, turns taps into movement, shows the action button.
import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { cam, eng, interact, render, tapAt, update } from '../game/engine';
import { nearest } from '../game/movement';
import { VH, VW } from '../game/util';
import { dialogCtl } from './Dialogue';
import { store } from './store';

export function Stage({ w, h, children }: { w: number; h: number; children?: ComponentChildren }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [act, setAct] = useState<string | null>(null);

  useEffect(() => {
    const cx = ref.current!.getContext('2d')!;
    cx.imageSmoothingEnabled = false;
    let last = performance.now(), raf = 0, label: string | null = null;
    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      update(dt); cam(); render(cx, now);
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
    <div id="stage" style={{ width: w + 'px', height: h + 'px' }}>
      <canvas id="cv" ref={ref} width={VW} height={VH} onPointerDown={onDown} />
      <div id="banner" style={{ opacity: store.banner ? 1 : 0 }}>{store.banner}</div>
      {act && !store.dialog && <button id="act" onClick={() => void interact(nearest())}>{act}</button>}
      {children}
    </div>
  );
}
