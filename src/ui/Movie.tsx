// Plays a pixelvid cutscene, skippable. Only ever loaded with import(), so the page itself stays small.
import { useEffect, useRef } from 'preact/hooks';
import type { Animation } from 'pixelvid';
import { PixelPlayer } from 'pixelvid/react';
import 'pixelvid/player.css';

export function Movie({ animation, title, audio, onDone }: { animation: Animation; title: string; audio: AudioContext; onDone: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // Focused, so Space, Enter or a controller's A skips. Escape does too (a controller's B or Start).
    const skip = box.current!.querySelector<HTMLButtonElement>('.pixelvid-skip');
    box.current!.scrollIntoView({ block: 'nearest' });
    skip?.focus({ preventScroll: true });
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); skip?.click(); } };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  }, []);
  return (
    <div class="movie" ref={box}>
      <PixelPlayer animation={animation} title={title} audio={audio} controls={false} skippable onEnded={onDone} />
    </div>
  );
}
