// The opening cutscene, in place of the title screen's picture. Loaded with import() by the title screen, so the page itself stays small.
import { useEffect, useRef } from 'preact/hooks';
import { PixelPlayer } from 'pixelvid/react';
import 'pixelvid/player.css';
import opening from '../cinema/opening';

export function Opening({ audio, onDone }: { audio: AudioContext; onDone: () => void }) {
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
      <PixelPlayer animation={opening} title="Path of Fire: dusk over the forest, the Clan at rest, and Firepaw" audio={audio} controls={false} skippable onEnded={onDone} />
    </div>
  );
}
