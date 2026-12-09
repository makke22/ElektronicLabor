/**
 * Referenzwerte des Arbeitsblatts „Der Superkondensator“, Stufe 3a und Bonus (Oszilloskop),
 * docs/aufgaben/superkondensator-anweisung.md Abschnitt 6, im Idealmodus.
 * Toleranz laut Anweisung: 0,5 % bei den Wechselstromwerten.
 */
import { describe, expect, it } from 'vitest';
import { capacitanceFromReactance, capacitiveReactance, rcWave } from '../analytic/ac';
import { seriesCapacitance, parallelCapacitance } from '../analytic/rc';
import { cabs, csub } from '../ac/complex';
import { solveAC } from '../ac/solve';
import type { Circuit, Component } from '../model/types';

const F = 1000;
const C1 = 0.22e-6;
const C2 = 0.47e-6;
const C3 = 1.0e-6;
const near = (v: number, ref: number) => expect(Math.abs(v - ref) / ref).toBeLessThan(0.005);
const amm = (id: string, plus: string, com: string): Component => ({
  kind: 'meter',
  id,
  plus,
  com,
  mode: 'A_DC_mA',
  range: 0.2,
  shunt: 0,
  fuse: null,
});

/** Abb. 4: Generator 3 V → R_M 1 kΩ (A–B) → C₁ (B–C) → C₂ (C–D) → C₃ (D–E) */
const reihe: Circuit = {
  id: 'abb4',
  components: [
    { kind: 'vsource', id: 'G', pos: 'A', neg: 'E', U: 3 },
    { kind: 'wire', id: 'W', a: 'E', b: '0' },
    { kind: 'resistor', id: 'RM', a: 'A', b: 'B', R: 1000 },
    { kind: 'capacitor', id: 'C1', a: 'B', b: 'C', C: C1 },
    { kind: 'capacitor', id: 'C2', a: 'C', b: 'D', C: C2 },
    { kind: 'capacitor', id: 'C3', a: 'D', b: 'E', C: C3 },
  ],
};

/** Abb. 5: Generator 3 V, Gesamtstrom und je Zweig ein Amperemeter */
const parallel: Circuit = {
  id: 'abb5',
  components: [
    { kind: 'vsource', id: 'G', pos: 'g', neg: '0', U: 3 },
    amm('Iges', 'g', '1'),
    amm('I1', '1', 'a'),
    amm('I2', '1', 'b'),
    amm('I3', '1', 'c'),
    { kind: 'capacitor', id: 'C1', a: 'a', b: '0', C: C1 },
    { kind: 'capacitor', id: 'C2', a: 'b', b: '0', C: C2 },
    { kind: 'capacitor', id: 'C3', a: 'c', b: '0', C: C3 },
  ],
};

describe('Stufe 3a – Reihe (Abb. 4)', () => {
  const s = solveAC(reihe, F);
  const u = (a: string, b: string) => cabs(csub(s.nodeVoltages.get(a)!, s.nodeVoltages.get(b)!));
  const I = cabs(s.branchCurrents.get('RM')!);

  it('Spannungen A–B, B–C, C–D, D–E, B–E', () => {
    expect(s.ok).toBe(true);
    near(u('A', 'B'), 1.9);
    near(u('B', 'C'), 1.375);
    near(u('C', 'D'), 0.6436);
    near(u('D', 'E'), 0.3025);
    near(u('B', 'E'), 2.322);
    // auf zwei Stellen wie in der Tabelle
    expect(u('A', 'B').toFixed(2)).toBe('1.90');
    expect(u('B', 'C').toFixed(2)).toBe('1.37');
    expect(u('C', 'D').toFixed(2)).toBe('0.64');
    expect(u('D', 'E').toFixed(2)).toBe('0.30');
    expect(u('B', 'E').toFixed(2)).toBe('2.32');
  });

  it('Strom 1,90 mA überall gleich, X_C = U/I und C = 1/(2π·f·X_C)', () => {
    expect((I * 1000).toFixed(2)).toBe('1.90');
    for (const id of ['C1', 'C2', 'C3']) expect(cabs(s.branchCurrents.get(id)!)).toBeCloseTo(I, 12);
    near(u('B', 'C') / I, 723);
    near(u('C', 'D') / I, 339);
    near(u('D', 'E') / I, 159);
    near(u('B', 'E') / I, 1221);
    near(capacitanceFromReactance(F, u('B', 'E') / I), 0.13e-6);
    near(seriesCapacitance([C1, C2, C3]), 0.1304e-6);
  });

  it('U = √(U_R² + U_C ges²) ≈ 3 V (90° verschoben)', () => {
    near(Math.hypot(u('A', 'B'), u('B', 'E')), 3);
    expect(u('A', 'B') + u('B', 'E')).toBeGreaterThan(4);
  });
});

describe('Stufe 3a – Parallel (Abb. 5)', () => {
  const s = solveAC(parallel, F);
  const i = (id: string) => cabs(s.branchCurrents.get(id)!) * 1000;

  it('Ströme 4,15 / 8,86 / 18,85 / 31,86 mA', () => {
    near(i('I1'), 4.147);
    near(i('I2'), 8.859);
    near(i('I3'), 18.85);
    near(i('Iges'), 31.86);
    expect(i('I1').toFixed(2)).toBe('4.15');
    expect(i('I2').toFixed(2)).toBe('8.86');
    expect(i('I3').toFixed(2)).toBe('18.85');
    expect(i('Iges').toFixed(2)).toBe('31.86');
  });

  it('X_C 723 / 339 / 159 / 94 Ω und C_ges 1,69 µF', () => {
    near(3 / (i('I1') / 1000), 723.4);
    near(3 / (i('I2') / 1000), 338.6);
    near(3 / (i('I3') / 1000), 159.2);
    near(3 / (i('Iges') / 1000), 94.17);
    near(capacitanceFromReactance(F, 3 / (i('Iges') / 1000)), 1.69e-6);
    near(parallelCapacitance([C1, C2, C3]), 1.69e-6);
    near(capacitiveReactance(F, C1), 723.4);
  });
});

describe('Bonus – Oszilloskop (Abb. 8)', () => {
  it('Rechteck 6 V, 100 Hz an 4,7 kΩ und 0,22 µF: τ = 1,034 ms, u_C(2 ms) ≈ 5,13 V', () => {
    const tau = 4700 * 0.22e-6;
    expect(tau * 1000).toBeCloseTo(1.034, 3);
    const wave = rcWave({ wave: 'square', Uss: 6, f: 100, R: 4700, C: 0.22e-6 });
    near(wave(0.002).uC, 5.13);
    // nach einer Zeitkonstante 63 % (vom eingeschwungenen Anfangswert aus)
    const lo = wave(0).uC;
    near((wave(tau).uC - lo) / (6 - lo), 1 - Math.exp(-1));
    // nach 5 τ praktisch voll, in der zweiten Halbperiode wieder entladen
    expect(wave(0.005 - 1e-9).uC).toBeGreaterThan(5.95);
    expect(wave(0.01 - 1e-9).uC).toBeLessThan(0.05);
  });
});
