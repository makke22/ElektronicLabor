/** Zahlenformat für Diagramme: deutsch, Dezimalkomma, SI-Präfix im Achsentitel. */
import { formatQuantity, siPrefix, type SiPrefix } from '../engine';

const formatters = new Map<string, Intl.NumberFormat>();

function formatter(minFrac: number, maxFrac: number): Intl.NumberFormat {
  const key = `${minFrac}/${maxFrac}`;
  let f = formatters.get(key);
  if (!f) {
    f = new Intl.NumberFormat('de-DE', {
      minimumFractionDigits: minFrac,
      maximumFractionDigits: maxFrac,
      useGrouping: false,
    });
    formatters.set(key, f);
  }
  return f;
}

function minus(s: string): string {
  return s.replace('-', '−');
}

/** Feste Nachkommastellen: formatDecimal(2.5, 1) → „2,5“ */
export function formatDecimal(value: number, decimals: number): string {
  if (!Number.isFinite(value)) return '–';
  const d = Math.min(10, Math.max(0, Math.round(decimals)));
  // −0,0 vermeiden
  const v = Math.abs(value) < 0.5 * 10 ** -d ? 0 : value;
  return minus(formatter(d, d).format(v));
}

/** Signifikante Stellen ohne Nullen am Ende: formatSignificant(9.5745) → „9,57“ */
export function formatSignificant(value: number, digits = 3): string {
  if (!Number.isFinite(value)) return '–';
  if (value === 0) return '0';
  const rounded = Number(value.toPrecision(digits));
  return minus(formatter(0, 10).format(rounded));
}

/** Nachkommastellen, die eine Teilung (Schrittweite) braucht: 0,5 → 1; 0,25 → 2; 5 → 0 */
export function decimalsForStep(step: number): number {
  if (!Number.isFinite(step) || step <= 0) return 0;
  for (let d = 0; d <= 6; d++) {
    const scaled = step * 10 ** d;
    if (Math.abs(scaled - Math.round(scaled)) < 1e-6 * Math.max(1, scaled)) return d;
  }
  return 6;
}

/** Achsenbeschriftungen für Teilungswerte (SI) im Präfix `factor`. */
export function formatTicks(splits: readonly number[], factor: number): string[] {
  const scaled = splits.map((v) => v / factor);
  const step = scaled.length > 1 ? Math.abs(scaled[1]! - scaled[0]!) : 0;
  const decimals = decimalsForStep(step);
  return scaled.map((v) => formatDecimal(v, decimals));
}

/** Präfix für eine Achse nach dem größten Betrag darauf. */
export function axisPrefix(maxAbs: number): SiPrefix {
  return siPrefix(Number.isFinite(maxAbs) ? maxAbs : 0);
}

/** Achsentitel nach CEI EN 60027: „I in mA“ */
export function axisTitle(symbol: string, unit: string, prefix: SiPrefix): string {
  return `${symbol} in ${prefix.symbol}${unit}`;
}

/** Wert mit Einheit für die Anzeige: „9,57 mA“ */
export function formatValue(value: number, unit: string): string {
  return formatQuantity(value, unit);
}

/** Wert mit ausgeschriebener Einheit für die Sprachausgabe: „9,57 Milliampere“ */
export function speakValue(value: number, unit: string): string {
  return formatQuantity(value, unit, { spoken: true });
}

/** Aufrunden auf 1, 2, 2,5, 5 × 10ⁿ (für Achsenenden). */
export function niceCeil(value: number): number {
  if (!Number.isFinite(value) || value <= 0) return 1;
  const exp = Math.floor(Math.log10(value));
  const base = 10 ** exp;
  for (const m of [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]) {
    const candidate = Number((m * base).toPrecision(12));
    if (candidate >= value * (1 - 1e-9)) return candidate;
  }
  return 10 * base;
}
