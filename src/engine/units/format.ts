/** Deutsche Formatierung physikalischer Größen (Dezimalkomma, schmales Leerzeichen vor der Einheit). */
import { PREFIXES, prefixIndex } from './prefix';

/** Schmales geschütztes Leerzeichen U+202F */
export const NNBSP = ' ';

/** Ausgeschriebene Einheitennamen für die Sprachausgabe */
const UNIT_NAMES: Readonly<Record<string, string>> = {
  V: 'Volt',
  A: 'Ampere',
  Ω: 'Ohm',
  '\u2126': 'Ohm',
  W: 'Watt',
  F: 'Farad',
  H: 'Henry',
  J: 'Joule',
  C: 'Coulomb',
  s: 'Sekunde',
  Hz: 'Hertz',
  VA: 'Voltampere',
  N: 'Newton',
  T: 'Tesla',
  Wb: 'Weber',
  'A/m': 'Ampere pro Meter',
};

export interface FormatOptions {
  /** signifikante Stellen (Standard 3, nachfolgende Nullen entfallen) */
  digits?: number;
  /** ausgeschriebene Präfixe und Einheitennamen, z. B. „4,7 Kiloohm“ */
  spoken?: boolean;
}

function unitName(unit: string, withPrefix: boolean, plural: boolean): string {
  const name = UNIT_NAMES[unit];
  if (name === undefined) return unit;
  const full = name === 'Sekunde' && plural ? 'Sekunden' : name;
  return withPrefix ? full.toLowerCase() : full;
}

/**
 * Formatiert einen SI-Wert mit passendem Präfix.
 * formatQuantity(4700, 'Ω') === '4,7 kΩ' (mit U+202F), formatQuantity(0.025, 'A', { spoken: true }) === '25 Milliampere'
 */
export function formatQuantity(value: number, unit: string, opts: FormatOptions = {}): string {
  const spoken = opts.spoken === true;
  const space = spoken ? ' ' : NNBSP;
  const digits = Math.min(21, Math.max(1, Math.round(opts.digits ?? 3)));

  if (Number.isNaN(value)) return '–';
  if (!Number.isFinite(value)) {
    const sign = value < 0 ? (spoken ? 'minus ' : '-') : '';
    const inf = spoken ? 'unendlich' : '∞';
    const u = spoken ? unitName(unit, false, true) : unit;
    return u === '' ? `${sign}${inf}` : `${sign}${inf}${space}${u}`;
  }

  let idx = prefixIndex(value);
  let mantissa = Number((value / PREFIXES[idx]!.factor).toPrecision(digits));
  // Rundung kann 1000 ergeben (999,96 → 1000): dann nächster Präfix
  if (Math.abs(mantissa) >= 1000 && idx < PREFIXES.length - 1) {
    idx++;
    mantissa = Number((value / PREFIXES[idx]!.factor).toPrecision(digits));
  }
  const p = PREFIXES[idx]!;
  const abs = String(Math.abs(mantissa)).replace('.', ',');

  if (spoken) {
    const sign = mantissa < 0 ? 'minus ' : '';
    const word = p.name + unitName(unit, p.name !== '', abs !== '1');
    return word === '' ? `${sign}${abs}` : `${sign}${abs}${space}${word}`;
  }
  const sign = mantissa < 0 ? '-' : '';
  const suffix = p.symbol + unit;
  return suffix === '' ? `${sign}${abs}` : `${sign}${abs}${space}${suffix}`;
}
