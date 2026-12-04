import { describe, expect, it } from 'vitest';
import type { Circuit, Component } from '../model/types';
import { validateCircuit } from '../model/validate';
import { solveDC } from '../mna/solve';
import { rlDecayCurrent, rlDecayVoltage, rlRiseCurrent, rlRiseVoltage, rlTimeConstant } from '../analytic/rl';
import { solveTransient } from './solve';

const coil = (id: string, a: string, b: string, L: number, i0?: number): Component =>
  i0 === undefined ? { kind: 'inductor', id, a, b, L } : { kind: 'inductor', id, a, b, L, i0 };

/** 12 V, 100 Ω, 1 H → τ = 10 ms, I_end = 120 mA */
const U = 12;
const R = 100;
const L = 1;
const tau = rlTimeConstant(L, R);

function rise(i0?: number): Circuit {
  return {
    id: 'rl-ein',
    components: [
      { kind: 'vsource', id: 'U1', pos: '1', neg: '0', U },
      { kind: 'resistor', id: 'R1', a: '1', b: 'a', R },
      coil('L1', 'a', '0', L, i0),
    ],
  };
}

describe('RL-Glied einschalten', () => {
  for (const steps of [2000, 400]) {
    it(`i(t) und u_L(t) an jeder Stützstelle < 0,1 % von U/R bzw. U (${steps} Schritte über 5 τ)`, () => {
      const r = solveTransient(rise(), { tEnd: 5 * tau, steps });
      expect(r.ok).toBe(true);
      const i = r.branchCurrents.get('L1')!;
      const ua = r.nodeVoltages.get('a')!;
      for (let k = 0; k < r.t.length; k++) {
        const t = r.t[k]!;
        expect(Math.abs(i[k]! - rlRiseCurrent(U, R, L, t)) / (U / R)).toBeLessThan(1e-3);
        expect(Math.abs(ua[k]! - rlRiseVoltage(U, R, L, t)) / U).toBeLessThan(1e-3);
      }
    });
  }

  it('t = 0: Strom 0, die ganze Spannung liegt an der Spule; nach 1 τ 63 %', () => {
    const r = solveTransient(rise(), { tEnd: 5 * tau, steps: 2000 });
    expect(r.branchCurrents.get('L1')![0]).toBe(0);
    expect(r.nodeVoltages.get('a')![0]).toBeCloseTo(U, 4);
    const i1 = r.branchCurrents.get('L1')![400]!;
    expect(i1 / (U / R)).toBeCloseTo(1 - Math.exp(-1), 4);
  });

  it('mit Anfangsstrom: u_L(0) = U − R·i0', () => {
    const r = solveTransient(rise(0.05), { tEnd: 5 * tau, steps: 2000 });
    expect(r.nodeVoltages.get('a')![0]).toBeCloseTo(U - R * 0.05, 4);
    const i = r.branchCurrents.get('L1')!;
    for (let k = 0; k < r.t.length; k += 50)
      expect(Math.abs(i[k]! - rlRiseCurrent(U, R, L, r.t[k]!, 0.05)) / (U / R)).toBeLessThan(1e-3);
  });
});

describe('RL-Glied abschalten (Selbstinduktion)', () => {
  // Spule führt I0 = 120 mA, Abbau über R1 + R_E = 100 Ω + 1 kΩ
  const I0 = 0.12;
  const RE = 1000;
  const c: Circuit = {
    id: 'rl-aus',
    components: [
      { kind: 'resistor', id: 'R1', a: 'k', b: 'a', R },
      coil('L1', 'a', '0', L, I0),
      { kind: 'resistor', id: 'RE', a: 'k', b: '0', R: RE },
    ],
  };
  const Rg = R + RE;
  const tauOff = L / Rg;

  it('Spannungsspitze u_L(0) = −I0 · (R + R_E) = −132 V, weit über der Quellenspannung', () => {
    const r = solveTransient(c, { tEnd: 5 * tauOff, steps: 2000 });
    expect(r.nodeVoltages.get('a')![0]).toBeCloseTo(-I0 * Rg, 3);
    expect(r.branchCurrents.get('L1')![0]).toBe(I0);
  });

  it('i(t) und u_L(t) an jeder Stützstelle < 0,1 %', () => {
    const r = solveTransient(c, { tEnd: 5 * tauOff, steps: 400 });
    const i = r.branchCurrents.get('L1')!;
    const ua = r.nodeVoltages.get('a')!;
    for (let k = 0; k < r.t.length; k++) {
      const t = r.t[k]!;
      expect(Math.abs(i[k]! - rlDecayCurrent(I0, Rg, L, t)) / I0).toBeLessThan(1e-3);
      expect(Math.abs(ua[k]! - rlDecayVoltage(I0, Rg, L, t)) / (I0 * Rg)).toBeLessThan(1e-3);
    }
  });
});

describe('Spule im Gleichstromfall und Validierung', () => {
  it('solveDC: Spule ist ein Kurzschluss, I = U/R', () => {
    const s = solveDC(rise());
    expect(s.branchCurrents.get('L1')).toBeCloseTo(U / R, 6);
    expect(s.nodeVoltages.get('a')).toBeCloseTo(0, 3);
  });

  it('L ≤ 0 und ungültiger Anfangsstrom werden abgewiesen', () => {
    const bad = (x: Component): Circuit => ({ id: 'x', components: [x] });
    expect(validateCircuit(bad(coil('L1', 'a', '0', 0))).ok).toBe(false);
    expect(validateCircuit(bad(coil('L1', 'a', '0', 1, NaN))).ok).toBe(false);
    expect(validateCircuit(bad(coil('L1', 'a', '0', 1, 0.1))).ok).toBe(true);
  });
});
