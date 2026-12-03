/** Statische Richtungspfeile (technische Stromrichtung) für reduzierte Bewegung. */
import type { Point } from '../scene';
import { round } from './geometry';

export interface StaticArrow {
  key: string;
  at: Point;
  /** Richtung in Stromrichtung */
  dir: Point;
}

/** offene Winkelpfeile („>“) – eine Gruppe, keine Bewegung */
export function StaticArrows({
  arrows,
  className,
}: {
  arrows: readonly StaticArrow[];
  className?: string | undefined;
}) {
  return (
    <g className={className} aria-hidden data-flow="static">
      {arrows.map(({ key, at, dir }) => {
        const n = { x: -dir.y, y: dir.x };
        const s = 6;
        const tip = { x: at.x + dir.x * s, y: at.y + dir.y * s };
        const p1 = { x: at.x - dir.x * s + n.x * s, y: at.y - dir.y * s + n.y * s };
        const p2 = { x: at.x - dir.x * s - n.x * s, y: at.y - dir.y * s - n.y * s };
        return (
          <path
            key={key}
            d={`M${round(p1.x)} ${round(p1.y)}L${round(tip.x)} ${round(tip.y)}L${round(p2.x)} ${round(p2.y)}`}
          />
        );
      })}
    </g>
  );
}
