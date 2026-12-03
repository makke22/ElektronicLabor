/**
 * Unabhängige Referenztests (physics-reviewer) für Einheiten und Normreihen.
 * Formatierung nach CLAUDE.md: Dezimalkomma, schmales geschütztes Leerzeichen U+202F vor der Einheit.
 * E-Reihen nach CEI EN 60063 (Tabelle der Vorzugswerte, zwei signifikante Stellen für E6…E24).
 */
import { describe, expect, it } from 'vitest';
import { E12, E24, formatQuantity, nearestE, parseQuantity, siPrefix } from '../index';

const NNBSP = '\u202F';

function expectClose(actual: number | null | undefined, expected: number, rel = 1e-12): void {
  expect(actual, `Wert fehlt (erwartet ${expected})`).toBeTypeOf('number');
  const a = actual as number;
  const err = expected === 0 ? Math.abs(a) : Math.abs((a - expected) / expected);
  expect(err, `Ist ${a}, Soll ${expected}`).toBeLessThan(rel);
}
/** gesprochene Form: beliebiges Leerzeichen (normal, U+00A0, U+202F) als ' ' werten */
const norm = (s: string): string => s.replace(/[\s\u00A0\u202F]+/g, ' ').trim();

describe('10a formatQuantity', () => {
  it('Beispiele aus dem Vertrag (exakt, mit U+202F)', () => {
    expect(formatQuantity(4700, 'Ω')).toBe(`4,7${NNBSP}kΩ`);
    expect(formatQuantity(0.025, 'A')).toBe(`25${NNBSP}mA`);
  });

  it('weitere Präfixe', () => {
    expect(formatQuantity(9, 'V')).toBe(`9${NNBSP}V`);
    expect(formatQuantity(1000, 'W')).toBe(`1${NNBSP}kW`);
    expect(formatQuantity(2.2e6, 'Ω')).toBe(`2,2${NNBSP}MΩ`);
    expect(formatQuantity(0.1, 'V')).toBe(`100${NNBSP}mV`);
    expect(formatQuantity(470, 'Ω')).toBe(`470${NNBSP}Ω`);
    expect(formatQuantity(1e-7, 'F')).toBe(`100${NNBSP}nF`);
    expect(formatQuantity(2.2e-11, 'F')).toBe(`22${NNBSP}pF`);
    expect(formatQuantity(1e-5, 'F')).toMatch(new RegExp(`^10${NNBSP}\u00B5F$`) /* Vertrag: µ = U+00B5 */);
  });

  it('kein Dezimalpunkt, kein normales Leerzeichen vor der Einheit', () => {
    const s = formatQuantity(4700, 'Ω');
    expect(s).not.toContain('.');
    expect(s).not.toContain(' ');
  });

  it('gesprochene Form (Screenreader)', () => {
    expect(norm(formatQuantity(4700, 'Ω', { spoken: true }))).toBe('4,7 Kiloohm');
    expect(norm(formatQuantity(0.025, 'A', { spoken: true }))).toBe('25 Milliampere');
    expect(norm(formatQuantity(9, 'V', { spoken: true }))).toBe('9 Volt');
    expect(norm(formatQuantity(1000, 'W', { spoken: true }))).toBe('1 Kilowatt');
    expect(norm(formatQuantity(2.2e6, 'Ω', { spoken: true }))).toBe('2,2 Megaohm');
    expect(norm(formatQuantity(1e-5, 'F', { spoken: true }))).toBe('10 Mikrofarad');
    expect(norm(formatQuantity(1e-7, 'F', { spoken: true }))).toBe('100 Nanofarad');
    expect(norm(formatQuantity(0.1, 'V', { spoken: true }))).toBe('100 Millivolt');
  });
});

describe('10b parseQuantity', () => {
  it('Beispiele aus dem Vertrag', () => {
    expectClose(parseQuantity('4,7k'), 4700);
    expectClose(parseQuantity('4.7 kΩ'), 4700);
    expectClose(parseQuantity('25 mA'), 0.025);
    expectClose(parseQuantity('0,025'), 0.025);
    expectClose(parseQuantity('2M2'), 2.2e6);
    expectClose(parseQuantity('4k7'), 4700);
    expect(parseQuantity('abc')).toBeNull();
  });

  it('m (Milli) und M (Mega) unterscheiden', () => {
    expectClose(parseQuantity('1m'), 1e-3);
    expectClose(parseQuantity('1M'), 1e6);
    expectClose(parseQuantity('10 mV', 'V'), 0.01);
    expectClose(parseQuantity('1 MΩ', 'Ω'), 1e6);
  });

  it('alle Präfixe p n µ/u m k M G', () => {
    expectClose(parseQuantity('22p'), 2.2e-11);
    expectClose(parseQuantity('100n'), 1e-7);
    expectClose(parseQuantity('10µ'), 1e-5); // U+00B5
    expectClose(parseQuantity('10μ'), 1e-5); // U+03BC (griechisch, CEI EN 60027 / ISO 80000)
    expectClose(parseQuantity('10u'), 1e-5);
    expectClose(parseQuantity('3,3k'), 3300);
    expectClose(parseQuantity('1G'), 1e9);
    expectClose(parseQuantity('470'), 470);
  });

  it('mit Einheit und schmalem Leerzeichen', () => {
    expectClose(parseQuantity(`4,7${NNBSP}kΩ`, 'Ω'), 4700);
    expectClose(parseQuantity('9 V', 'V'), 9);
    expectClose(parseQuantity('230V', 'V'), 230);
  });

  it('ungültige Eingaben → null', () => {
    expect(parseQuantity('')).toBeNull();
    expect(parseQuantity('k')).toBeNull();
  });

  it('Rundtrip parseQuantity(formatQuantity(x)) = x', () => {
    const cases: [number, string][] = [
      [4700, 'Ω'],
      [0.025, 'A'],
      [2.2e6, 'Ω'],
      [330, 'Ω'],
      [9, 'V'],
      [0.1, 'V'],
      [1e-7, 'F'],
      [1000, 'W'],
      [1e-5, 'F'],
    ];
    for (const [x, unit] of cases) expectClose(parseQuantity(formatQuantity(x, unit), unit), x, 1e-9);
  });
});

describe('10c siPrefix', () => {
  it('liefert Faktor, Zeichen und Namen', () => {
    const k = siPrefix(4700);
    expect(k.factor).toBe(1e3);
    expect(k.symbol).toBe('k');
    expect(k.name.toLowerCase()).toBe('kilo');
    const m = siPrefix(0.025);
    expect(m.factor).toBe(1e-3);
    expect(m.symbol).toBe('m');
    expect(m.name.toLowerCase()).toBe('milli');
    expect(siPrefix(2.2e6).symbol).toBe('M');
    expect(siPrefix(9).factor).toBe(1);
    expect(siPrefix(9).symbol).toBe('');
    expect(siPrefix(1e-5).factor).toBe(1e-6);
    expect(siPrefix(1e-5).symbol).toBe('\u00B5');
  });
});

describe('10d E-Reihen nach CEI EN 60063', () => {
  it('E12 exakt', () => {
    expect([...E12]).toEqual([1.0, 1.2, 1.5, 1.8, 2.2, 2.7, 3.3, 3.9, 4.7, 5.6, 6.8, 8.2]);
  });

  it('E24 exakt (inkl. der historisch abweichenden Werte 2,7 3,0 3,3 3,6 3,9 4,3 4,7 8,2)', () => {
    expect([...E24]).toEqual([
      1.0, 1.1, 1.2, 1.3, 1.5, 1.6, 1.8, 2.0, 2.2, 2.4, 2.7, 3.0, 3.3, 3.6, 3.9, 4.3, 4.7, 5.1, 5.6, 6.2, 6.8,
      7.5, 8.2, 9.1,
    ]);
  });

  it('E12 ⊂ E24', () => {
    for (const v of E12) expect(E24).toContain(v);
  });

  it('nearestE', () => {
    expectClose(nearestE(4600, 'E12'), 4700);
    expectClose(nearestE(4700, 'E12'), 4700);
    expectClose(nearestE(5000, 'E12'), 4700);
    expectClose(nearestE(3.4, 'E12'), 3.3);
    expectClose(nearestE(9600, 'E12'), 10000); // Dekadenwechsel
    expectClose(nearestE(0.00047, 'E12'), 0.00047);
    expectClose(nearestE(5100, 'E24'), 5100);
    expectClose(nearestE(250, 'E24'), 240);
    expectClose(nearestE(1e6, 'E24'), 1e6);
    expectClose(nearestE(2.95e3, 'E24'), 3000);
  });
});
