/** Grober Klartext zu einfachen KaTeX-Ausdrücken der Lerninhalte (für aria-label von Inline-Formeln). */

const RULES: ReadonlyArray<[RegExp, string]> = [
  [/\{,\}/g, ','],
  [/\\(?:mathrm|text|mathit|mathbf)\{([^{}]*)\}/g, '$1'],
  [/\\[dt]?frac\{([^{}]*)\}\{([^{}]*)\}/g, '$1 durch $2'],
  [/\\sqrt\{([^{}]*)\}/g, 'Wurzel aus $1'],
  [/\^\{?2\}?/g, ' hoch 2'],
  [/\^\{([^{}]*)\}/g, ' hoch $1'],
  [/\^(\w)/g, ' hoch $1'],
  [/_\{([^{}]*)\}/g, ' $1'],
  [/_(\w)/g, ' $1'],
];

const SYMBOLS: ReadonlyArray<[RegExp, string]> = [
  [/\\(?:cdot|times)/g, ' mal '],
  [/\\approx/g, ' ungefähr gleich '],
  [/\\Rightarrow/g, ', daraus folgt '],
  [/\\Omega/g, 'Ω'],
  [/\\(?:mu|micro)/g, 'µ'],
  [/\\tau/g, 'tau'],
  [/\\[,;:! ]/g, ' '],
  [/\\(?:left|right)/g, ''],
  [/=/g, ' gleich '],
  [/\+/g, ' plus '],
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
  return s.replace(/[{}]/g, '').replace(/\s+/g, ' ').trim();
}
