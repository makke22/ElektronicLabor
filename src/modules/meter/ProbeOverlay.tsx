import { memo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { PROBE_PARK, PROBE_POINTS, type ProbePointId } from '../../circuit-view';
import { LEAD_END, snapTo, type Probe, type Pt } from './probes';
import styles from './ProbeOverlay.module.css';

function tipOf(probe: Probe, at: ProbePointId | null, other: ProbePointId | null): Pt {
  if (at === null) return PROBE_PARK[probe];
  const p = PROBE_POINTS.find((x) => x.id === at)!.at;
  // beide Spitzen am selben Punkt: leicht versetzt, damit man beide sieht
  return at === other && probe === 'black' ? { x: p.x + 14, y: p.y + 14 } : p;
}

function toSvg(e: ReactPointerEvent<SVGGElement>): Pt | null {
  const svg = e.currentTarget.ownerSVGElement;
  const ctm = svg?.getScreenCTM();
  if (!svg || !ctm) return null;
  const pt = svg.createSVGPoint();
  pt.x = e.clientX;
  pt.y = e.clientY;
  const r = pt.matrixTransform(ctm.inverse());
  return { x: r.x, y: r.y };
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
  const moved = useRef(false);

  const tips: Record<Probe, Pt> = {
    red: drag?.probe === 'red' ? drag.at : tipOf('red', red, black),
    black: drag?.probe === 'black' ? drag.at : tipOf('black', black, red),
  };
  const hover = drag ? snapTo(drag.at) : null;

  const handlers = (probe: Probe) => ({
    onPointerDown: (e: ReactPointerEvent<SVGGElement>) => {
      const p = toSvg(e);
      if (!p) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      moved.current = false;
      setDrag({ probe, at: p });
    },
    onPointerMove: (e: ReactPointerEvent<SVGGElement>) => {
      if (drag?.probe !== probe) return;
      const p = toSvg(e);
      if (!p) return;
      moved.current = true;
      setDrag({ probe, at: p });
    },
    onPointerUp: (e: ReactPointerEvent<SVGGElement>) => {
      if (drag?.probe !== probe) return;
      const p = toSvg(e) ?? drag.at;
      setDrag(null);
      onDrop(probe, snapTo(p));
    },
    onPointerCancel: () => setDrag(null),
  });

  return (
    <g aria-hidden="true" className={styles.overlay}>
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
                {...handlers(probe)}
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
