import { describe, expect, it } from 'vitest';
import { formatQuantity, NNBSP } from './format';
import { parseQuantity } from './parse';
import { siPrefix, prefixIndex } from './prefix';
import { E12, E24, nearestE } from './eseries';

const n = (s: string): string => s.replace(/ /g, NNBSP);

describe('siPrefix', () => {
  it('wählt den Präfix so, dass der Zahlenwert in [1, 1000) liegt', () => {
    expect(siPrefix(4700)).toEqual({ factor: 1e3, symbol: 'k', name: 'Kilo' });
    expect(siPrefix(0.025)).toEqual({ factor: 1e-3, symbol: 'm', name: 'Milli' });
    expect(siPrefix(1.5e-6)).toEqual({ factor: 1e-6, symbol: 'µ', name: 'Mikro' });
    expect(siPrefix(2.2e6).symbol).toBe('M');
    expect(siPrefix(3e9).symbol).toBe('G');
    expect(siPrefix(1e-9).symbol).toBe('n');
    expect(siPrefix(1e-12).symbol).toBe('p');
    expect(siPrefix(-4700).symbol).toBe('k');
    expect(siPrefix(1).symbol).toBe('');
    expect(siPrefix(999).symbol).toBe('');
    expect(siPrefix(1000).symbol).toBe('k');
    expect(siPrefix(0)).toEqual({ factor: 1, symbol: '', name: '' });
    expect(siPrefix(NaN).symbol).toBe('');
    expect(siPrefix(1e15).symbol).toBe('G');
    expect(siPrefix(1e-15).symbol).toBe('p');
  });
  it('Dekadengrenzen exakt', () => {
    for (let e = -12; e <= 11; e++) {
      const v = Number(`1e${e}`);
      const idx = prefixIndex(v);
      expect(idx).toBe(Math.floor(e / 3) + 4);
    }
  });
});

describe('formatQuantity', () => {
  it('Beispiele aus dem Vertrag (U+202F vor der Einheit)', () => {
    expect(formatQuantity(4700, 'Ω')).toBe('4,7 kΩ');
    expect(formatQuantity(0.025, 'A')).toBe('25 mA');
    expect(formatQuantity(4700, 'Ω', { spoken: true })).toBe('4,7 Kiloohm');
    expect(formatQuantity(0.025, 'A', { spoken: true })).toBe('25 Milliampere');
    expect(formatQuantity(1.5e-6, 'F', { spoken: true })).toBe('1,5 Mikrofarad');
  });
  it('weitere Fälle', () => {
    expect(formatQuantity(1.5e-6, 'F')).toBe(n('1,5 µF'));
    expect(formatQuantity(1.5e-6, 'F').includes('µ')).toBe(true);
    expect(formatQuantity(9, 'V')).toBe(n('9 V'));
    expect(formatQuantity(0, 'V')).toBe(n('0 V'));
    expect(formatQuantity(-0.025, 'A')).toBe(n('-25 mA'));
    expect(formatQuantity(1234.5, 'Ω')).toBe(n('1,23 kΩ'));
    expect(formatQuantity(1234.5, 'Ω', { digits: 5 })).toBe(n('1,2345 kΩ'));
    expect(formatQuantity(999.96, 'Ω')).toBe(n('1 kΩ'));
    expect(formatQuantity(2.2e6, 'Ω')).toBe(n('2,2 MΩ'));
    expect(formatQuantity(50, 'Hz')).toBe(n('50 Hz'));
    expect(formatQuantity(4700, '')).toBe(n('4,7 k'));
    expect(formatQuantity(5, '')).toBe('5');
    expect(formatQuantity(NaN, 'V')).toBe('–');
    expect(formatQuantity(Infinity, 'Ω')).toBe(n('∞ Ω'));
    expect(formatQuantity(-Infinity, '')).toBe('-∞');
  });
  it('Sprachausgabe für alle Einheiten', () => {
    const sp = (v: number, u: string): string => formatQuantity(v, u, { spoken: true });
    expect(sp(230, 'V')).toBe('230 Volt');
    expect(sp(1500, 'V')).toBe('1,5 Kilovolt');
    expect(sp(2, 'A')).toBe('2 Ampere');
    expect(sp(470, 'Ω')).toBe('470 Ohm');
    expect(sp(470, 'Ω')).toBe('470 Ohm');
    expect(sp(0.5, 'W')).toBe('500 Milliwatt');
    expect(sp(1e-3, 'H')).toBe('1 Millihenry');
    expect(sp(1, 's')).toBe('1 Sekunde');
    expect(sp(2, 's')).toBe('2 Sekunden');
    expect(sp(0.025, 's')).toBe('25 Millisekunden');
    expect(sp(50e3, 'Hz')).toBe('50 Kilohertz');
    expect(sp(1e-9, 'F')).toBe('1 Nanofarad');
    expect(sp(2.2e6, 'Ω')).toBe('2,2 Megaohm');
    expect(sp(-4.7, 'V')).toBe('minus 4,7 Volt');
    expect(sp(4700, '')).toBe('4,7 Kilo');
    expect(sp(5, '')).toBe('5');
    expect(sp(3, 'X')).toBe('3 X');
    expect(sp(-Infinity, 'Ω')).toBe('minus unendlich Ohm');
  });
});

describe('parseQuantity', () => {
  it('Beispiele aus dem Vertrag', () => {
    expect(parseQuantity('4,7k')).toBe(4700);
    expect(parseQuantity('4.7 kΩ')).toBe(4700);
    expect(parseQuantity('25 mA')).toBe(0.025);
    expect(parseQuantity('0,025')).toBe(0.025);
    expect(parseQuantity('2M2')).toBe(2.2e6);
    expect(parseQuantity('4k7')).toBe(4700);
    expect(parseQuantity('abc')).toBeNull();
  });
  it('Präfixe, Groß-/Kleinschreibung, Mikro-Schreibweisen', () => {
    expect(parseQuantity('1m')).toBe(1e-3);
    expect(parseQuantity('1M')).toBe(1e6);
    expect(parseQuantity('100p')).toBe(1e-10);
    expect(parseQuantity('10n')).toBe(1e-8);
    expect(parseQuantity('1,5µF')).toBe(1.5e-6);
    expect(parseQuantity('1,5μF')).toBe(1.5e-6);
    expect(parseQuantity('1,5uF')).toBe(1.5e-6);
    expect(parseQuantity('4K7')).toBe(4700);
    expect(parseQuantity('1G')).toBe(1e9);
    expect(parseQuantity('4R7')).toBe(4.7);
    expect(parseQuantity('2,2 MΩ')).toBe(2.2e6);
    expect(parseQuantity('2.2 kOhm')).toBe(2200);
    expect(parseQuantity('50 Hz')).toBe(50);
    expect(parseQuantity('5 mHz')).toBe(0.005);
    expect(parseQuantity('2 H')).toBe(2);
  });
  it('Vorzeichen, Leerzeichen, Exponent, Kurzformen', () => {
    expect(parseQuantity(' -12 V ')).toBe(-12);
    expect(parseQuantity('−3,3V')).toBe(-3.3);
    expect(parseQuantity('+5')).toBe(5);
    expect(parseQuantity('4,7 k Ω')).toBe(4700);
    expect(parseQuantity('1e3')).toBe(1000);
    expect(parseQuantity('2,5e-3 A')).toBe(0.0025);
    expect(parseQuantity(',5')).toBe(0.5);
    expect(parseQuantity('4.')).toBe(4);
    expect(parseQuantity('4k7Ω')).toBe(4700);
  });
  it('mit vorgegebener Einheit', () => {
    expect(parseQuantity('4,7k', 'Ω')).toBe(4700);
    expect(parseQuantity('4,7kΩ', 'Ω')).toBe(4700);
    expect(parseQuantity('4,7 kOhm', 'Ω')).toBe(4700);
    expect(parseQuantity('25 mA', 'A')).toBe(0.025);
    expect(parseQuantity('25 mA', 'V')).toBeNull();
    expect(parseQuantity('4k7V', 'Ω')).toBeNull();
    expect(parseQuantity('3 X', 'X')).toBe(3);
  });
  it('ungültige Eingaben', () => {
    for (const t of ['', '   ', 'k', '1,2,3', '4kk', '4 xyz', '1e999', '4k7x', '1.2.3', '--1']) {
      expect(parseQuantity(t), t).toBeNull();
    }
    expect(parseQuantity(42 as unknown as string)).toBeNull();
  });
});

describe('Normreihen', () => {
  it('E12 und E24 nach CEI EN 60063', () => {
    expect(E12).toEqual([1.0, 1.2, 1.5, 1.8, 2.2, 2.7, 3.3, 3.9, 4.7, 5.6, 6.8, 8.2]);
    expect(E24).toHaveLength(24);
    expect(E12.every((v) => E24.includes(v))).toBe(true);
    expect(Object.isFrozen(E12)).toBe(true);
  });
  it('nearestE logarithmisch über alle Dekaden', () => {
    expect(nearestE(5000, 'E12')).toBe(4700);
    expect(nearestE(4700, 'E12')).toBe(4700);
    expect(nearestE(5000, 'E24')).toBe(5100);
    expect(nearestE(9.5, 'E12')).toBe(10);
    expect(nearestE(9.0, 'E12')).toBe(8.2);
    expect(nearestE(9.2, 'E24')).toBe(9.1);
    expect(nearestE(0.0012, 'E12')).toBe(0.0012);
    expect(nearestE(1000, 'E12')).toBe(1000);
    expect(nearestE(2.2e6, 'E24')).toBe(2.2e6);
    expect(nearestE(1e-3, 'E24')).toBe(1e-3);
    // geometrische Mitte zwischen 1,0 und 1,2 liegt bei √1,2 ≈ 1,0954
    expect(nearestE(1.09, 'E12')).toBe(1);
    expect(nearestE(1.1, 'E12')).toBe(1.2);
    for (const v of [0, -1, NaN, Infinity]) expect(Number.isNaN(nearestE(v, 'E12'))).toBe(true);
  });
  it('nearestE ist für jeden Normwert jeder Dekade ein Fixpunkt', () => {
    for (let d = -3; d <= 7; d++) {
      for (const v of E24) {
        const x = Number(`${v}e${d}`);
        expect(nearestE(x, 'E24')).toBe(x);
      }
    }
  });
});
