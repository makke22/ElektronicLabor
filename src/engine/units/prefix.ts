/** SI-Präfixe für Ein- und Ausgabe. Intern rechnet die Engine nur in SI-Grundeinheiten. */

export interface SiPrefix {
  /** Faktor, z. B. 1e3 für Kilo */
  factor: number;
  /** Symbol, z. B. "k"; "" ohne Präfix */
  symbol: string;
  /** Ausgeschriebener Name, z. B. "Kilo"; "" ohne Präfix */
  name: string;
}

/** Unterstützte Präfixe von Piko bis Giga, aufsteigend */
export const PREFIXES: readonly (SiPrefix & { exp: number })[] = [
  { exp: -12, factor: 1e-12, symbol: 'p', name: 'Piko' },
  { exp: -9, factor: 1e-9, symbol: 'n', name: 'Nano' },
  { exp: -6, factor: 1e-6, symbol: 'µ', name: 'Mikro' },
  { exp: -3, factor: 1e-3, symbol: 'm', name: 'Milli' },
  { exp: 0, factor: 1, symbol: '', name: '' },
  { exp: 3, factor: 1e3, symbol: 'k', name: 'Kilo' },
  { exp: 6, factor: 1e6, symbol: 'M', name: 'Mega' },
  { exp: 9, factor: 1e9, symbol: 'G', name: 'Giga' },
];

const BASE_INDEX = 4;

/** Index des passenden Präfixes: |value|/factor liegt in [1, 1000) (an den Rändern begrenzt). */
export function prefixIndex(value: number): number {
  const v = Math.abs(value);
  if (!Number.isFinite(v) || v === 0) return BASE_INDEX;
  let idx = BASE_INDEX + Math.floor(Math.log10(v) / 3);
  idx = Math.min(PREFIXES.length - 1, Math.max(0, idx));
  // Rundungsfehler von log10 an Dekadengrenzen ausgleichen
  if (idx < PREFIXES.length - 1 && v / PREFIXES[idx]!.factor >= 1000) idx++;
  if (idx > 0 && v / PREFIXES[idx]!.factor < 1) idx--;
  return idx;
}

/**
 * Passender SI-Präfix für einen Wert, sodass der Zahlenwert zwischen 1 und 999,… liegt.
 * 0 und nicht endliche Werte bekommen keinen Präfix.
 */
export function siPrefix(value: number): SiPrefix {
  const p = PREFIXES[prefixIndex(value)]!;
  return { factor: p.factor, symbol: p.symbol, name: p.name };
}
