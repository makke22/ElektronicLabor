import { describe, expect, it } from 'vitest';
import type { Circuit, Component } from '../model/types';
import { validateCircuit } from '../model/validate';
import { solveDC } from '../mna/solve';
import { G, R, V } from '../test-utils/builders';
import {
  parallelCapacitance,
  rcChargeCurrent,
  rcChargeVoltage,
  seriesCapacitance,
  timeConstant,
} from '../analytic/rc';
import { solveTransient } from './solve';

const C = (id: string, a: string, b: string, value: number, u0?: number): Component =>
  u0 === undefined
    ? { kind: 'capacitor', id, a, b, C: value }
    : { kind: 'capacitor', id, a, b, C: value, u0 };

const rel = (a: number, b: number) => Math.abs(a - b) / Math.abs(b);

/** Index des Zeitpunkts t (Raster genau getroffen) */
const at = (ts: Float64Array, t: number) => Math.round((t / ts[ts.length - 1]!) * (ts.length - 1));

describe('RC-Glied laden', () => {
  // 9 V, 1 kΩ, 100 µF → τ = 0,1 s
  const U = 9;
  const Rv = 1000;
  const Cv = 100e-6;
  const tau = timeConstant(Rv, Cv);
  const circuit: Circuit = {
    id: 'rc',
    components: [V('U1', '1', G, U), R('R1', '1', '2', Rv), C('C1', '2', G, Cv)],
  };
  const r = solveTransient(circuit, { tEnd: 5 * tau, steps: 2000 });
  const uc = r.nodeVoltages.get('2')!;
  const ic = r.branchCurrents.get('C1')!;

  it('rechnet ohne Ereignisse', () => {
    expect(r.ok).toBe(true);
    expect(r.events).toEqual([]);
    expect(r.t).toHaveLength(2001);
    expect(r.t[2000]).toBeCloseTo(0.5, 12);
  });

  it('t = 0: u_C = 0, Strom springt auf U/R = 9 mA', () => {
    expect(Math.abs(uc[0]!)).toBeLessThan(1e-4);
    expect(rel(ic[0]!, U / Rv)).toBeLessThan(1e-3);
  });

  it.each([1, 2, 3, 4, 5])('nach %iτ: u_C und i wie analytisch (< 0,1 %)', (n) => {
    const k = at(r.t, n * tau);
    expect(rel(uc[k]!, rcChargeVoltage(U, Rv, Cv, n * tau))).toBeLessThan(1e-3);
    expect(rel(ic[k]!, rcChargeCurrent(U, Rv, Cv, n * tau))).toBeLessThan(1e-3);
  });

  it('1τ ≈ 63 %, 5τ ≈ 99 %', () => {
    expect(uc[at(r.t, tau)]! / U).toBeCloseTo(0.632, 3);
    expect(uc[at(r.t, 5 * tau)]! / U).toBeCloseTo(0.993, 3);
  });

  it('Strom durch R gleich Strom in den Kondensator, Quelle gibt ihn ab', () => {
    const k = at(r.t, tau);
    expect(rel(r.branchCurrents.get('R1')![k]!, ic[k]!)).toBeLessThan(1e-9);
    expect(rel(r.branchCurrents.get('U1')![k]!, ic[k]!)).toBeLessThan(1e-9);
  });

  it('jede Stützstelle im gesamten Verlauf < 0,1 % (Spannung) bzw. 0,1 % vom Anfangsstrom', () => {
    for (let k = 0; k < r.t.length; k++) {
      const tk = r.t[k]!;
      expect(Math.abs(uc[k]! - rcChargeVoltage(U, Rv, Cv, tk))).toBeLessThan(1e-3 * U);
      expect(Math.abs(ic[k]! - rcChargeCurrent(U, Rv, Cv, tk))).toBeLessThan(1e-3 * (U / Rv));
    }
  });
});

describe('RC-Glied entladen', () => {
  it('von 12 V über 4,7 kΩ, 47 µF: u_C = U0·e^(−t/τ), Strom aus dem Kondensator negativ', () => {
    const U0 = 12;
    const Rv = 4700;
    const Cv = 47e-6;
    const tau = Rv * Cv;
    const r = solveTransient(
      { id: 'rc-ent', components: [R('R1', '1', G, Rv), C('C1', '1', G, Cv, U0)] },
      { tEnd: 5 * tau },
    );
    const uc = r.nodeVoltages.get('1')!;
    const ic = r.branchCurrents.get('C1')!;
    expect(rel(uc[0]!, U0)).toBeLessThan(1e-5);
    expect(rel(ic[0]!, -U0 / Rv)).toBeLessThan(1e-3);
    for (const n of [1, 2, 3, 5]) {
      const k = at(r.t, n * tau);
      expect(rel(uc[k]!, rcChargeVoltage(0, Rv, Cv, n * tau, U0))).toBeLessThan(1e-3);
      expect(rel(ic[k]!, rcChargeCurrent(0, Rv, Cv, n * tau, U0))).toBeLessThan(1e-3);
    }
  });
});

describe('Ersatzkapazität', () => {
  const U = 10;
  const Rv = 1000;
  it('zwei Kondensatoren parallel: τ = R·(C₁ + C₂)', () => {
    const Cs = [22e-6, 47e-6];
    const tau = Rv * parallelCapacitance(Cs);
    const r = solveTransient(
      {
        id: 'cp',
        components: [
          V('U1', '1', G, U),
          R('R1', '1', '2', Rv),
          C('C1', '2', G, Cs[0]!),
          C('C2', '2', G, Cs[1]!),
        ],
      },
      { tEnd: 3 * tau },
    );
    expect(r.ok).toBe(true);
    const k = at(r.t, tau);
    expect(rel(r.nodeVoltages.get('2')![k]!, U * (1 - Math.exp(-1)))).toBeLessThan(1e-3);
    // Ladung teilt sich im Verhältnis der Kapazitäten
    expect(rel(r.branchCurrents.get('C2')![k]! / r.branchCurrents.get('C1')![k]!, 47 / 22)).toBeLessThan(
      1e-6,
    );
  });

  it('zwei Kondensatoren in Reihe: τ = R·C₁C₂/(C₁ + C₂), Spannungen umgekehrt zu C', () => {
    const Cs = [10e-6, 40e-6];
    const tau = Rv * seriesCapacitance(Cs);
    const r = solveTransient(
      {
        id: 'cs',
        components: [
          V('U1', '1', G, U),
          R('R1', '1', '2', Rv),
          C('C1', '2', '3', Cs[0]!),
          C('C2', '3', G, Cs[1]!),
        ],
      },
      { tEnd: 5 * tau },
    );
    const k = at(r.t, 2 * tau);
    const u2 = r.nodeVoltages.get('2')![k]!;
    const u3 = r.nodeVoltages.get('3')![k]!;
    expect(rel(u2, U * (1 - Math.exp(-2)))).toBeLessThan(1e-3);
    // U_C1 : U_C2 = C2 : C1 = 4 : 1
    expect(rel((u2 - u3) / u3, 4)).toBeLessThan(1e-6);
    expect(seriesCapacitance(Cs)).toBeCloseTo(8e-6, 12);
  });
});

describe('Sonderfälle', () => {
  it('Gleichstrom: Kondensator ist offen, im eingeschwungenen Zustand liegt U an ihm', () => {
    const sol = solveDC({
      id: 'dc',
      components: [V('U1', '1', G, 9), R('R1', '1', '2', 1000), C('C1', '2', G, 1e-6)],
    });
    expect(sol.branchCurrents.get('C1')).toBe(0);
    expect(sol.nodeVoltages.get('2')).toBeCloseTo(9, 9);
  });

  it('ungültige Optionen: ok = false, keine Werte', () => {
    const c: Circuit = { id: 'x', components: [R('R1', '1', G, 1)] };
    for (const o of [
      { tEnd: 0 },
      { tEnd: -1 },
      { tEnd: NaN },
      { tEnd: 1, steps: 0 },
      { tEnd: 1, steps: 1.5 },
    ]) {
      const r = solveTransient(c, o);
      expect(r.ok).toBe(false);
      expect(r.t).toHaveLength(0);
    }
  });

  it('Validierung: C muss > 0 sein, u0 eine Zahl', () => {
    expect(validateCircuit({ id: 'v', components: [C('C1', '1', G, 0)] }).ok).toBe(false);
    expect(validateCircuit({ id: 'v', components: [C('C1', '1', G, 1e-6, NaN)] }).ok).toBe(false);
  });

  it('Kondensator ohne Entladewiderstand hält seine Spannung; Ereignisse nur einmal', () => {
    const r = solveTransient(
      { id: 'hold', components: [C('C1', '1', G, 1e-6, 5), R('R1', '2', '3', 100)] },
      { tEnd: 1, steps: 50 },
    );
    const u = r.nodeVoltages.get('1')!;
    expect(rel(u[50]!, 5)).toBeLessThan(1e-9);
    const floating = r.events.filter((e) => e.type === 'floating-node');
    expect(floating.length).toBe(2);
  });
});
