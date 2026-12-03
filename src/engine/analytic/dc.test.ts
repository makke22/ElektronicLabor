import { describe, expect, it } from 'vitest';
import { currentDivider, parallelResistance, seriesResistance, voltageDivider } from './dc';

describe('analytische DC-Referenzen', () => {
  it('Reihe und Parallel', () => {
    expect(seriesResistance([100, 220, 330])).toBe(650);
    expect(seriesResistance([])).toBe(0);
    expect(parallelResistance([100, 100])).toBeCloseTo(50, 12);
    expect(parallelResistance([100, 200, 300])).toBeCloseTo(600 / 11, 12);
    expect(parallelResistance([100, 0])).toBe(0);
    expect(parallelResistance([])).toBe(Infinity);
  });
  it('Spannungs- und Stromteiler', () => {
    expect(voltageDivider(12, 1000, 2000)).toBeCloseTo(8, 12);
    expect(currentDivider(0.03, 100, 200)).toBeCloseTo(0.02, 12);
    // Teilströme ergeben zusammen den Gesamtstrom
    expect(currentDivider(1, 470, 1000) + currentDivider(1, 1000, 470)).toBeCloseTo(1, 12);
  });
});
