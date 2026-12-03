import { checkAnswer, type CheckResult } from '../../content';
import type { MeterReading } from '../../engine';

const UNIT_FACTOR: Record<string, number> = { µA: 1e-6, mA: 1e-3, A: 1 };

/** Wert der Anzeige in A und Wert einer Stelle (Auflösung), z. B. „7.96“ mA → 7,96 mA, 0,01 mA */
export function displayedCurrent(r: MeterReading): { value: number; count: number } {
  const factor = UNIT_FACTOR[r.unit] ?? 1;
  const decimals = r.display.split('.')[1]?.length ?? 0;
  return { value: Number(r.display) * factor, count: 10 ** -decimals * factor };
}

/**
 * Abgelesenen Strom prüfen (Messaufgabe in Entdecken, Eingabe in mA). Richtig ist, was das
 * Display zeigt – bis auf eine Stelle bzw. 0,5 %. Ein Wert, der nur innerhalb der üblichen ±2 %
 * liegt (z. B. der gerechnete Idealwert ohne Messgerät), gilt als „fast“: Gemessen wird, nicht gerechnet.
 */
export function checkReading(id: string, label: string, reading: MeterReading, input: string): CheckResult {
  const shown = displayedCurrent(reading);
  const gap = (expected: number) =>
    ({ id, label, unit: 'A', displayUnit: 'mA', expected, tolerance: 0.02 }) as const;
  const base = checkAnswer(gap(shown.value), input);
  if (base.value === undefined) return base;
  // eine Stelle daneben ist immer richtig (Rundung der Anzeige, auch bei kleinen Werten)
  if (Math.abs(base.value - shown.value) <= shown.count * 1.000001 || (base.relError ?? 1) <= 0.005) {
    return base.status === 'correct'
      ? base
      : checkAnswer(gap(base.value), input);
  }
  if (base.status !== 'correct') return base;
  return {
    ...base,
    status: 'close',
    message:
      'Fast. Trag genau ab, was das Messgerät zeigt – alle Ziffern. Ein gerechneter Wert weicht etwas ab, weil das Amperemeter selbst einen kleinen Widerstand hat.',
  };
}
