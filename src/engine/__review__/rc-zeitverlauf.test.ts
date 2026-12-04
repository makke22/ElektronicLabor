/**
 * Referenzfälle aus dem Physik-Review Phase 5 (Kondensator): Reihenschaltung mit
 * Anfangsspannungen, unabhängig von analytic/rc.ts hergeleitet.
 */
import { describe, expect, it } from 'vitest';
import type { Circuit } from '../model/types';
import { solveTransient } from '../transient/solve';

/** 12 V, 1 kΩ, C₁ = 10 µF (c → m), C₂ = 40 µF (m → 0) */
function series(u01: number, u02: number): Circuit {
  return {
    id: 'rc-reihe-u0',
    components: [
      { kind: 'vsource', id: 'U1', pos: '1', neg: '0', U: 12 },
      { kind: 'resistor', id: 'R1', a: '1', b: 'c', R: 1000 },
      { kind: 'capacitor', id: 'C1', a: 'c', b: 'm', C: 10e-6, u0: u01 },
      { kind: 'capacitor', id: 'C2', a: 'm', b: '0', C: 40e-6, u0: u02 },
    ],
  };
}

describe('Reihenschaltung mit Anfangsspannungen (Review 1.3)', () => {
  const U = 12;
  const R = 1000;
  const C1 = 10e-6;
  const C2 = 40e-6;
  const Cg = (C1 * C2) / (C1 + C2);
  const tau = R * Cg;

  for (const [u01, u02] of [
    [3, 1],
    [-2, 5],
  ] as const) {
    it(`u₀₁ = ${u01} V, u₀₂ = ${u02} V: u_C1, u_C2 und i an jeder Stützstelle (0,1 % von U bzw. U/R)`, () => {
      const r = solveTransient(series(u01, u02), { tEnd: 5 * tau, steps: 2000 });
      expect(r.ok).toBe(true);
      const c = r.nodeVoltages.get('c')!;
      const m = r.nodeVoltages.get('m')!;
      const i = r.branchCurrents.get('R1')!;
      const I0 = (U - u01 - u02) / R;
      expect(i[0]).toBeCloseTo(I0, 8);
      for (let k = 0; k < r.t.length; k++) {
        const e = Math.exp(-r.t[k]! / tau);
        const dQ = (U - u01 - u02) * Cg * (1 - e);
        expect(Math.abs(c[k]! - m[k]! - (u01 + dQ / C1)) / U).toBeLessThan(1e-3);
        expect(Math.abs(m[k]! - (u02 + dQ / C2)) / U).toBeLessThan(1e-3);
        expect(Math.abs(i[k]! - I0 * e) / (U / R)).toBeLessThan(1e-3);
      }
    });
  }
});
