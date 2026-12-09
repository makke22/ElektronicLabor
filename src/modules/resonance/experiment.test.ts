import { describe, expect, it } from 'vitest';
import { criticalResistance, resonanceFrequency } from '../../engine';
import {
  F0_INDEX,
  F_POINTS,
  fAt,
  freeRun,
  freeSnapshot,
  GEN,
  PER_PERIOD,
  resonanceRun,
  STEPS,
} from './experiment';

const base = { U0: 10, R: 0, L: 1, C: 10e-6 };

describe('freeRun', () => {
  it('ohne R bleibt die Energie erhalten und pendelt zwischen C und L', () => {
    const r = freeRun(base);
    expect(r.t).toHaveLength(STEPS + 1);
    expect(r.W0).toBeCloseTo(0.5 * 10e-6 * 100, 12);
    for (let k = 0; k <= STEPS; k += 7) {
      expect(r.WC[k]! + r.WL[k]! + r.WR[k]!).toBeCloseTo(r.W0, 9);
    }
    const q = PER_PERIOD / 4;
    expect(r.WL[q]! / r.W0).toBeCloseTo(1, 6);
    expect(r.uC[PER_PERIOD]!).toBeCloseTo(10, 6);
  });

  it('mit R: Energiebilanz W_C + W_L + W_R = W₀, Energie nimmt ab', () => {
    const r = freeRun({ ...base, R: 47 });
    expect(r.damping).toBe('underdamped');
    for (let k = 0; k <= STEPS; k += 13) {
      expect((r.WC[k]! + r.WL[k]! + r.WR[k]!) / r.W0).toBeCloseTo(1, 3);
    }
    expect(r.WC[STEPS]! + r.WL[STEPS]!).toBeLessThan(r.W0 * 0.5);
  });

  it('Grenzwiderstand und Kriechfall', () => {
    expect(freeRun(base).Rc).toBeCloseTo(criticalResistance(1, 10e-6), 9);
    expect(freeRun({ ...base, R: 1000 }).damping).toBe('overdamped');
  });

  it('Momentaufnahme: Strom im Kondensator ist −i', () => {
    const r = freeRun(base);
    const s = freeSnapshot(base, 'swing', r, 10);
    expect(s.branchCurrents.get('C1')).toBeCloseTo(-r.i[10]!, 12);
  });
});

describe('resonanceRun', () => {
  it('Frequenzraster: Index F0_INDEX ist f₀, Bereich 0,2 … 3 f₀', () => {
    const r = resonanceRun({ kind: 'series', ...base });
    expect(r.points).toHaveLength(F_POINTS + 1);
    expect(r.points[F0_INDEX]!.f).toBeCloseTo(resonanceFrequency(1, 10e-6), 9);
    expect(fAt(r.f0, F_POINTS) / r.f0).toBeCloseTo(3, 12);
  });

  it('Reihe: Strommaximum bei f₀, I = U/(Ri + R)', () => {
    const r = resonanceRun({ kind: 'series', ...base, R: 100 });
    const I = r.points.map((p) => p.I);
    expect(I.indexOf(Math.max(...I))).toBe(F0_INDEX);
    expect(r.points[F0_INDEX]!.I).toBeCloseTo(GEN.U / (GEN.Ri + 100), 9);
  });

  it('Parallel: Generatorstrom minimal und Spannung maximal bei f₀', () => {
    const r = resonanceRun({ kind: 'parallel', ...base, R: 220 });
    expect(r.points[F0_INDEX]!.I).toBeCloseTo(GEN.U / (GEN.Ri + GEN.RV + 220), 9);
    const I = r.points.map((p) => p.I);
    const U = r.points.map((p) => p.UC);
    expect(I.indexOf(Math.min(...I))).toBe(F0_INDEX);
    expect(U.indexOf(Math.max(...U))).toBe(F0_INDEX);
  });

  it('Güte: Reihe √(L/C)/(Ri + R), parallel ohne R_p (Ri + RV)·√(C/L)', () => {
    expect(resonanceRun({ kind: 'series', ...base }).Q).toBeCloseTo(Math.sqrt(1 / 10e-6) / 50, 9);
    expect(resonanceRun({ kind: 'parallel', ...base }).Q).toBeCloseTo(1050 * Math.sqrt(10e-6), 9);
  });
});
