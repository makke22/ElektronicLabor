/**
 * Referenzfälle aus dem Physik-Review Phase 5 (Spule): Umschalten mit Entladewiderstand,
 * Anfangsstrom, steifer Fall. Unabhängig von analytic/rl.ts hergeleitet.
 */
import { describe, expect, it } from 'vitest';
import { solveDC } from '../mna/solve';
import type { Circuit } from '../model/types';
import { solveTransient } from '../transient/solve';

/** Schaltung wie im Modul: U1, S1 (1 → k), S2 (k → e), R_E (e → 0), R1 (k → a), L1 (a → 0) */
function scene(U: number, R: number, L: number, RE: number, on: boolean, i0: number): Circuit {
  return {
    id: 'rl-review',
    components: [
      { kind: 'vsource', id: 'U1', pos: '1', neg: '0', U },
      { kind: 'switch', id: 'S1', a: '1', b: 'k', closed: on },
      { kind: 'switch', id: 'S2', a: 'k', b: 'e', closed: !on },
      { kind: 'resistor', id: 'RE', a: 'e', b: '0', R: RE },
      { kind: 'resistor', id: 'R1', a: 'k', b: 'a', R },
      { kind: 'inductor', id: 'L1', a: 'a', b: '0', L, i0 },
    ],
  };
}

const maxErr = (f: (k: number) => number) => {
  let m = 0;
  for (let k = 0; k < 2001; k++) m = Math.max(m, Math.abs(f(k)));
  return m;
};

describe('RL-Glied mit Umschalter (Review 1.2)', () => {
  const U = 12;
  const R = 100;
  const L = 1;

  for (const i0 of [0.05, -0.05]) {
    it(`Einschalten mit i₀ = ${i0 * 1000} mA: i und u_L (0,1 %)`, () => {
      const tau = L / R;
      const r = solveTransient(scene(U, R, L, 1000, true, i0), { tEnd: 5 * tau, steps: 2000 });
      expect(r.ok).toBe(true);
      const i = r.branchCurrents.get('L1')!;
      const a = r.nodeVoltages.get('a')!;
      const I = U / R;
      expect(i[0]).toBeCloseTo(i0, 10);
      expect(a[0]).toBeCloseTo(U - i0 * R, 3);
      const ref = (k: number) => I + (i0 - I) * Math.exp(-r.t[k]! / tau);
      expect(maxErr((k) => (i[k]! - ref(k)) / I)).toBeLessThan(1e-3);
      expect(maxErr((k) => (a[k]! - (U - ref(k) * R)) / U)).toBeLessThan(1e-3);
    });
  }

  it('Abschalten: Ströme in R1, S2, R_E gleich, Spannung am offenen S1 = U + i · R_E', () => {
    const RE = 10e3;
    const I = U / R;
    const tau = L / (R + RE);
    const r = solveTransient(scene(U, R, L, RE, false, I), { tEnd: 5 * tau, steps: 2000 });
    expect(r.ok).toBe(true);
    const iL = r.branchCurrents.get('L1')!;
    const iR = r.branchCurrents.get('R1')!;
    const iE = r.branchCurrents.get('RE')!;
    const k1 = r.nodeVoltages.get('k')!;
    const a = r.nodeVoltages.get('a')!;
    expect(a[0]).toBeCloseTo(-I * (R + RE), 1); // −1,21 kV
    for (let k = 0; k < r.t.length; k++) {
      const ref = I * Math.exp(-r.t[k]! / tau);
      expect(Math.abs(iL[k]! - ref) / I).toBeLessThan(1e-3);
      // Kreis L1 (a → 0) → R_E (0 → e, gegen den Zählpfeil) → S2 → R1 (k → a)
      expect(Math.abs(iR[k]! - iL[k]!) / I).toBeLessThan(1e-6);
      expect(Math.abs(iE[k]! + iL[k]!) / I).toBeLessThan(1e-6);
      // Spannung am offenen Schalter S1: φ(1) − φ(k) = U + i · R_E
      expect(Math.abs(U - k1[k]! - (U + iL[k]! * RE)) / (I * RE)).toBeLessThan(1e-3);
    }
  });

  it('steifer Fall 10 kΩ / 10 mH (τ = 1 µs): Einschalten (0,1 %)', () => {
    const R2 = 10e3;
    const L2 = 10e-3;
    const tau = L2 / R2;
    const r = solveTransient(scene(U, R2, L2, 1000, true, 0), { tEnd: 5 * tau, steps: 2000 });
    const i = r.branchCurrents.get('L1')!;
    const I = U / R2;
    expect(maxErr((k) => (i[k]! - I * (1 - Math.exp(-r.t[k]! / tau))) / I)).toBeLessThan(1e-3);
  });

  it('solveDC: Quelle nur über eine Spule kurzgeschlossen → short-circuit', () => {
    const c: Circuit = {
      id: 'rl-kurz',
      components: [
        { kind: 'vsource', id: 'U1', pos: '1', neg: '0', U: 12 },
        { kind: 'inductor', id: 'L1', a: '1', b: '0', L: 1 },
      ],
    };
    expect(solveDC(c).events.some((e) => e.type === 'short-circuit')).toBe(true);
  });
});
