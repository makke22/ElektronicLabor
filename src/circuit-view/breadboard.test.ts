import { describe, expect, it } from 'vitest';
import { GROUND, solveDC } from '../engine';
import { BOARD_FAULTS, boardCircuit, boardLayout, holeAt, holesOfStrip, stripOf } from './breadboard';

const current = (kind: 'series' | 'parallel', fault: (typeof BOARD_FAULTS)[number]) => {
  const sol = solveDC(boardCircuit(boardLayout(kind, [1000, 2200], 9, fault)));
  return { I: Math.abs(sol.branchCurrents.get('U1') ?? 0), sol };
};
const rel = (a: number, b: number) => Math.abs(a - b) / b;

describe('Steckbrett: Kontaktreihen', () => {
  it('a–e und f–j einer Spalte sind getrennte Knoten, Schienen durchgehend', () => {
    expect(stripOf('a7')).toBe('o7');
    expect(stripOf('e7')).toBe('o7');
    expect(stripOf('f7')).toBe('u7');
    expect(stripOf('tp1')).toBe(stripOf('tp16'));
    expect(stripOf('tm5')).toBe(GROUND);
    expect(holesOfStrip('o7')).toEqual(['a7', 'b7', 'c7', 'd7', 'e7']);
    expect(holesOfStrip('u3')).toHaveLength(5);
    expect(holesOfStrip(GROUND)).toHaveLength(16);
  });

  it('Lochraster 24 Einheiten, Mittelsteg zwischen e und f', () => {
    expect(holeAt('a2').x - holeAt('a1').x).toBe(24);
    expect(holeAt('f1').y - holeAt('e1').y).toBe(48);
    expect(() => holeAt('k1' as never)).toThrow(RangeError);
    expect(() => holeAt('a17')).toThrow(RangeError);
  });
});

describe('Steckbrett: Aufbauten (analytisch, 0,1 %)', () => {
  it('Reihenschaltung richtig: I = U / (R₁ + R₂)', () => {
    expect(rel(current('series', 'none').I, 9 / 3200)).toBeLessThan(1e-3);
  });
  it('Reihe, R₂ mit beiden Beinen in einer Kontaktreihe: R₂ kurzgeschlossen, I = U / R₁', () => {
    const { I, sol } = current('series', 'same-strip');
    expect(rel(I, 9 / 1000)).toBeLessThan(1e-3);
    expect(Math.abs(sol.branchCurrents.get('R2') ?? 0)).toBeLessThan(1e-9);
  });
  it('Reihe, Rückleiter über den Mittelsteg: Kreis offen, I = 0', () => {
    expect(current('series', 'across-gap').I).toBeLessThan(1e-9);
  });
  it('Parallelschaltung richtig: I = U/R₁ + U/R₂', () => {
    expect(rel(current('parallel', 'none').I, 9 / 1000 + 9 / 2200)).toBeLessThan(1e-3);
  });
  it('Parallel, R₂ in einer Kontaktreihe: nur R₁ führt Strom', () => {
    const { I, sol } = current('parallel', 'same-strip');
    expect(rel(I, 9 / 1000)).toBeLessThan(1e-3);
    expect(Math.abs(sol.branchCurrents.get('R2') ?? 0)).toBeLessThan(1e-9);
  });
  it('Parallel, Rückleiter über den Mittelsteg: I = 0', () => {
    expect(current('parallel', 'across-gap').I).toBeLessThan(1e-9);
  });
});
