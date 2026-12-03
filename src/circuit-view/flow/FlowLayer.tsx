/**
 * Stromfluss als bewegte Punkte: je Leiterzug EIN Pfad mit stroke-dasharray (runde Punkte),
 * bewegt über stroke-dashoffset aus einem gemeinsamen requestAnimationFrame-Loop.
 * Kein DOM-Element pro Punkt, keine SVG-Filter. Pausiert, wenn die Ebene nicht sichtbar
 * oder der Tab versteckt ist.
 */
import { useEffect, useRef, useState, type RefObject } from 'react';
import { DOT_PERIOD } from './speed';
import { subscribeTick } from './ticker';

export interface FlowSegment {
  key: string;
  /** SVG-Pfad in Zeichenrichtung */
  d: string;
  /** Einheiten/s; positiv = in Zeichenrichtung, 0 = keine Punkte */
  speed: number;
}

function useInView(ref: RefObject<Element | null>): boolean {
  const [inView, setInView] = useState(true);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver((entries) => {
      const e = entries[entries.length - 1];
      if (e) setInView(e.isIntersecting);
    });
    io.observe(el);
    return () => io.disconnect();
  }, [ref]);
  return inView;
}

function usePageVisible(): boolean {
  const [visible, setVisible] = useState(() =>
    typeof document === 'undefined' ? true : document.visibilityState !== 'hidden',
  );
  useEffect(() => {
    const onChange = () => setVisible(document.visibilityState !== 'hidden');
    document.addEventListener('visibilitychange', onChange);
    return () => document.removeEventListener('visibilitychange', onChange);
  }, []);
  return visible;
}

export interface FlowLayerProps {
  segments: readonly FlowSegment[];
  className?: string | undefined;
}

export function FlowLayer({ segments, className }: FlowLayerProps) {
  const groupRef = useRef<SVGGElement>(null);
  const pathRefs = useRef<(SVGPathElement | null)[]>([]);
  const offsets = useRef<number[]>([]);
  const inView = useInView(groupRef);
  const pageVisible = usePageVisible();
  const moving = segments.filter((s) => s.speed !== 0);
  const running = inView && pageVisible && moving.length > 0;

  // aktuelle Geschwindigkeiten ohne Neuabonnement lesen
  const speeds = useRef<number[]>([]);
  useEffect(() => {
    speeds.current = moving.map((s) => s.speed);
  });

  useEffect(() => {
    if (!running) return;
    return subscribeTick((dt) => {
      const els = pathRefs.current;
      for (let i = 0; i < els.length; i++) {
        const el = els[i];
        const v = speeds.current[i];
        if (!el || v === undefined) continue;
        // Muster nach vorn schieben: Offset verringern
        const next = ((((offsets.current[i] ?? 0) - v * dt) % DOT_PERIOD) + DOT_PERIOD) % DOT_PERIOD;
        offsets.current[i] = next;
        el.style.strokeDashoffset = String(next);
      }
    });
  }, [running]);

  return (
    <g ref={groupRef} className={className} aria-hidden data-flow="animated">
      {moving.map((s, i) => (
        <path
          key={s.key}
          ref={(el) => {
            pathRefs.current[i] = el;
          }}
          d={s.d}
          strokeDasharray={`0 ${DOT_PERIOD}`}
        />
      ))}
    </g>
  );
}
