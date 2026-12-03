/**
 * Geschwindigkeit der Stromfluss-Punkte.
 *
 * Innerhalb einer Szene ist die Geschwindigkeit proportional zu I (gleiche Punktdichte überall,
 * damit sieht man die Knotenregel: im Hauptzweig laufen die Punkte schneller). Die Höchst-
 * geschwindigkeit wächst logarithmisch mit dem größten Strom und ist begrenzt, damit µA, mA und A
 * alle sichtbar bleiben.
 */

/** Abstand der Punkte in SVG-Einheiten (Länge des Strichmusters) */
export const DOT_PERIOD = 16;
/** langsamste sichtbare Bewegung in SVG-Einheiten pro Sekunde */
export const MIN_SPEED = 4;
const V_LOW = 24; // bei ≤ 0,1 mA
const V_HIGH = 104; // bei ≥ 10 A
const PER_DECADE = 16;

/** unterhalb dieses Stroms gilt der Leiter als stromlos */
export const ZERO_CURRENT = 1e-9;

/** Höchstgeschwindigkeit (Einheiten/s) für den größten Strom einer Szene */
export function maxSpeed(maxCurrent: number): number {
  const a = Math.abs(maxCurrent);
  if (!(a > ZERO_CURRENT)) return 0;
  const v = V_LOW + PER_DECADE * (Math.log10(a) + 4);
  return Math.min(V_HIGH, Math.max(V_LOW, v));
}

/** vorzeichenbehaftete Geschwindigkeiten (positiv = in Zeichenrichtung des Leiterzugs) */
export function flowSpeeds(currents: readonly number[]): number[] {
  const imax = currents.reduce((m, i) => (Number.isFinite(i) ? Math.max(m, Math.abs(i)) : m), 0);
  const vmax = maxSpeed(imax);
  return currents.map((i) => {
    if (!Number.isFinite(i) || Math.abs(i) <= ZERO_CURRENT || vmax === 0) return 0;
    const v = (vmax * Math.abs(i)) / imax;
    return Math.sign(i) * Math.max(MIN_SPEED, v);
  });
}
