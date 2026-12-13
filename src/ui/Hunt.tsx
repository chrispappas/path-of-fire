// Hunting minigame screen: creep forward when the needle is in the green.
import { useEffect, useRef } from 'preact/hooks';
import type { HuntSession } from '../game/hunt';
import { catSpr } from '../game/sprites';
import { hash } from '../game/util';
import { PREY } from '../game/world';

function draw(hc: CanvasRenderingContext2D, s: HuntSession, now: number) {
  hc.fillStyle = '#4d8436'; hc.fillRect(0, 0, 200, 80);
  for (let i = 0; i < 60; i++) { hc.fillStyle = i % 2 ? '#5f9a40' : '#3e6e2c'; hc.fillRect((hash(i, 1) * 200) | 0, (hash(i, 2) * 80) | 0, 1, 3); }
  hc.fillStyle = '#2f6a33';
  for (let i = 0; i < 8; i++) hc.fillRect(i * 26, 0, 18, 10 + ((hash(i, 3) * 8) | 0));
  const px = 20 + s.ok * 38;
  hc.fillStyle = '#0003'; hc.fillRect(px + 2, 58, 26, 4);
  hc.drawImage(catSpr('rusty', 0, false, 'loaf'), px, 40 + (s.ok ? 3 : 0), 32, 24);
  const qx = 168, qy = 56 + Math.sin(now / 300);
  hc.fillStyle = PREY[s.kind].c; hc.fillRect(qx, qy, 10, 6); hc.fillRect(qx - 3, qy + 1, 4, 4);
  hc.fillStyle = '#222'; hc.fillRect(qx - 3, qy + 1, 1, 1);
  hc.fillStyle = '#d8a0a0'; hc.fillRect(qx + 10, qy + 4, 6, 1);
  if (s.bad > 0) { hc.fillStyle = '#fff'; hc.fillRect(qx - 2, qy - 8 - s.bad * 2, 2, 4); }
}

export function Hunt({ s }: { s: HuntSession }) {
  const cv = useRef<HTMLCanvasElement>(null), needle = useRef<HTMLDivElement>(null), msg = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const hc = cv.current!.getContext('2d')!;
    hc.imageSmoothingEnabled = false;
    let last = performance.now(), raf = 0;
    const f = (now: number) => {
      if (!s.over) s.tick(Math.min(0.05, (now - last) / 1000));
      last = now;
      draw(hc, s, now);
      // The message is page text over the canvas, so it stays sharp.
      if (msg.current) { const on = s.msgUntil > now; msg.current.hidden = !on; if (on && msg.current.textContent !== s.msg) msg.current.textContent = s.msg; }
      if (needle.current) needle.current.style.left = `calc(${s.pos * 100}% - 2px)`;
      raf = requestAnimationFrame(f);
    };
    raf = requestAnimationFrame(f);
    const key = (e: KeyboardEvent) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); s.press(); } };
    addEventListener('keydown', key);
    return () => { cancelAnimationFrame(raf); removeEventListener('keydown', key); };
  }, [s]);

  return (
    <div class="ov"><div class="inner">
      <h2>Stalking a {PREY[s.kind].n}</h2>
      <div class="hwrap"><canvas id="hcv" ref={cv} width={200} height={80} /><div class="hmsg" ref={msg} hidden /></div>
      <p class="small">{s.tut
        ? 'Tap “Creep forward” (or press Space) when the white line is in the green. Three good steps and you pounce. Four noises and your prey escapes.'
        : 'Keep your tail still and your weight on your haunches.'}</p>
      <div class="meter">
        <div class="z" style={{ left: s.zs * 100 + '%', width: s.w * 100 + '%' }} />
        <div class="needle" ref={needle} />
      </div>
      <div class="row"><span>Steps closer: <b>{s.ok}</b>/3</span><span>Noises made: <b>{s.bad}</b>/4</span></div>
      <button class="btn big" onClick={() => s.press()}>Creep forward! (Space)</button>
    </div></div>
  );
}
