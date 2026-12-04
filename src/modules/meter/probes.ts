/** Geometrie der Messspitzen: Fangen am nächsten Messpunkt, Enden der Messleitungen */
import { PROBE_POINTS, type ProbePointId } from '../../circuit-view';

export type Probe = 'red' | 'black';

/** Fangradius in Schaltplan-Einheiten: So weit darf man neben einem Messpunkt loslassen */
export const SNAP = 40;
/** Ende der Messleitungen am rechten Rand (Richtung Multimeter) */
export const LEAD_END: Record<Probe, { x: number; y: number }> = {
  red: { x: 680, y: 136 },
  black: { x: 680, y: 184 },
};

/** Punkte, die der Schaltplan für die Messleitungen mit in den Ausschnitt nimmt */
export const OVERLAY_EXTEND = [
  { x: 600, y: 64 },
  { x: 600, y: 256 },
] as const;

export interface Pt {
  x: number;
  y: number;
}

/** Nächster Messpunkt innerhalb des Fangradius oder `null` */
export function snapTo(p: Pt): ProbePointId | null {
  let best: ProbePointId | null = null;
  let dist = SNAP;
  for (const tp of PROBE_POINTS) {
    const d = Math.hypot(tp.at.x - p.x, tp.at.y - p.y);
    if (d <= dist) {
      dist = d;
      best = tp.id;
    }
  }
  return best;
}
