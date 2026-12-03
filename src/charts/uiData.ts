/** Daten der U-I-Kennlinie (rein rechnerisch, ohne React). */
import { niceCeil } from './format';
import type { LinePattern } from './series';

export interface UIChartLine {
  /** Widerstand in Ω */
  R: number;
  /** Beschriftung, z. B. „R = 470 Ω“ */
  label: string;
}

export interface UIPoint {
  /** Spannung in V */
  U: number;
  /** Strom in A */
  I: number;
}

/** Muster der Geraden der Reihe nach */
export const UI_LINE_PATTERNS: readonly LinePattern[] = ['solid', 'dashed', 'dotted', 'dashdot'];

/** x-Werte: Raster 0…Umax plus die Spannungen von Mess- und Arbeitspunkt (sortiert, ohne Doppelte). */
export function buildUIData(
  lines: readonly UIChartLine[],
  Umax: number,
  samples: number,
  operatingPoint?: UIPoint,
  measurements: readonly UIPoint[] = [],
) {
  const n = Math.max(2, Math.round(samples));
  const top = Number.isFinite(Umax) && Umax > 0 ? Umax : 1;
  const xs: number[] = [];
  for (let k = 0; k < n; k++) xs.push((top * k) / (n - 1));
  const extra = [...measurements, ...(operatingPoint ? [operatingPoint] : [])]
    .map((p) => p.U)
    .filter((u) => Number.isFinite(u));
  const all = [...xs, ...extra].sort((a, b) => a - b);
  const x: number[] = [];
  for (const v of all) {
    const prev = x[x.length - 1];
    if (prev === undefined || Math.abs(v - prev) > 1e-12 * Math.max(1, Math.abs(v))) x.push(v);
  }
  const indexOf = (u: number) => {
    let best = 0;
    for (let k = 1; k < x.length; k++) if (Math.abs(x[k]! - u) < Math.abs(x[best]! - u)) best = k;
    return best;
  };
  const lineValues = lines.map((l) => x.map((u) => (Number.isFinite(l.R) && l.R > 0 ? u / l.R : null)));
  const meas: (number | null)[] = x.map(() => null);
  for (const m of measurements) if (Number.isFinite(m.U) && Number.isFinite(m.I)) meas[indexOf(m.U)] = m.I;
  const op: (number | null)[] = x.map(() => null);
  if (operatingPoint && Number.isFinite(operatingPoint.U) && Number.isFinite(operatingPoint.I)) {
    op[indexOf(operatingPoint.U)] = operatingPoint.I;
  }
  const xMax = Math.max(top, ...extra);
  let iMax = 0;
  for (const vals of [...lineValues, meas, op]) {
    for (const v of vals) if (v != null && v > iMax) iMax = v;
  }
  const yMax = iMax > 0 ? niceCeil(iMax * 1.05) : 1e-3;
  return { x, lineValues, meas, op, xRange: [0, xMax] as const, yRange: [0, yMax] as const };
}
