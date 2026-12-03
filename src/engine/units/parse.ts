/** Parser für Benutzereingaben wie „4,7k“, „4k7“, „2M2“, „25 mA“. */

/** Exponent je Präfixzeichen (m = Milli, M = Mega; k und K = Kilo; µ, μ und u = Mikro) */
const PREFIX_EXP: Readonly<Record<string, number>> = {
  p: -12,
  n: -9,
  µ: -6,
  μ: -6,
  u: -6,
  m: -3,
  k: 3,
  K: 3,
  M: 6,
  G: 9,
};

/** Schreibweisen je Einheit */
const UNIT_SYNONYMS: Readonly<Record<string, readonly string[]>> = {
  V: ['V'],
  A: ['A'],
  Ω: ['Ω', '\u2126', 'Ohm', 'ohm', 'OHM'],
  W: ['W'],
  F: ['F'],
  H: ['H'],
  s: ['s'],
  Hz: ['Hz'],
};

const ALL_UNITS: readonly string[] = Object.values(UNIT_SYNONYMS).flat();

function unitAccepted(text: string, unit: string | undefined): boolean {
  if (unit === undefined) return ALL_UNITS.includes(text);
  const key = unit === '\u2126' ? 'Ω' : unit;
  return (UNIT_SYNONYMS[key] ?? [unit]).includes(text);
}

/** Exponent des Rests (Präfix und/oder Einheit) oder null, wenn er nicht passt */
function suffixExponent(rest: string, unit: string | undefined): number | null {
  if (rest === '' || unitAccepted(rest, unit)) return 0;
  const exp = PREFIX_EXP[rest.charAt(0)];
  if (exp === undefined) return null;
  const tail = rest.slice(1);
  return tail === '' || unitAccepted(tail, unit) ? exp : null;
}

/** „4k7“, „2M2“, „4R7“: Präfix (oder R) ersetzt das Komma */
const INFIX = /^([+-]?)(\d+)([pnuµμmkKMGR])(\d+)(.*)$/;
/** „4,7k“, „4.7 kΩ“, „-0,5e-3 A“ */
const PLAIN = /^([+-]?)(\d+(?:[.,]\d*)?|[.,]\d+)(?:[eE]([+-]?\d+))?(.*)$/;

/**
 * Liest eine Größe und gibt sie in SI zurück, z. B. '4,7k' → 4700, '25 mA' → 0.025.
 * Leerzeichen sind erlaubt, das Einheitensymbol ist optional. Ungültig → null.
 */
export function parseQuantity(text: string, unit?: string): number | null {
  if (typeof text !== 'string') return null;
  const s = text.replace(/\s/g, '').replace(/−/g, '-');
  if (s === '') return null;

  let sign: string;
  let mantissa: string;
  let exp: number;

  const infix = INFIX.exec(s);
  if (infix) {
    const [, sg, int, pre, frac, rest] = infix as unknown as [string, string, string, string, string, string];
    if (!unitAccepted(rest, unit) && rest !== '') return null;
    sign = sg;
    mantissa = `${int}.${frac}`;
    exp = pre === 'R' ? 0 : PREFIX_EXP[pre]!;
  } else {
    const plain = PLAIN.exec(s);
    if (!plain) return null;
    const [, sg, num, e, rest] = plain as unknown as [string, string, string, string | undefined, string];
    const suffix = suffixExponent(rest, unit);
    if (suffix === null) return null;
    sign = sg;
    mantissa = num.replace(',', '.');
    exp = suffix + (e === undefined ? 0 : Number(e));
  }
  // Über den Exponenten in der Zeichenkette rechnen, damit 2,2 M exakt 2 200 000 ergibt
  const value = Number(`${sign}${mantissa}e${exp}`);
  return Number.isFinite(value) ? value : null;
}
