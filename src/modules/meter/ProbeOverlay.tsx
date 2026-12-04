import { memo, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { PROBE_PARK, PROBE_POINTS, type ProbePointId } from '../../circuit-view';
import { LEAD_END, snapTo, type Probe, type Pt } from './probes';
import styles from './ProbeOverlay.module.css';

function tipOf(probe: Probe, at: ProbePointId | null, other: ProbePointId | null): Pt {
  if (at === null) return PROBE_PARK[probe];
  const p = PROBE_POINTS.find((x) => x.id === at)!.at;
  // beide Spitzen am selben Punkt: leicht versetzt, damit man beide sieht
  return at === other && probe === 'black' ? { x: p.x + 14, y: p.y + 14 } : p;
}

/**
 * Bildschirm- in Schaltplan-Koordinaten über viewBox und Bildschirmrechteck des SVG
 * (`preserveAspectRatio` Standard: xMidYMid meet). Ohne `getScreenCTM`, das WebKit in
 * eingebetteten, skalierten SVGs nicht zuverlässig liefert.
 */
function toSvg(svg: SVGSVGElement, clientX: number, clientY: number): Pt | null {
  const vb = svg.viewBox.baseVal;
  const rect = svg.getBoundingClientRect();
  if (!vb || vb.width === 0 || rect.width === 0 || rect.height === 0) return null;
  const scale = Math.min(rect.width / vb.width, rect.height / vb.height);
  const offX = (rect.width - vb.width * scale) / 2;
  const offY = (rect.height - vb.height * scale) / 2;
  return {
    x: vb.x + (clientX - rect.left - offX) / scale,
    y: vb.y + (clientY - rect.top - offY) / scale,
  };
}

export interface ProbeOverlayProps {
  red: ProbePointId | null;
  black: ProbePointId | null;
  onDrop: (probe: Probe, at: ProbePointId | null) => void;
}

/**
 * Messpunkte A–D und zwei Messspitzen zum Ziehen (Zeiger, Finger, Stift). Rein grafisch:
 * Die Bedienung per Tastatur und Screenreader läuft über die Auswahlfelder neben dem Schaltplan.
 */
export const ProbeOverlay = memo(function ProbeOverlay({ red, black, onDrop }: ProbeOverlayProps) {
  const [drag, setDrag] = useState<{ probe: Probe; at: Pt } | null>(null);
  const onDropRef = useRef(onDrop);
  useEffect(() => {
    onDropRef.current = onDrop;
  });
  const rootRef = useRef<SVGGElement>(null);

  // Touch: `touch-action` auf SVG-Gruppen reicht nicht – startet der Finger auf einer Messspitze,
  // übernimmt sonst der Browser den Wisch zum Scrollen (pointercancel) und die Spitze bleibt liegen.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const block = (ev: TouchEvent) => {
      if (ev.target instanceof Element && ev.target.closest('[data-probe]')) ev.preventDefault();
    };
    root.addEventListener('touchstart', block, { passive: false });
    return () => root.removeEventListener('touchstart', block);
  }, []);

  const tips: Record<Probe, Pt> = {
    red: drag?.probe === 'red' ? drag.at : tipOf('red', red, black),
    black: drag?.probe === 'black' ? drag.at : tipOf('black', black, red),
  };
  const hover = drag ? snapTo(drag.at) : null;

  // Bewegen und Loslassen hängen am Fenster: Pointer Capture auf SVG-Elementen ist in Safari unzuverlässig
  const start = (probe: Probe) => (e: ReactPointerEvent<SVGGElement>) => {
    const svg = e.currentTarget.ownerSVGElement;
    if (!svg || !e.isPrimary) return;
    const p0 = toSvg(svg, e.clientX, e.clientY);
    if (!p0) return;
    e.preventDefault();
    let last = p0;
    setDrag({ probe, at: p0 });
    const move = (ev: PointerEvent) => {
      if (ev.pointerId !== e.pointerId) return;
      const p = toSvg(svg, ev.clientX, ev.clientY);
      if (!p) return;
      last = p;
      setDrag({ probe, at: p });
    };
    const end = (ev: PointerEvent) => {
      if (ev.pointerId !== e.pointerId) return;
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', end);
      window.removeEventListener('pointercancel', end);
      const p = ev.type === 'pointerup' ? (toSvg(svg, ev.clientX, ev.clientY) ?? last) : null;
      setDrag(null);
      if (p) onDropRef.current(probe, snapTo(p));
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
  };

  return (
    <g ref={rootRef} aria-hidden="true" className={styles.overlay}>
      {PROBE_POINTS.map((tp) => (
        <g key={tp.id} className={tp.id === hover ? styles.pointHot : styles.point}>
          <circle cx={tp.at.x} cy={tp.at.y} r={8} className={styles.ring} />
          <text x={tp.at.x - 12} y={tp.at.y - 12} className={styles.pointLabel} textAnchor="end">
            {tp.id}
          </text>
        </g>
      ))}
      {(red !== null && red === black ? (['red', 'black'] as const) : (['black', 'red'] as const)).map(
        (probe) => {
          const tip = tips[probe];
          const end = LEAD_END[probe];
          const lead = `M ${end.x} ${end.y} C ${end.x - 40} ${end.y}, ${tip.x + 80} ${tip.y + 60}, ${tip.x + 33} ${tip.y + 33}`;
          return (
            <g key={probe} className={probe === 'red' ? styles.red : styles.black}>
              <path d={lead} className={styles.lead} />
              <g
                className={styles.probe}
                transform={`translate(${tip.x} ${tip.y})`}
                data-probe={probe}
                onPointerDown={start(probe)}
              >
                {/* großes, unsichtbares Griffziel (Touch ≥ 44 px) */}
                <circle cx={22} cy={22} r={48} className={styles.hit} />
                <g transform="scale(1.5)">
                  <path d="M 0 0 L 10 6 L 30 26 L 26 30 L 6 10 Z" className={styles.body} />
                  <circle r={3} className={styles.tip} />
                  <text x={34} y={46} className={styles.probeLabel}>
                    {probe === 'red' ? '+' : 'COM'}
                  </text>
                </g>
              </g>
            </g>
          );
        },
      )}
    </g>
  );
});
