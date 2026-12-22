// A cutscene in the middle of the story, over the whole page. Story code awaits store.play(name).
import { useEffect, useState } from 'preact/hooks';
import { startAudio, type Animation } from 'pixelvid';
import type { InterludeName } from './store';

const INTERLUDES: Record<InterludeName, { title: string; load: () => Promise<{ default: Animation }> }> = {
  ember: { title: 'A falling leaf catches fire, drifts over the valley and becomes the sunrise', load: () => import('../cinema/ember') },
};

export function Interlude({ name, onDone }: { name: InterludeName; onDone: () => void }) {
  const [ready, setReady] = useState<{ Movie: typeof import('./Movie').Movie; animation: Animation; audio: AudioContext } | null>(null);
  useEffect(() => {
    let gone = false;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { onDone(); return; }
    (async () => {
      const audio = startAudio();
      const [{ Movie }, { default: animation }] = await Promise.all([import('./Movie'), INTERLUDES[name].load()]);
      if (!gone) setReady({ Movie, animation, audio });
    })().catch((e) => { console.warn('The interlude could not play', e); if (!gone) onDone(); });
    return () => { gone = true; };
  }, []);
  return <div class="ov interlude">{ready && <ready.Movie animation={ready.animation} title={INTERLUDES[name].title} audio={ready.audio} onDone={onDone} />}</div>;
}
