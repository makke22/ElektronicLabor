/** Prüfung von Lückeneingaben (±2 %, Präfix- und Einheitenhinweise). */
import { parseQuantity } from '../../engine';
import type { BaseUnit, Gap } from '../types';

export type CheckStatus = 'correct' | 'wrong-unit' | 'close' | 'wrong' | 'empty' | 'unparsable';

export interface CheckResult {
  status: CheckStatus;
  /** Rückmeldung in du-Form (verrät den Sollwert nicht) */
  message: string;
  /** gelesener Wert in SI (falls lesbar und in der richtigen Einheit) */
  value?: number;
  /** relativer Fehler |Ist − Soll| / |Soll| */
  relError?: number;
}

/** Standardtoleranz ±2 % */
export const DEFAULT_TOLERANCE = 0.02;
/** Grenze für „knapp daneben“ */
export const CLOSE_TOLERANCE = 0.1;

/** Rundungspuffer, damit z. B. genau 102 bei Soll 100 noch als richtig zählt */
const EPS = 1e-9;

const PREFIX_FACTOR: Readonly<Record<string, number>> = {
  p: 1e-12,
  n: 1e-9,
  µ: 1e-6,
  μ: 1e-6,
  u: 1e-6,
  m: 1e-3,
  k: 1e3,
  K: 1e3,
  M: 1e6,
  G: 1e9,
};

/** kleiner bzw. großer Präfix je Zehnerpotenz-Stufe */
const PREFIX_PAIR: Readonly<Record<number, { small: string; big: string }>> = {
  3: { small: 'Milli (m)', big: 'Kilo (k)' },
  6: { small: 'Mikro (µ)', big: 'Mega (M)' },
};

const QUANTITY: Readonly<Record<string, string>> = {
  V: 'eine Spannung',
  A: 'einen Strom',
  Ω: 'einen Widerstand',
  W: 'eine Leistung',
  F: 'eine Kapazität',
  H: 'eine Induktivität',
  s: 'eine Zeit',
  Hz: 'eine Frequenz',
  VA: 'eine Scheinleistung',
  J: 'eine Energie',
  C: 'eine Ladung',
  N: 'eine Kraft',
  T: 'eine Flussdichte',
  Wb: 'einen magnetischen Fluss',
  'A/m': 'eine magnetische Feldstärke',
  m: 'eine Länge',
  'm/s': 'eine Geschwindigkeit',
};

/** gleichwertige Einheiten: 1 C = 1 As, 1 Ah = 3600 As, 1 J = 1 Ws, 1 Wh = 3600 Ws */
const ALIASES: Readonly<Partial<Record<BaseUnit, readonly (readonly [string, number])[]>>> = {
  C: [
    ['As', 1],
    ['Ah', 3600],
  ],
  J: [
    ['Ws', 1],
    ['Wh', 3600],
  ],
};

const OTHER_UNITS = ['VA', 'A/m', 'V', 'A', 'Ω', 'W', 'F', 'H', 's', 'Hz', 'J', 'C', 'N', 'T', 'Wb'] as const;

const BARE_NUMBER = /^[+-]?(\d+(?:[.,]\d*)?|[.,]\d+)(?:[eE][+-]?\d+)?$/;

/** Faktor der Anzeigeeinheit gegenüber der Grundeinheit, z. B. 'mA' → 1e-3 */
export function displayFactor(unit: BaseUnit, displayUnit?: string): number {
  if (displayUnit === undefined || displayUnit === unit) return 1;
  const prefix = displayUnit.slice(0, displayUnit.length - unit.length);
  const f = displayUnit.endsWith(unit) ? PREFIX_FACTOR[prefix] : undefined;
  if (f === undefined) throw new Error(`Unbekannte Anzeigeeinheit ${displayUnit} für ${unit}`);
  return f;
}

function prefixHint(exp: number): string {
  const pair = PREFIX_PAIR[Math.abs(exp)];
  if (pair === undefined) return 'Prüf den Präfix. ';
  const [missing, extra] = exp > 0 ? [pair.small, pair.big] : [pair.big, pair.small];
  return `Prüf den Präfix: Hast du ein ${missing} vergessen oder ein ${extra} zu viel geschrieben? `;
}

function relErr(value: number, expected: number): number {
  if (expected === 0) return Math.abs(value);
  return Math.abs((value - expected) / expected);
}

/** Welche andere Einheit steckt in der Eingabe? (z. B. „9 V“ in einer Stromlücke) */
function detectOtherUnit(text: string, unit: BaseUnit): string | null {
  for (const u of OTHER_UNITS) {
    if (u === unit) continue;
    if (parseQuantity(text, u) !== null) {
      // Präfix-/Zahl-Eingaben ohne Einheit passen zu jeder Einheit – die sind hier schon ausgeschlossen
      return u;
    }
  }
  return null;
}

/**
 * Prüft eine Eingabe gegen eine Lücke.
 * - Eingabe mit Einheit oder Präfix („8,04 mA“, „8.04e-3 A“, „4k7“) wird direkt gelesen.
 * - Reine Zahl („8,04“) gilt in `gap.displayUnit`, ohne Anzeigeeinheit in der Grundeinheit.
 */
export function checkAnswer(gap: Gap, input: string): CheckResult {
  const tolerance = gap.tolerance > 0 ? gap.tolerance : DEFAULT_TOLERANCE;
  const text = input.replace(/\s/g, '').replace(/−/g, '-');
  const shownUnit = gap.displayUnit ?? gap.unit;

  if (text === '') {
    return { status: 'empty', message: `Trag einen Wert ein – zum Beispiel in ${shownUnit}.` };
  }

  let value: number | null;
  if (BARE_NUMBER.test(text)) {
    const n = parseQuantity(text);
    value = n === null ? null : n * displayFactor(gap.unit, gap.displayUnit);
  } else {
    value = parseQuantity(text, gap.unit);
    for (const [alias, factor] of ALIASES[gap.unit] ?? []) {
      if (value !== null) break;
      const v = parseQuantity(text, alias);
      value = v === null ? null : v * factor;
    }
  }

  if (value === null) {
    const other = detectOtherUnit(text, gap.unit);
    if (other !== null) {
      return {
        status: 'wrong-unit',
        message:
          `Du hast ${QUANTITY[other] ?? 'eine andere Größe'} in ${other} angegeben. ` +
          `Gesucht ist ${QUANTITY[gap.unit] ?? 'eine andere Größe'} in ${gap.unit}. Schau nach, welches Formelzeichen in der Lücke steht.` +
          (gap.unit === 'C' ? ' Achtung: C ist hier die Einheit Coulomb, nicht die Kapazität.' : ''),
      };
    }
    return {
      status: 'unparsable',
      message: `Das kann ich nicht lesen. Schreib eine Zahl mit Komma oder Punkt, z. B. „4,7“ oder „4,7 ${shownUnit}“.`,
    };
  }

  const err = relErr(value, gap.expected);
  if (err <= tolerance + EPS) {
    return { status: 'correct', message: 'Richtig!', value, relError: err };
  }

  for (const exp of [3, -3, 6, -6]) {
    if (relErr(value / 10 ** exp, gap.expected) <= tolerance + EPS) {
      const tooBig = exp > 0;
      return {
        status: 'wrong-unit',
        message:
          `Die Ziffern stimmen, aber dein Wert ist ${10 ** Math.abs(exp)}-mal zu ${tooBig ? 'groß' : 'klein'}. ` +
          prefixHint(exp) +
          `Achte auf die Einheit neben dem Feld (${shownUnit}).`,
        value,
        relError: err,
      };
    }
  }

  if (gap.expected !== 0 && relErr(-value, gap.expected) <= tolerance + EPS) {
    return {
      status: 'wrong',
      message: 'Der Betrag stimmt, aber das Vorzeichen nicht. Hier ist ein positiver Wert gesucht.',
      value,
      relError: err,
    };
  }

  if (err <= CLOSE_TOLERANCE + EPS) {
    return {
      status: 'close',
      message: 'Knapp daneben – rundest du zu früh? Rechne mit allen Stellen und runde erst am Schluss.',
      value,
      relError: err,
    };
  }

  return {
    status: 'wrong',
    message: 'Das stimmt noch nicht. Schau dir den Tipp an und rechne den Schritt noch einmal.',
    value,
    relError: err,
  };
}
