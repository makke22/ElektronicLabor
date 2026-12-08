/**
 * Referenzwerte des Arbeitsblatts „Der Superkondensator“ (docs/aufgaben/superkondensator-anweisung.md,
 * Abschnitt 6) im Idealmodus: Netzlisten direkt gebaut, gerechnet mit solveTransient.
 * Toleranz laut Anweisung: 0,002 V bzw. 0,1 mA.
 */
import { describe, expect, it } from 'vitest';
import { supercapLedCurrent, supercapShortCurrent, SUPERCAP, SUPERCAP_R_LEAK } from '../devices/supercap';
import { ledVoltage } from '../led/spec';
import type { Circuit, Component } from '../model/types';
import { solveTransient } from '../transient/solve';

const MIN = 60;
const idealAmmeter = (id: string, plus: string, com: string): Component => ({
  kind: 'meter',
  id,
  plus,
  com,
  mode: 'A_DC_mA',
  range: 0.2,
  shunt: 0,
  fuse: null,
});

/** Abb. 1: Netzgerät 2,5 V → R_V 22 Ω → Amperemeter → Supercap 100 F (entladen) */
const laden: Circuit = {
  id: 'abb1',
  components: [
    { kind: 'vsource', id: 'U1', pos: '1', neg: '0', U: 2.5 },
    { kind: 'resistor', id: 'RV', a: '1', b: '2', R: 22 },
    idealAmmeter('A1', '2', 'c'),
    { kind: 'capacitor', id: 'C1', a: 'c', b: '0', C: 100 },
  ],
};

/** Abb. 2: Supercap 2,5 V → S (zu) → R_E 22 Ω → Amperemeter → zurück */
const entladen: Circuit = {
  id: 'abb2',
  components: [
    { kind: 'capacitor', id: 'C1', a: 'c', b: '0', C: 100, u0: 2.5 },
    { kind: 'switch', id: 'S1', a: 'c', b: '1', closed: true },
    { kind: 'resistor', id: 'RE', a: '1', b: '2', R: 22 },
    idealAmmeter('A1', '2', '0'),
  ],
};

const at = (arr: Float64Array, tMin: number, h: number) => arr[Math.round((tMin * MIN) / h)]!;

describe('Stufe 1 – Laden (Abb. 1)', () => {
  const REF = [
    [0, 0.0, 113.6],
    [2, 0.133, 107.6],
    [4, 0.258, 101.9],
    [6, 0.377, 96.5],
    [8, 0.49, 91.4],
    [10, 0.597, 86.5],
  ] as const;
  const r = solveTransient(laden, { tEnd: 10 * MIN, steps: 600 });
  it.each(REF)('t = %i min: U_C = %f V, I = %f mA', (t, uc, imA) => {
    expect(r.ok).toBe(true);
    expect(Math.abs(at(r.nodeVoltages.get('c')!, t, 1) - uc)).toBeLessThanOrEqual(0.002);
    expect(Math.abs(at(r.branchCurrents.get('A1')!, t, 1) * 1000 - imA)).toBeLessThanOrEqual(0.1);
    // U_R = U − U_C
    expect(Math.abs(2.5 - at(r.nodeVoltages.get('c')!, t, 1) - (2.5 - uc))).toBeLessThanOrEqual(0.002);
  });
  it('τ = 2200 s = 36,7 min, I₀ = 113,6 mA, 5 τ = 3,1 h', () => {
    expect(22 * SUPERCAP.C).toBe(2200);
    expect((5 * 2200) / 3600).toBeCloseTo(3.06, 2);
  });
});

describe('Stufe 2B – Entladen (Abb. 2)', () => {
  const REF = [
    [0, 2.5, 113.6],
    [2, 2.367, 107.6],
    [4, 2.242, 101.9],
    [6, 2.123, 96.5],
    [8, 2.01, 91.4],
    [10, 1.903, 86.5],
  ] as const;
  const r = solveTransient(entladen, { tEnd: 10 * MIN, steps: 600 });
  const rl = solveTransient(laden, { tEnd: 10 * MIN, steps: 600 });
  it.each(REF)('t = %i min: U_C = %f V, |I| = %f mA, Summe mit Laden 2,50 V', (t, uc, imA) => {
    const u = at(r.nodeVoltages.get('c')!, t, 1);
    expect(Math.abs(u - uc)).toBeLessThanOrEqual(0.002);
    expect(Math.abs(Math.abs(at(r.branchCurrents.get('A1')!, t, 1)) * 1000 - imA)).toBeLessThanOrEqual(0.1);
    expect(Math.abs(u + at(rl.nodeVoltages.get('c')!, t, 1) - 2.5)).toBeLessThanOrEqual(0.002);
  });
  it('τ aus der Messung bei 10 min ≈ 2200 s', () => {
    expect(-600 / Math.log(1.903 / 2.5)).toBeCloseTo(2200, -1);
  });
});

describe('Stufe 2A – LED blau (Abb. 3)', () => {
  /** vorgeladener Supercap → S → R_V 33 Ω → LED (U_F = 2,3 V bei 20 mA) */
  const led = (uf: number): Circuit => ({
    id: 'abb3',
    components: [
      { kind: 'capacitor', id: 'C1', a: 'c', b: '0', C: 100, u0: 2.5 },
      { kind: 'switch', id: 'S1', a: 'c', b: '1', closed: true },
      { kind: 'resistor', id: 'RV', a: '1', b: '2', R: 33 },
      { kind: 'led', id: 'D1', a: '2', b: '0', color: 'blue', uf },
    ],
  });
  it('Kennlinie: U_D(20 mA) = U_F, n·U_T ≈ 0,0517 V', () => {
    expect(ledVoltage('blue', 0.02, 2.3)).toBeCloseTo(2.3, 6);
    expect(ledVoltage('blue', 0.02 * Math.E, 2.3) - 2.3).toBeCloseTo(0.0517, 3);
  });
  it('I₀ ≈ 7,6 mA (U_F 2,3 V), 12,8 mA (2,1 V), 3,0 mA (2,5 V)', () => {
    for (const [uf, i0] of [
      [2.3, 7.6],
      [2.1, 12.8],
      [2.5, 3.0],
    ] as const) {
      const r = solveTransient(led(uf), { tEnd: 1, steps: 1 });
      expect(Math.abs(r.branchCurrents.get('D1')![0]! * 1000 - i0), `U_F ${uf} V`).toBeLessThanOrEqual(0.1);
    }
  });
  it('gut sichtbar (> 3 mA) bis ca. 68 min, schwach (> 1 mA) bis ca. 186 min (±30 %)', () => {
    const h = 6;
    const r = solveTransient(led(2.3), { tEnd: 4 * 3600, steps: (4 * 3600) / h });
    const i = r.branchCurrents.get('D1')!;
    const u = r.nodeVoltages.get('c')!;
    const tUntil = (lim: number) => i.findIndex((x) => x < lim) * h;
    const t3 = tUntil(0.003) / MIN;
    const t1 = tUntil(0.001) / MIN;
    expect(t3).toBeGreaterThan(68 * 0.7);
    expect(t3).toBeLessThan(68 * 1.3);
    expect(t1).toBeGreaterThan(186 * 0.7);
    expect(t1).toBeLessThan(186 * 1.3);
    expect(u[tUntil(0.003) / h]!).toBeCloseTo(2.3, 1);
    expect(u[tUntil(0.001) / h]!).toBeCloseTo(2.18, 1);
  });
});

describe('Stufe 3b – zwei Supercaps, U_C nach 5 min', () => {
  const run = (caps: Component[], node = 'c') => {
    const c: Circuit = {
      id: 'abb6-7',
      components: [
        { kind: 'vsource', id: 'U1', pos: '1', neg: '0', U: 2.5 },
        { kind: 'resistor', id: 'RV', a: '1', b: 'c', R: 22 },
        ...caps,
      ],
    };
    const r = solveTransient(c, { tEnd: 5 * MIN, steps: 300 });
    return (n = node) => r.nodeVoltages.get(n)!.at(-1)!;
  };
  it('Einzel 0,319 V · parallel 0,165 V · Reihe 0,597 V, je Supercap ≈ 0,298 V', () => {
    expect(
      Math.abs(run([{ kind: 'capacitor', id: 'C1', a: 'c', b: '0', C: 100 }])() - 0.319),
    ).toBeLessThanOrEqual(0.002);
    const par = run([
      { kind: 'capacitor', id: 'C1', a: 'c', b: '0', C: 100 },
      { kind: 'capacitor', id: 'C2', a: 'c', b: '0', C: 100 },
    ]);
    expect(Math.abs(par() - 0.165)).toBeLessThanOrEqual(0.002);
    const ser = run([
      { kind: 'capacitor', id: 'C1', a: 'c', b: 'm', C: 100 },
      { kind: 'capacitor', id: 'C2', a: 'm', b: '0', C: 100 },
    ]);
    expect(Math.abs(ser() - 0.597)).toBeLessThanOrEqual(0.002);
    expect(Math.abs(ser('m') - 0.298)).toBeLessThanOrEqual(0.002);
    expect(Math.abs(ser() - ser('m') - 0.298)).toBeLessThanOrEqual(0.002);
  });
});

describe('Bonus und Datenblatt', () => {
  it('E = 312,5 J, Q = 250 As ≈ 69 mAh, t = 5000 s bei 10 mA und ΔU = 0,5 V, I_k ≈ 71 A', () => {
    expect(0.5 * SUPERCAP.C * 2.5 ** 2).toBe(312.5);
    expect(SUPERCAP.C * 2.5).toBe(250);
    expect((250 / 3.6).toFixed(0)).toBe('69');
    expect((SUPERCAP.C * 0.5) / 0.01).toBe(5000);
    expect(supercapShortCurrent(2.5)).toBeCloseTo(71.4, 1);
  });
  it('Leckwiderstand ≈ 8,33 kΩ', () => {
    expect(SUPERCAP_R_LEAK).toBeCloseTo(8333, 0);
  });
  it('Oszilloskop: τ = 1,034 ms, u_C(2 ms) = 5,13 V', () => {
    const tau = 4700 * 0.22e-6;
    expect(tau * 1000).toBeCloseTo(1.034, 3);
    expect(6 * (1 - Math.exp(-0.002 / tau))).toBeCloseTo(5.13, 2);
  });
});

describe('Amperemeter mit eigenem Innenwiderstand', () => {
  it('realistisch 0,83 Ω: I₀ = 2,5 V / 22,83 Ω', () => {
    const c: Circuit = {
      ...laden,
      components: laden.components.map((x) => (x.kind === 'meter' ? { ...x, shunt: 0.83 } : x)),
    };
    const r = solveTransient(c, { tEnd: 1, steps: 1 });
    expect(r.branchCurrents.get('A1')![0]!).toBeCloseTo(2.5 / 22.83, 6);
  });
});

describe('LED direkt am Supercap (ohne Vorwiderstand)', () => {
  it('Kennlinie begrenzt den Strom: etwa 1 A ideal, 0,64 A mit ESR – nicht 71 A', () => {
    const ideal = supercapLedCurrent(2.5, 0, 2.3);
    const esr = supercapLedCurrent(2.5, 0, 2.3, SUPERCAP.esr);
    expect(ideal).toBeGreaterThan(0.9);
    expect(ideal).toBeLessThan(1.1);
    expect(esr).toBeCloseTo(0.64, 1);
    // Lösung erfüllt u = U_D(I) + R · I
    expect(ledVoltage('blue', esr, 2.3) + SUPERCAP.esr * esr).toBeCloseTo(2.5, 9);
  });
  it('mit 33 Ω wie im Versuch: I₀ ≈ 7,6 mA, stimmt mit dem Solver überein (0,1 %)', () => {
    const i = supercapLedCurrent(2.5, 33, 2.3);
    expect(i * 1000).toBeCloseTo(7.57, 1);
    const c: Circuit = {
      id: 'led33',
      components: [
        { kind: 'vsource', id: 'U1', pos: 'c', neg: '0', U: 2.5 },
        { kind: 'resistor', id: 'RV', a: 'c', b: '2', R: 33 },
        { kind: 'led', id: 'D1', a: '2', b: '0', color: 'blue', uf: 2.3 },
      ],
    };
    const r = solveTransient(c, { tEnd: 1, steps: 1 });
    expect(Math.abs(r.branchCurrents.get('D1')![0]! / i - 1)).toBeLessThan(1e-3);
  });
  it('leerer Supercap: kein Strom', () => {
    expect(supercapLedCurrent(0, 0, 2.3)).toBe(0);
  });
});
