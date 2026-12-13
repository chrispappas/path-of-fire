// Battle screen: health bars, animated scene, log and move buttons (keys 1–9 pick them).
import { useEffect, useRef } from 'preact/hooks';
import type { BattleSession } from '../game/battle';
import { CATS } from '../game/data/cats';
import { MOVES } from '../game/data/combat';
import { catSpr } from '../game/sprites';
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
  (s.opt.ally ?? []).forEach((a, i) => { bc.globalAlpha = 0.85; bc.drawImage(catSpr(CATS[a]!.pal, 0, false), 6 + i * 10, 64 + i * 10, 32, 24); bc.globalAlpha = 1; });
  const blink = (until: number) => until > now && ((now / 60) | 0) % 2 === 1;
  if (!blink(fx.flashP)) bc.drawImage(catSpr('rusty', 0, false, fx.lungeP > now ? 'stretch' : 'arch'), 30 + (fx.lungeP > now ? 10 : 0) + Math.sin(now / 120) * fx.shakeP, 50, 64, 48);
  if (!blink(fx.flashF)) bc.drawImage(catSpr(s.F.pal, 0, true, fx.lungeF > now ? 'stretch' : 'arch'), 146 - (fx.lungeF > now ? 10 : 0) + Math.sin(now / 120) * fx.shakeF, 38, 64, 48);
  fx.shakeP *= 0.9; fx.shakeF *= 0.9;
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
    : [...S.moves.map((m) => ({ label: MOVES[m]!.n, hint: MOVES[m]!.d ?? '', go: () => void s.turn(m), off: s.lock })),
       { label: `Herb poultice (${S.herbs})`, hint: 'Chew marigold onto your wounds: +18 HP.', go: () => void s.turn('herb'), off: s.lock || !S.herbs }];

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
