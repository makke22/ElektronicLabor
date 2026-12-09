import { describe, expect, it } from 'vitest';
import { acRead, FREQUENCIES, KOFFER_C, type AcParams } from './acExperiment';

const ideal = (fig: AcParams['fig'], over: Partial<AcParams> = {}): AcParams => ({
  fig,
  U: 3,
  f: 1000,
  C: KOFFER_C,
  realistic: false,
  ...over,
});

describe('acRead', () => {
  it('Abb. 4 ideal: Werte aus dem Arbeitsblatt', () => {
    const r = acRead(ideal('ac-series'));
    expect(r.pairs['A–B']).toBeCloseTo(1.9, 2);
    expect(r.pairs['B–C']).toBeCloseTo(1.375, 2);
    expect(r.pairs['C–D']).toBeCloseTo(0.644, 2);
    expect(r.pairs['D–E']).toBeCloseTo(0.302, 2);
    expect(r.pairs['B–E']).toBeCloseTo(2.32, 2);
    expect(r.pairs['A–E']).toBeCloseTo(3, 6);
    expect(r.terminal).toBeCloseTo(3, 6);
    expect(r.iTotal * 1000).toBeCloseTo(1.9, 2);
  });

  it('Abb. 5 ideal: Ströme 4,15 / 8,86 / 18,85 / 31,86 mA', () => {
    const r = acRead(ideal('ac-parallel'));
    expect(r.i.map((i) => Number((i * 1000).toFixed(2)))).toEqual([4.15, 8.86, 18.85]);
    expect(Number((r.iTotal * 1000).toFixed(2))).toBe(31.86);
    expect(r.uC).toBeCloseTo(3, 6);
  });

  it('realistisch: Innenwiderstand senkt die Klemmenspannung, Amperemeter mit Shunt', () => {
    const r = acRead(ideal('ac-parallel', { realistic: true }));
    expect(r.terminal).toBeLessThan(3);
    expect(r.uC).toBeLessThan(r.terminal);
    const s = acRead(ideal('ac-series', { realistic: true }));
    expect(s.terminal).toBeLessThan(3);
    // doppelte Frequenz: doppelter Strom im Parallelzweig (ideal)
    const r2 = acRead(ideal('ac-parallel', { f: 2000 }));
    expect(r2.iTotal / acRead(ideal('ac-parallel')).iTotal).toBeCloseTo(2, 6);
  });

  it('Frequenzen 1-2-5 von 10 Hz bis 5 MHz', () => {
    expect(FREQUENCIES[0]).toBe(10);
    expect(FREQUENCIES).toContain(1000);
    expect(FREQUENCIES.at(-1)).toBe(5e6);
  });
});
