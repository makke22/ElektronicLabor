/** Geometrie-Hilfen für Pfeile auf Leiterzügen */
import type { Point } from '../scene';

export interface Placed {
  /** Mitte des längsten geraden Stücks */
  at: Point;
  /** Einheitsrichtung in Zeichenrichtung */
  dir: Point;
  length: number;
}

/** Mitte und Richtung des längsten geraden Stücks eines Polygonzugs */
export function longestSegment(points: readonly Point[]): Placed | null {
  let best: Placed | null = null;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]!;
    const b = points[i]!;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy);
    if (len > 0 && (!best || len > best.length)) {
      best = {
        at: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
        dir: { x: dx / len, y: dy / len },
        length: len,
      };
    }
  }
  return best;
}

/** Pfeilspitze (gefülltes Dreieck) an `at`, Spitze in Richtung `dir` */
export function arrowHeadPath(at: Point, dir: Point, size = 7): string {
  const n = { x: -dir.y, y: dir.x };
  const tip = { x: at.x + dir.x * size, y: at.y + dir.y * size };
  const l = { x: at.x - dir.x * size + n.x * size * 0.75, y: at.y - dir.y * size + n.y * size * 0.75 };
  const r = { x: at.x - dir.x * size - n.x * size * 0.75, y: at.y - dir.y * size - n.y * size * 0.75 };
  const f = (p: Point) => `${round(p.x)} ${round(p.y)}`;
  return `M${f(tip)}L${f(l)}L${f(r)}Z`;
}

export const round = (v: number) => Math.round(v * 100) / 100;
