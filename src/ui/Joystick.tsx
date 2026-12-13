// Soft joystick: drag the knob with a thumb to walk; the further you push, the faster you go.
import { useEffect, useRef, useState } from 'preact/hooks';
import { eng } from '../game/engine';

const R = 48; // how far the knob travels, in CSS px

export function Joystick({ side }: { side: 'left' | 'right' }) {
  const base = useRef<HTMLDivElement>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const id = useRef<number | null>(null);

  const move = (e: PointerEvent) => {
    const r = base.current!.getBoundingClientRect();
    let x = e.clientX - (r.left + r.width / 2), y = e.clientY - (r.top + r.height / 2);
    const d = Math.hypot(x, y);
    if (d > R) { x = (x / d) * R; y = (y / d) * R; }
    setKnob({ x, y });
    eng.stick = { x: x / R, y: y / R };
  };
  // The stick hides during dialogue; let go of it then, or you'd keep walking afterwards.
  useEffect(() => () => { eng.stick = { x: 0, y: 0 }; }, []);
  const end = () => { id.current = null; setKnob({ x: 0, y: 0 }); eng.stick = { x: 0, y: 0 }; };

  return (
    <div
      class={'stick ' + side}
      ref={base}
      onPointerDown={(e) => { e.stopPropagation(); id.current = e.pointerId; base.current!.setPointerCapture(e.pointerId); eng.route = []; move(e); }}
      onPointerMove={(e) => { if (e.pointerId === id.current) move(e); }}
      onPointerUp={end}
      onPointerCancel={end}
      aria-hidden="true"
    >
      <div class="knob" style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }} />
    </div>
  );
}
