// Title screen: night-forest art, New game and Continue.
import { useEffect, useRef, useState } from 'preact/hooks';
import { startAudio } from 'pixelvid';
import { startGame } from '../game/engine';
import { catSpr, type Pose } from '../game/sprites';
import { fresh, load, save } from '../game/state';
import { hash } from '../game/util';

function paint(t: CanvasRenderingContext2D, pose: Pose) {
  t.imageSmoothingEnabled = false;
  t.setTransform(1, 0, 0, 1, 0, 30); // 30 rows of extra sky, so the picture is the same shape as the opening that plays in its place
  const gr = t.createLinearGradient(0, 0, 0, 150);
  gr.addColorStop(0, '#141c3a'); gr.addColorStop(1, '#3a2a4a');
  t.fillStyle = gr; t.fillRect(0, -30, 320, 180);
  t.fillStyle = '#fff';
  for (let i = 0; i < 70; i++) { t.globalAlpha = 0.4 + hash(i, 1) * 0.6; t.fillRect((hash(i, 2) * 320) | 0, ((hash(i, 3) * 110) | 0) - 30, 1, 1); }
  t.globalAlpha = 1;
  t.fillStyle = '#f4ecd0'; t.beginPath(); t.arc(250, 32, 14, 0, 7); t.fill();
  t.fillStyle = '#e0d6b4'; t.fillRect(244, 28, 3, 3); t.fillRect(254, 36, 4, 2);
  for (let i = 0; i < 16; i++) {
    const x = i * 22 - 6, h = 50 + ((hash(i, 5) * 40) | 0);
    t.fillStyle = '#0d1a14'; t.fillRect(x, 150 - h, 24, h); t.beginPath(); t.arc(x + 12, 150 - h, 14, 0, 7); t.fill();
  }
  t.fillStyle = '#1d2a1a'; t.fillRect(0, 128, 320, 22);
  t.fillStyle = '#4a4652'; t.fillRect(120, 104, 80, 26);
  t.fillStyle = '#5e5a66'; t.fillRect(124, 102, 72, 6);
  t.drawImage(catSpr('rusty', 0, false, pose), 136, 66, 48, 36);
  t.fillStyle = '#ffb04a'; t.globalAlpha = 0.18; t.beginPath(); t.arc(160, 84, 30, 0, 7); t.fill(); t.globalAlpha = 1;
}

export function Title() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    // Rusty shifts about on his rock: [pose, seconds].
    const steps: [Pose, number][] = [['sit', 4], ['loaf', 4], ['side', 5], ['stretch', 1.2], ['stand', 2], ['sit', 3], ['stretch', 1.2], ['stand', 2.5]];
    const g = ref.current!.getContext('2d')!;
    let i = 0, timer = 0;
    const next = () => { const [pose, secs] = steps[i]!; paint(g, pose); i = (i + 1) % steps.length; timer = window.setTimeout(next, secs * 1000); };
    next();
    return () => clearTimeout(timer);
  }, []);
  const [movie, setMovie] = useState<{ Opening: typeof import('./Opening').Opening; audio: AudioContext; done: () => void } | null>(null);
  const loading = useRef(false);
  /** Plays the opening, then calls `done`. If it can't be loaded, goes straight there. */
  const play = async (done: () => void) => {
    if (loading.current) return;
    loading.current = true;
    try {
      const audio = startAudio(); // before any await, or browsers block the sound
      const { Opening } = await import('./Opening');
      setMovie({ Opening, audio, done: () => { setMovie(null); done(); } });
    } catch (e) { console.warn('The opening could not play', e); done(); }
    loading.current = false;
  };
  const begin = () => { startGame(fresh()); save(); };
  const newGame = () => { if (matchMedia('(prefers-reduced-motion: reduce)').matches) begin(); else void play(begin); };
  const saved = load();
  return (
    <div class="ov"><div class="inner">
      <canvas id="tcv" ref={ref} width={320} height={180} hidden={!!movie} />
      {movie && <movie.Opening audio={movie.audio} onDone={movie.done} />}
      <h1>Path of Fire</h1>
      <p>A house cat named Rusty dreams of the forest. One day, he steps through the fence and his life changes for ever.</p>
      <div class="row">
        <button class="btn big" disabled={!!movie} onClick={newGame}>New game</button>
        {saved && saved.step > 0 && <button class="btn big" onClick={() => startGame(saved)}>Continue</button>}
        <button class="btn big" disabled={!!movie} onClick={() => void play(() => {})}>Watch the opening</button>
      </div>
      <p class="small">Move: tap or click where to go, or use the arrow keys / WASD. Talk and interact: tap a cat, or press Space. Xbox-style controllers work too: stick or D-pad to move, A to talk, Start for the menu. Progress saves automatically in this browser.</p>
      <p class="small">A fan game made for play at home, inspired by Erin Hunter’s <i>Warriors: Into the Wild</i>.</p>
    </div></div>
  );
}
