/** Schmales geschütztes Leerzeichen zwischen Zahl und Einheit (U+202F). */
export const NARROW_NBSP = ' ';

const formatters = new Map<string, Intl.NumberFormat>();

/** Deutsche Zahlenformatierung mit fester Nachkommastellenzahl: 9 → „9,00“. */
export function formatNumber(value: number, fractionDigits = 2): string {
  const key = String(fractionDigits);
  let f = formatters.get(key);
  if (!f) {
    f = new Intl.NumberFormat('de-DE', {
      minimumFractionDigits: fractionDigits,
      maximumFractionDigits: fractionDigits,
    });
    formatters.set(key, f);
  }
  // „−“ (U+2212) statt Bindestrich für negative Werte
  return f.format(value).replace('-', '−');
}

/** Zahl mit Einheit: formatWithUnit(9, 'V') → „9,00 V“ (mit schmalem Leerzeichen). */
export function formatWithUnit(value: number, unit: string, fractionDigits = 2): string {
  return unit
    ? `${formatNumber(value, fractionDigits)}${NARROW_NBSP}${unit}`
    : formatNumber(value, fractionDigits);
}
