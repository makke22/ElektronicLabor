import { describe, expect, it } from 'vitest';
import { checkAnswer, displayFactor } from './check';
import type { Gap } from '../types';

const gapI: Gap = { id: 'I', label: 'I', unit: 'A', expected: 0.00804, tolerance: 0.02, displayUnit: 'mA' };
const gapIbase: Gap = { id: 'I', label: 'I', unit: 'A', expected: 0.00804, tolerance: 0.02 };
const gapR: Gap = { id: 'R', label: 'R', unit: 'Ω', expected: 100, tolerance: 0.02 };
const gapRk: Gap = { id: 'R', label: 'R', unit: 'Ω', expected: 4700, tolerance: 0.02, displayUnit: 'kΩ' };
const gapU: Gap = { id: 'U', label: 'U', unit: 'V', expected: 9, tolerance: 0.02 };
const gapP: Gap = { id: 'P', label: 'P', unit: 'W', expected: 0.172, tolerance: 0.02, displayUnit: 'mW' };

const status = (g: Gap, input: string) => checkAnswer(g, input).status;

describe('checkAnswer – richtige Eingaben', () => {
  it.each([
    ['8,04 mA', gapI],
    ['8.04 mA', gapI],
    ['8,04mA', gapI],
    ['8.04e-3 A', gapI],
    ['8,04e-3A', gapI],
    ['0,00804 A', gapI],
    ['8,04', gapI], // Zahl ohne Einheit gilt in mA (displayUnit)
    ['8.04', gapI],
    ['8', gapI], // −0,5 %
    ['8,1', gapI],
    ['0,00804', gapIbase], // ohne displayUnit gilt die Grundeinheit A
    ['0.00804', gapIbase],
    ['8,04 mA', gapIbase],
    ['8040 µA', gapIbase],
    ['8040 uA', gapIbase],
    ['  8,04  mA ', gapI],
    ['4,7k', gapRk],
    ['4k7', gapRk],
    ['4,7 kΩ', gapRk],
    ['4700 Ω', gapRk],
    ['4,7', gapRk],
    ['4700 Ohm', gapRk],
    ['9 V', gapU],
    ['9', gapU],
    ['172 mW', gapP],
    ['0,172 W', gapP],
  ])('„%s“ ist richtig', (input, g) => {
    const r = checkAnswer(g, input);
    expect(r.status).toBe('correct');
    expect(r.message).toBe('Richtig!');
    expect(r.relError).toBeLessThanOrEqual(0.02);
  });

  it('liefert den Wert in SI', () => {
    expect(checkAnswer(gapI, '8,04').value).toBeCloseTo(0.00804, 12);
    expect(checkAnswer(gapRk, '4,7').value).toBeCloseTo(4700, 9);
  });
});

describe('checkAnswer – Toleranzgrenzen ±2 % exakt', () => {
  it.each(['102', '98', '102 Ω', '98,0', '0,102 kΩ'])('„%s“ bei Soll 100 Ω ist noch richtig', (input) => {
    expect(status(gapR, input)).toBe('correct');
  });
  it.each(['102,01', '97,99', '102.1'])('„%s“ bei Soll 100 Ω ist knapp daneben', (input) => {
    expect(status(gapR, input)).toBe('close');
  });
  it('Grenze auch bei krummen Sollwerten (8,04 mA · 1,02 = 8,2008 mA)', () => {
    expect(status(gapI, '8,2008')).toBe('correct');
    expect(status(gapI, '7,8792')).toBe('correct');
    expect(status(gapI, '8,21')).toBe('close');
  });
  it('eigene Toleranz der Lücke wird beachtet', () => {
    const g: Gap = { ...gapR, tolerance: 0.05 };
    expect(status(g, '105')).toBe('correct');
    expect(status(g, '106')).toBe('close');
  });
  it('Toleranz 0 fällt auf Standard ±2 % zurück', () => {
    expect(status({ ...gapR, tolerance: 0 }, '101')).toBe('correct');
  });
});

describe('checkAnswer – knapp daneben und falsch', () => {
  it('bis 10 % Abweichung: close mit Hinweis aufs Runden', () => {
    const r = checkAnswer(gapR, '109');
    expect(r.status).toBe('close');
    expect(r.message).toMatch(/rundest du zu früh/);
    expect(status(gapR, '110')).toBe('close');
    expect(status(gapR, '90')).toBe('close');
  });
  it('über 10 %: wrong', () => {
    expect(status(gapR, '111')).toBe('wrong');
    expect(status(gapR, '50')).toBe('wrong');
    expect(status(gapI, '19,1')).toBe('wrong');
    expect(checkAnswer(gapR, '0').status).toBe('wrong');
  });
  it('falsches Vorzeichen: wrong mit eigenem Hinweis', () => {
    const r = checkAnswer(gapR, '-100');
    expect(r.status).toBe('wrong');
    expect(r.message).toMatch(/Vorzeichen/);
    expect(status(gapR, '−100')).toBe('wrong');
  });
  it('verrät den Sollwert nicht', () => {
    for (const input of ['50', '8 A', '109', '9 V']) {
      expect(checkAnswer(gapI, input).message).not.toMatch(/8,04|0,00804/);
    }
  });
});

describe('checkAnswer – Präfix- und Einheitenfehler', () => {
  it('„8 A“ statt „8 mA“ → wrong-unit mit Hinweis auf den Präfix', () => {
    const r = checkAnswer(gapI, '8 A');
    expect(r.status).toBe('wrong-unit');
    expect(r.message).toMatch(/Präfix/);
    expect(r.message).toMatch(/1000-mal zu groß/);
    expect(r.message).toMatch(/Milli/);
  });
  it('„8,04 A“ und „8,04 µA“ → wrong-unit', () => {
    expect(status(gapI, '8,04 A')).toBe('wrong-unit');
    const r = checkAnswer(gapI, '8,04 µA');
    expect(r.status).toBe('wrong-unit');
    expect(r.message).toMatch(/1000-mal zu klein/);
  });
  it('Zahl ohne Einheit in Grundeinheit gedacht, Feld zeigt mA: „0,00804“ → wrong-unit', () => {
    expect(status(gapI, '0,00804')).toBe('wrong-unit');
  });
  it('Faktor 10⁶: „4,7 MΩ“ statt „4,7 kΩ“ ist 1000-mal zu groß, „4,7 Ω“ 1000-mal zu klein', () => {
    expect(status(gapRk, '4,7 MΩ')).toBe('wrong-unit');
    expect(status(gapRk, '4,7 Ω')).toBe('wrong-unit');
    expect(status(gapR, '100 MΩ')).toBe('wrong-unit');
    expect(checkAnswer(gapR, '100 µΩ').message).toMatch(/1000000-mal zu klein/);
  });
  it('andere Einheit („9 A“ für eine Spannung) → wrong-unit mit Größenname', () => {
    const r = checkAnswer(gapU, '9 A');
    expect(r.status).toBe('wrong-unit');
    expect(r.message).toMatch(/einen Strom in A/);
    expect(r.message).toMatch(/eine Spannung in V/);
    expect(status(gapI, '8 V')).toBe('wrong-unit');
    expect(status(gapR, '100 W')).toBe('wrong-unit');
    expect(status(gapI, '8 mV')).toBe('wrong-unit');
  });
});

describe('checkAnswer – leere und unlesbare Eingaben', () => {
  it.each(['', '   '])('„%s“ → empty', (input) => {
    const r = checkAnswer(gapI, input);
    expect(r.status).toBe('empty');
    expect(r.message).toMatch(/mA/);
  });
  it.each(['abc', '8,0,4', 'mA', '8 xyz', '8 kg', '--3'])('„%s“ → unparsable', (input) => {
    const r = checkAnswer(gapI, input);
    expect(r.status).toBe('unparsable');
    expect(r.message).toMatch(/Komma oder Punkt/);
  });
});

describe('displayFactor', () => {
  it('liefert den Präfixfaktor', () => {
    expect(displayFactor('A', 'mA')).toBe(1e-3);
    expect(displayFactor('A', 'µA')).toBe(1e-6);
    expect(displayFactor('Ω', 'kΩ')).toBe(1e3);
    expect(displayFactor('Ω', 'MΩ')).toBe(1e6);
    expect(displayFactor('V', 'V')).toBe(1);
    expect(displayFactor('V')).toBe(1);
  });
  it('wirft bei unbekannter Anzeigeeinheit', () => {
    expect(() => displayFactor('A', 'mV')).toThrow();
    expect(() => displayFactor('A', 'xA')).toThrow();
  });
});

describe('checkAnswer – Energie und Ladung (Superkondensator)', () => {
  const gapE: Gap = { id: 'E', label: 'E', unit: 'J', expected: 312.5, tolerance: 0.02 };
  const gapQ: Gap = { id: 'Q', label: 'Q', unit: 'C', expected: 250, tolerance: 0.02 };
  it('Watt statt Joule: Hinweis nennt die gesuchte Größe', () => {
    const r = checkAnswer(gapE, '312,5 W');
    expect(r.status).toBe('wrong-unit');
    expect(r.message).toContain('Gesucht ist eine Energie in J.');
  });
  it('Farad statt Coulomb: Hinweis auf die Einheit Coulomb', () => {
    const r = checkAnswer(gapQ, '250 F');
    expect(r.status).toBe('wrong-unit');
    expect(r.message).toContain('Gesucht ist eine Ladung in C.');
    expect(r.message).toContain('nicht die Kapazität');
  });
  it('gleichwertige Einheiten: As, mAh, Ws, Wh', () => {
    expect(status(gapQ, '250 As')).toBe('correct');
    expect(status(gapQ, '69,44 mAh')).toBe('correct');
    expect(status(gapE, '312,5 Ws')).toBe('correct');
    expect(status(gapE, '0,0868 Wh')).toBe('correct');
  });
});
