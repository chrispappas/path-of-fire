// Hunting screen: hold Creep to stalk, let go to freeze, and press Pounce to leap.
import { useEffect, useReducer, useRef } from 'preact/hooks';
import type { HuntSession } from '../game/hunt';
import { HUNT_H, HUNT_W, drawHunt } from '../game/huntart';
import { PREY } from '../game/world';

const CREEP_KEYS = ['arrowright', 'd'], POUNCE_KEYS = [' ', 'enter', 'e'];

/** What to do right now. The first hunt talks you through it; later ones only remind you. */
function hint(s: HuntSession): string {
  const n = PREY[s.kind].n;
  if (s.phase === 'chase' && s.inTree) return 'Climb after it! Pounce when you’re close.';
  if (s.phase === 'chase') return 'Run it down! Pounce when you’re close.';
  if (s.phase !== 'stalk') return '';
  if (s.gusting && s.prey.mood !== 'look') return 'The wind is in your face. It can’t hear you now, so go!';
  if (!s.tut) return `Hold Creep while the ${n} feeds. Freeze when it looks up. Tall grass hides you, ${s.has('crouch') ? 'and you cross dry leaves in silence' : 'and dry leaves crunch'}.${s.has('wind') ? ' Wait for a gust to cover you.' : ''}`;
  if (s.prey.mood === 'look') return s.moving ? 'Let go! It’s looking!' : 'Stay still... wait for it to turn away.';
  if (s.prey.mood === 'warn') return 'Its ears are up. Let go of Creep and freeze!';
  if (s.inReach) return 'You’re close enough. Pounce!';
  return `The ${n} is busy eating. Hold Creep to sneak closer.`;
}

export function Hunt({ s }: { s: HuntSession }) {
  const cv = useRef<HTMLCanvasElement>(null), alarm = useRef<HTMLElement>(null);
  const [, redraw] = useReducer((n: number) => n + 1, 0);
  const text = hint(s), ready = s.inReach && (s.tut || s.phase === 'chase');

  useEffect(() => {
    const g = cv.current!.getContext('2d')!;
    let last = performance.now(), raf = 0, shown = '';
    const f = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      s.tick(dt);
      drawHunt(g, s, now, dt);
      alarm.current!.style.width = s.alarm * 100 + '%';
      // The words and buttons only redraw when they change.
      const key = [hint(s), s.msg, s.inReach, s.holding].join();
      if (key !== shown) { shown = key; redraw(0); }
      raf = requestAnimationFrame(f);
    };
    raf = requestAnimationFrame(f);
    const down = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase(), creep = CREEP_KEYS.includes(k);
      if (!creep && !POUNCE_KEYS.includes(k)) return;
      e.preventDefault();
      if (e.repeat) return; // a key still held from walking here doesn't count
      if (creep) s.holding = true; else s.pounce();
    };
    const up = (e: KeyboardEvent) => { if (CREEP_KEYS.includes(e.key.toLowerCase())) s.holding = false; };
    const drop = () => { s.holding = false; };
    addEventListener('keydown', down); addEventListener('keyup', up); addEventListener('blur', drop);
    return () => { cancelAnimationFrame(raf); removeEventListener('keydown', down); removeEventListener('keyup', up); removeEventListener('blur', drop); };
  }, [s]);

  const hold = (e: PointerEvent) => { e.preventDefault(); (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); s.holding = true; };
  const letGo = () => { s.holding = false; };
  return (
    <div class="ov"><div class="inner">
      <h2>Stalking a {PREY[s.kind].n}</h2>
      <div class="hwrap"><canvas id="hcv" ref={cv} width={HUNT_W} height={HUNT_H} /><div class="hmsg" hidden={!s.msg}>{s.msg}</div></div>
      <div class="alarm"><span>Alarm</span><div class="bar"><i ref={alarm} style={{ width: 0 }} /></div></div>
      <p class="small hhint">{text}</p>
      <div class="hbtns">
        <button class={'btn big' + (s.holding ? ' down' : '')} onPointerDown={hold} onPointerUp={letGo} onPointerCancel={letGo} onLostPointerCapture={letGo} onContextMenu={(e) => e.preventDefault()}>
          Creep<small>Hold (→)</small>
        </button>
        <button class={'btn big' + (ready ? ' ready' : '')} onPointerDown={(e) => { e.preventDefault(); s.pounce(); }} onContextMenu={(e) => e.preventDefault()}>
          Pounce!<small>Space</small>
        </button>
      </div>
    </div></div>
  );
}
