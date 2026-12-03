/**
 * Farbcode für Widerstände nach CEI EN 60062, Normwerte nach CEI EN 60063.
 *
 * Die CSS-Farben stellen die realen Lackfarben der Ringe dar (Gegenstandsfarben für die
 * Breadboard-Ansicht), keine UI-Farben – deshalb stehen sie hier und nicht in tokens.css.
 */
import { nearestE } from '../engine';

export type BandColorName =
  | 'schwarz'
  | 'braun'
  | 'rot'
  | 'orange'
  | 'gelb'
  | 'grün'
  | 'blau'
  | 'violett'
  | 'grau'
  | 'weiß'
  | 'gold'
  | 'silber';

export interface ColorBand {
  /** deutscher Farbname */
  name: BandColorName;
  /** CSS-Farbe für die Darstellung */
  css: string;
  /** Bedeutung des Rings */
  role: 'digit' | 'multiplier' | 'tolerance';
}

export const BAND_CSS: Readonly<Record<BandColorName, string>> = {
  schwarz: '#1c1c1e',
  braun: '#7a4a24',
  rot: '#d0261c',
  orange: '#f07f13',
  gelb: '#f5d020',
  grün: '#2e9b46',
  blau: '#2462c9',
  violett: '#7d3fb8',
  grau: '#8e8e93',
  weiß: '#f7f7f7',
  gold: '#c9a227',
  silber: '#b8bcc2',
};

const DIGITS: readonly BandColorName[] = [
  'schwarz',
  'braun',
  'rot',
  'orange',
  'gelb',
  'grün',
  'blau',
  'violett',
  'grau',
  'weiß',
];

/** Multiplikator 10^e → Farbe (e = −2 … 9) */
function multiplierColor(e: number): BandColorName | null {
  if (e === -1) return 'gold';
  if (e === -2) return 'silber';
  return e >= 0 && e <= 9 ? DIGITS[e]! : null;
}

/** Toleranz in Prozent → Farbe */
export const TOLERANCE_COLORS = {
  1: 'braun',
  2: 'rot',
  0.5: 'grün',
  0.25: 'blau',
  0.1: 'violett',
  0.05: 'orange',
  0.02: 'gelb',
  0.01: 'grau',
  5: 'gold',
  10: 'silber',
} as const satisfies Record<number, BandColorName>;

export type TolerancePercent = keyof typeof TOLERANCE_COLORS;

export interface ColorBandOptions {
  /** 4 Ringe (2 Ziffern) oder 5 Ringe (3 Ziffern); Standard 4 */
  bands?: 4 | 5;
  /** Toleranz in Prozent; Standard 5 % (4 Ringe) bzw. 1 % (5 Ringe) */
  tolerance?: TolerancePercent;
}

const isSame = (a: number, b: number) => Math.abs(a - b) <= Math.abs(b) * 1e-9;

/** Normreihe eines Widerstandswerts nach CEI EN 60063: 'E12', 'E24' (nur E24) oder null */
export function normSeries(R: number): 'E12' | 'E24' | null {
  if (!(R > 0) || !Number.isFinite(R)) return null;
  if (isSame(nearestE(R, 'E12'), R)) return 'E12';
  if (isSame(nearestE(R, 'E24'), R)) return 'E24';
  return null;
}

/**
 * Farbringe eines Widerstands. Wirft RangeError, wenn R kein E12/E24-Normwert ist
 * oder sich mit der gewählten Ringzahl nicht darstellen lässt.
 *
 * colorBands(470).map(b => b.name) → ['gelb', 'violett', 'braun', 'gold']
 */
export function colorBands(R: number, opts: ColorBandOptions = {}): ColorBand[] {
  const bands = opts.bands ?? 4;
  const tolerance: TolerancePercent = opts.tolerance ?? (bands === 5 ? 1 : 5);
  if (normSeries(R) === null) {
    const hint = R > 0 && Number.isFinite(R) ? ` Nächster E24-Wert: ${nearestE(R, 'E24')} Ω.` : '';
    throw new RangeError(`${R} Ω ist kein Normwert der Reihe E12/E24 (CEI EN 60063).${hint}`);
  }
  const tolColor = TOLERANCE_COLORS[tolerance];
  if (tolColor === undefined) throw new RangeError(`Toleranz ${tolerance} % hat keinen Farbring`);

  const sig = bands === 5 ? 3 : 2;
  // Exponent so wählen, dass die Mantisse sig Stellen hat
  let e = Math.floor(Math.log10(R)) - (sig - 1);
  let m = Math.round(R / Math.pow(10, e));
  if (m >= Math.pow(10, sig)) {
    e++;
    m = Math.round(R / Math.pow(10, e));
  }
  const mult = multiplierColor(e);
  if (mult === null) throw new RangeError(`${R} Ω lässt sich mit ${bands} Ringen nicht darstellen`);

  const digits = String(m).padStart(sig, '0').split('').map(Number);
  const band = (name: BandColorName, role: ColorBand['role']): ColorBand => ({
    name,
    css: BAND_CSS[name],
    role,
  });
  return [
    ...digits.map((d) => band(DIGITS[d]!, 'digit')),
    band(mult, 'multiplier'),
    band(tolColor, 'tolerance'),
  ];
}
