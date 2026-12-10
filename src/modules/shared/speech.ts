/** Grober Klartext zu einfachen KaTeX-Ausdrücken der Lerninhalte (für aria-label von Inline-Formeln). */

const RULES: ReadonlyArray<[RegExp, string]> = [
  [/\{,\}/g, ','],
  [/\\(?:mathrm|text|mathit|mathbf)\{([^{}]*)\}/g, '$1'],
  [/\\[dt]?frac\{([^{}]*)\}\{([^{}]*)\}/g, '$1 durch $2'],
  [/\\sqrt\{([^{}]*)\}/g, ' Wurzel aus $1 '],
  [/\^2|\^\{2\}/g, ' hoch 2'],
  [/\^\{([^{}]*)\}/g, ' hoch $1'],
  [/\^(\w)/g, ' hoch $1'],
  // mehrstellige Ziffernindizes ziffernweise: R_{23} → „R 2 3“, nicht „R dreiundzwanzig“
  [/_\{(\d{2,})\}/g, ' \uE000$1'],
  [/_\{([^{}]*)\}/g, ' $1'],
  [/_(\w)/g, ' $1'],
];

const SYMBOLS: ReadonlyArray<[RegExp, string]> = [
  [/\\(?:cdot|times)/g, ' mal '],
  [/\\approx/g, ' ungefähr gleich '],
  [/\\Rightarrow/g, ', daraus folgt '],
  [/_\\text\{ges\}/g, ' gesamt'],
  [/\\parallel/g, ' parallel zu '],
  [/\\(?:l|c)?dots/g, ' und so weiter '],
  [/\\Omega/g, 'Ω'],
  [/\\(?:mu|micro)\s*/g, 'µ'],
  [/\\pi\b\s*/g, ' pi '],
  [/\//g, ' durch '],
  [/\\tau/g, 'tau'],
  [/\\(?:var)?phi\b\s*/g, 'phi '],
  [/\\omega\b\s*/g, 'omega '],
  [/\\(?:var)?rho\b\s*/g, 'rho '],
  [/\\alpha\b\s*/g, 'alpha '],
  [/\\lambda\b\s*/g, 'lambda '],
  [/\\eta/g, 'eta'],
  [/\\ddot\{u\}/g, 'ü'],
  // Scheitelwert: \hat{i} → „i Dach“
  [/\\hat\{([^{}]*)\}/g, '$1 Dach'],
  [/\\%/g, ' Prozent'],
  [/\\Delta\s*/g, 'Delta '],
  [/\\ln\b/g, ' natürlicher Logarithmus von '],
  [/\\[,;:! ]/g, ' '],
  [/\\(?:left|right)/g, ''],
  [/=/g, ' gleich '],
  [/\+/g, ' plus '],
  [/\\(?:le|leq)\b/g, ' kleiner oder gleich '],
  [/\\(?:ge|geq)\b/g, ' größer oder gleich '],
  [/<|\\lt\b/g, ' kleiner als '],
  [/>|\\gt\b/g, ' größer als '],
  // Minus nur als Rechenzeichen zwischen Leerzeichen (nicht im Vorzeichen „−5“)
  [/ [-−] /g, ' minus '],
];

/** texToSpeech('I = \\dfrac{U}{R}') → „I gleich U durch R“ */
export function texToSpeech(tex: string): string {
  let s = tex;
  for (const [re, rep] of SYMBOLS) s = s.replace(re, rep);
  // verschachtelte Ausdrücke von innen nach außen auflösen
  for (let k = 0; k < 6; k++) {
    const before = s;
    for (const [re, rep] of RULES) s = s.replace(re, rep);
    if (s === before) break;
  }
  s = s.replace(/\uE000(\d+)/g, (_, d: string) => d.split('').join(' '));
  return s.replace(/[{}]/g, '').replace(/\s+/g, ' ').trim();
}
