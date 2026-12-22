// Battle screen: health bars, animated scene, log and move buttons (keys 1–9 pick them).
import { useEffect, useRef } from 'preact/hooks';
import type { BattleSession } from '../game/battle';
import { BATTLE_H, BATTLE_W, drawBattle } from '../game/battleart';
import { S } from '../game/state';

export function Battle({ s }: { s: BattleSession }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const bc = ref.current!.getContext('2d')!;
    bc.imageSmoothingEnabled = false;
    let raf = 0;
    const f = (now: number) => { drawBattle(bc, s, now); raf = requestAnimationFrame(f); };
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
      <canvas id="bcv" ref={ref} width={BATTLE_W} height={BATTLE_H} />
      <div id="blog">{s.log}</div>
      <div id="bmoves">
        {actions.map((a, i) => (
          <button key={a.label} class="btn" disabled={a.off} onClick={a.go}><span>{i + 1}. {a.label}</span><small>{a.hint}</small></button>
        ))}
      </div>
    </div></div>
  );
}
