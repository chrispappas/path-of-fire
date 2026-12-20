// Battle screen: health bars, animated scene, log and move buttons (keys 1–9 pick them).
import { useEffect, useRef } from 'preact/hooks';
import type { BattleSession } from '../game/battle';
import { CATS } from '../game/data/cats';
import { catSpr, drawSpr, type Size } from '../game/sprites';
import { catSize } from '../game/progress';
import { S } from '../game/state';
import { hash } from '../game/util';

function drawScene(bc: CanvasRenderingContext2D, s: BattleSession, now: number) {
  const { night, marsh } = s.opt, fx = s.fx;
  bc.fillStyle = night ? '#16223a' : '#7fb0d8'; bc.fillRect(0, 0, 240, 110);
  if (night) { bc.fillStyle = '#fff'; for (let i = 0; i < 30; i++) bc.fillRect((hash(i, 4) * 240) | 0, (hash(i, 5) * 50) | 0, 1, 1); }
  bc.fillStyle = night ? '#0e1a12' : '#2f6a33';
  for (let i = 0; i < 12; i++) { const x = i * 22 - 4, h = 26 + ((hash(i, 7) * 16) | 0); bc.fillRect(x, 58 - h, 20, h); bc.fillRect(x + 8, 58, 4, 8); }
  bc.fillStyle = night ? '#233a22' : marsh ? '#3e5636' : '#4d8436'; bc.fillRect(0, 62, 240, 48);
  bc.fillStyle = night ? '#2c4a2a' : '#5f9a40';
  for (let i = 0; i < 50; i++) bc.fillRect((hash(i, 8) * 240) | 0, 64 + ((hash(i, 9) * 44) | 0), 2, 1);
  bc.fillStyle = '#0004'; bc.fillRect(30, 94, 64, 6); bc.fillRect(146, 82, 64, 6);
  (s.opt.ally ?? []).forEach((a, i) => { bc.globalAlpha = 0.85; drawSpr(bc, catSpr(CATS[a]!.pal, 0, false, 'stand', catSize(a)), 22 + i * 10, 88 + i * 10, 2); bc.globalAlpha = 1; });
  const blink = (until: number) => until > now && ((now / 60) | 0) % 2 === 1;
  const mp = s.acting(fx.moveP, now), mf = s.acting(fx.moveF, now);
  const px = 62 + Math.sin(now / 120) * fx.shakeP, fxx = 178 + Math.sin(now / 120) * fx.shakeF;
  const foeSize = s.F.cat ? catSize(s.F.cat) : 'adult', foeStretched = s.fB.lunged || fx.lungeF > now;
  if (!blink(fx.flashP)) drawFighter(bc, 'rusty', false, catSize('me'), px, 98, mp, fx.lungeP > now, now);
  if (!blink(fx.flashF)) drawFighter(bc, s.F.pal, true, foeSize, fxx, 86, mf, foeStretched, now);
  // Claw marks where a swipe or rake lands (soft paw-puffs in a spar).
  if (mp && mp.m !== 'hiss' && mp.m !== 'dodge') slash(bc, 172, mp.m === 'bellyrake' ? 80 : 66, now - mp.at, !!s.opt.spar, mp.m === 'bellyrake');
  if (mf && mf.m !== 'hiss' && mf.m !== 'taunt') slash(bc, 66, 78, now - mf.at, !!s.opt.spar, false);
  fx.shakeP *= 0.9; fx.shakeF *= 0.9;
}

type Act = { m: string; at: number } | null;
/** One fighter, acting out its move: a paw swipe (one forepaw raised), a belly rake (rolled onto its back, hind legs
 *  kicking), bristle and hiss (fur puffed up big, with a spit), or a lunge (stretched out forward). */
function drawFighter(bc: CanvasRenderingContext2D, pal: string, flip: boolean, size: Size, x: number, y: number, a: Act, lunging: boolean, now: number) {
  const dir = flip ? -1 : 1, t = a ? (now - a.at) / 600 : 0;
  if (a?.m === 'bellyrake') {
    // Upside down: on its back, kicking up at the foe's belly.
    bc.save(); bc.translate(Math.round(x + dir * 30), y - 24); bc.scale(1, -1);
    drawSpr(bc, catSpr(pal, ((now / 90) | 0) % 2, flip, 'stand', size), 0, 0 + 24, 4);
    bc.restore(); return;
  }
  if (a?.m === 'hiss') {
    // Puffed up to look twice the size: drawn bigger and bristling.
    const k = 4 + Math.sin(Math.min(1, t) * Math.PI) * 1.2;
    drawSpr(bc, catSpr(pal, 0, flip, 'arch', size), Math.round(x + (Math.random() - 0.5) * 2), y, k);
    bc.fillStyle = '#fff'; bc.font = 'bold 8px monospace'; bc.fillText('HSSS!', x + dir * 18 - 12, y - 52);
    for (let i = 0; i < 4; i++) bc.fillRect(x + dir * (28 + i * 5), y - 34 + ((hashT(i, now) * 6) | 0), 2, 1);
    return;
  }
  if (a?.m === 'scratch' && t < 0.7) {
    // Rear up and swing one forepaw.
    drawSpr(bc, catSpr(pal, 0, flip, 'stand', size), Math.round(x + dir * 8), y, 4);
    const r = 16, ang = -1.2 + t * 2.4, cx0 = x + dir * 40, cy0 = y - 30;
    bc.fillStyle = '#0006'; bc.fillRect(cx0 + dir * Math.cos(ang) * r - 3, cy0 + Math.sin(ang) * r - 3, 7, 7);
    return;
  }
  drawSpr(bc, catSpr(pal, 0, flip, lunging || a?.m === 'pounce' ? 'stretch' : 'arch', size), Math.round(x + (lunging ? dir * 10 : 0)), y, 4);
}
const hashT = (i: number, now: number) => hash(i, (now / 80) | 0);

/** Three claw lines that streak across the target and fade (or puffs of dust, when claws are sheathed). */
function slash(bc: CanvasRenderingContext2D, x: number, y: number, ms: number, soft: boolean, up: boolean) {
  if (ms > 450) return;
  const k = ms / 450;
  bc.globalAlpha = 1 - k;
  if (soft) {
    bc.fillStyle = '#f4ecd2';
    for (let i = 0; i < 5; i++) bc.fillRect(x + Math.cos(i * 1.3) * k * 14, y + Math.sin(i * 1.3) * k * 10, 3, 3);
  } else {
    bc.fillStyle = '#fff';
    for (let i = 0; i < 3; i++) for (let j = 0; j < 14 * Math.min(1, k * 3); j++) bc.fillRect(x - 8 + i * 6 + (up ? 0 : j * 0.6), y - 7 + (up ? -j * 0.8 : j), 1, 2);
  }
  bc.globalAlpha = 1;
}

export function Battle({ s }: { s: BattleSession }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const bc = ref.current!.getContext('2d')!;
    bc.imageSmoothingEnabled = false;
    let raf = 0;
    const f = (now: number) => { drawScene(bc, s, now); raf = requestAnimationFrame(f); };
    raf = requestAnimationFrame(f);
    return () => cancelAnimationFrame(raf);
  }, [s]);

  const actions: { label: string; hint: string; go: () => void; off?: boolean }[] = s.lost
    ? [{ label: 'Try again', hint: 'Full health, same foe.', go: () => s.retry() },
       { label: 'Carry on with the story', hint: 'The story continues either way.', go: () => s.giveUp() }]
    : [...S.moves.map((m) => ({ label: s.moveName(m), hint: s.moveHint(m), go: () => void s.turn(m), off: s.lock })),
       // A kittypet has never heard of herbs: the poultice appears once Spottedleaf has given you some.
       ...(S.herbs > 0 || S.step >= 11 ? [{ label: `Herb poultice (${S.herbs})`, hint: 'Chew marigold onto your wounds: +18 HP.', go: () => void s.turn('herb'), off: s.lock || !S.herbs }] : [])];

  useEffect(() => {
    const key = (e: KeyboardEvent) => { const a = actions[parseInt(e.key) - 1]; if (a && !a.off) a.go(); };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  });

  const pct = (a: number, b: number) => Math.max(0, (a / b) * 100) + '%';
  return (
    <div class="ov"><div class="inner">
      <div class="bars">
        <div><div class="n"><span>{S.name} · Lv {S.lvl}</span><span>{Math.max(0, S.hp)}/{S.max}</span></div><div class="bar"><i style={{ width: pct(S.hp, S.max) }} /></div></div>
        <div><div class="n"><span>{s.Name}</span><span>{Math.max(0, s.F.hp)}/{s.F.max}</span></div><div class="bar foe"><i style={{ width: pct(s.F.hp, s.F.max) }} /></div></div>
      </div>
      <canvas id="bcv" ref={ref} width={240} height={110} />
      <div id="blog">{s.log}</div>
      <div id="bmoves">
        {actions.map((a, i) => (
          <button key={a.label} class="btn" disabled={a.off} onClick={a.go}><span>{i + 1}. {a.label}</span><small>{a.hint}</small></button>
        ))}
      </div>
    </div></div>
  );
}
