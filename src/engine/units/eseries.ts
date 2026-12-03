/** Normreihen E12 und E24 nach CEI EN 60063 (Werte einer Dekade). */

export const E12: readonly number[] = Object.freeze([
  1.0, 1.2, 1.5, 1.8, 2.2, 2.7, 3.3, 3.9, 4.7, 5.6, 6.8, 8.2,
]);

export const E24: readonly number[] = Object.freeze([
  1.0, 1.1, 1.2, 1.3, 1.5, 1.6, 1.8, 2.0, 2.2, 2.4, 2.7, 3.0, 3.3, 3.6, 3.9, 4.3, 4.7, 5.1, 5.6, 6.2, 6.8,
  7.5, 8.2, 9.1,
]);

/**
 * Logarithmisch nächster Normwert über alle Dekaden, z. B. nearestE(5000, 'E12') === 4700.
 * Bei Gleichstand gewinnt der kleinere Wert. Nicht positive oder nicht endliche Werte → NaN.
 */
export function nearestE(value: number, series: 'E12' | 'E24'): number {
  if (!(value > 0) || !Number.isFinite(value)) return NaN;
  const list = series === 'E24' ? E24 : E12;
  let decade = Math.floor(Math.log10(value));
  let m = value / Math.pow(10, decade);
  // Rundungsfehler an Dekadengrenzen ausgleichen
  if (m >= 10) {
    decade++;
    m /= 10;
  } else if (m < 1) {
    decade--;
    m *= 10;
  }
  let best = list[0]!;
  let bestDist = Infinity;
  for (const c of [...list, 10]) {
    const d = Math.abs(Math.log(m / c));
    if (d < bestDist - 1e-12) {
      bestDist = d;
      best = c;
    }
  }
  return Number(`${best}e${decade}`);
}
