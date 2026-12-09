import { describe, expect, it } from 'vitest';
import type { Circuit } from '../model/types';
import { capacitiveReactance, seriesImpedance } from '../analytic/ac';
import { cabs, carg, cdiv, cmul, csub, cx } from './complex';
import { solveAC } from './solve';

const rel = (a: number, b: number) => Math.abs(a - b) / Math.abs(b);

describe('complex', () => {
  it('rechnet mit komplexen Zahlen', () => {
    const a = cx(3, 4);
    expect(cabs(a)).toBe(5);
    expect(carg(cx(0, 1))).toBeCloseTo(Math.PI / 2);
    const q = cdiv(cmul(a, cx(1, -2)), cx(1, -2));
    expect(q.re).toBeCloseTo(3);
    expect(q.im).toBeCloseTo(4);
    expect(csub(a, a)).toEqual({ re: 0, im: 0 });
  });
});

describe('solveAC', () => {
  it('RC-Reihe: Strom und Teilspannungen wie √(R² + X²)', () => {
    const f = 1000;
    const R = 1000;
    const C = 0.22e-6;
    const c: Circuit = {
      id: 'rc',
      components: [
        { kind: 'vsource', id: 'U1', pos: '1', neg: '0', U: 3 },
        { kind: 'resistor', id: 'R1', a: '1', b: '2', R },
        { kind: 'capacitor', id: 'C1', a: '2', b: '0', C },
      ],
    };
    const s = solveAC(c, f);
    expect(s.ok).toBe(true);
    const X = capacitiveReactance(f, C);
    const I = 3 / seriesImpedance(R, X);
    expect(rel(cabs(s.branchCurrents.get('R1')!), I)).toBeLessThan(1e-6);
    expect(rel(cabs(s.branchCurrents.get('U1')!), I)).toBeLessThan(1e-6);
    expect(rel(cabs(s.nodeVoltages.get('2')!), I * X)).toBeLessThan(1e-6);
    // Strom eilt der Kondensatorspannung um 90° voraus
    const phi = carg(s.branchCurrents.get('C1')!) - carg(s.nodeVoltages.get('2')!);
    expect(phi).toBeCloseTo(Math.PI / 2, 6);
  });

  it('RL und Quelle mit Innenwiderstand: I = U / |Ri + R + jωL|', () => {
    const c: Circuit = {
      id: 'rl',
      components: [
        { kind: 'vsource', id: 'U1', pos: '1', neg: '0', U: 5, Ri: 50 },
        { kind: 'meter', id: 'A1', plus: '1', com: '2', mode: 'A_DC_mA', range: 0.2, shunt: 0.83 },
        { kind: 'resistor', id: 'R1', a: '2', b: '3', R: 100 },
        { kind: 'inductor', id: 'L1', a: '3', b: '0', L: 0.1 },
        { kind: 'meter', id: 'V1', plus: '3', com: '0', mode: 'V_DC', range: 20 },
      ],
    };
    const s = solveAC(c, 100);
    const XL = 2 * Math.PI * 100 * 0.1;
    const I = 5 / Math.hypot(150.83, XL);
    expect(rel(cabs(s.branchCurrents.get('U1')!), I)).toBeLessThan(1e-4);
    expect(rel(cabs(s.branchCurrents.get('A1')!), I)).toBeLessThan(1e-4);
    expect(rel(cabs(s.nodeVoltages.get('3')!), I * XL)).toBeLessThan(1e-4);
  });

  it('Quelle mit Innenwiderstand: reeller Abgabestrom mit Vorzeichen wie in solveDC', () => {
    const c: Circuit = {
      id: 'ri',
      components: [
        { kind: 'vsource', id: 'U1', pos: '1', neg: '0', U: 3, Ri: 50 },
        { kind: 'resistor', id: 'R1', a: '1', b: '0', R: 100 },
      ],
    };
    const s = solveAC(c, 1000);
    expect(s.branchCurrents.get('U1')!.re).toBeCloseTo(0.02, 9);
    expect(s.branchCurrents.get('U1')!.im).toBeCloseTo(0, 9);
    expect(s.branchCurrents.get('R1')!.re).toBeCloseTo(0.02, 9);
    expect(s.nodeVoltages.get('1')!.re).toBeCloseTo(2, 9);
    // ideale Quelle: ebenfalls positiv bei Abgabe
    const ideal = solveAC(
      {
        id: 'ideal',
        components: [
          { kind: 'vsource', id: 'U1', pos: '1', neg: '0', U: 3 },
          { kind: 'resistor', id: 'R1', a: '1', b: '0', R: 100 },
        ],
      },
      1000,
    );
    expect(ideal.branchCurrents.get('U1')!.re).toBeCloseTo(0.03, 9);
  });

  it('Stromquelle, offener Schalter, gezogene Brücke, Sicherung und Draht', () => {
    const c: Circuit = {
      id: 'misc',
      components: [
        { kind: 'isource', id: 'I1', from: '0', to: '1', I: 0.01 },
        { kind: 'wire', id: 'W1', a: '1', b: '2' },
        { kind: 'fuse', id: 'F1', a: '2', b: '3', Irated: 1 },
        { kind: 'resistor', id: 'R1', a: '3', b: '0', R: 100 },
        { kind: 'switch', id: 'S1', a: '3', b: '4', closed: false },
        { kind: 'resistor', id: 'R2', a: '4', b: '0', R: 100 },
        { kind: 'wire', id: 'W2', a: '1', b: '5', removed: true },
        { kind: 'fuse', id: 'F2', a: '5', b: '0', Irated: 1, blown: true },
        { kind: 'meter', id: 'M1', plus: '1', com: null, mode: 'V_DC', range: 20 },
      ],
    };
    const s = solveAC(c, 50);
    expect(cabs(s.nodeVoltages.get('3')!)).toBeCloseTo(1, 4);
    expect(cabs(s.branchCurrents.get('I1')!)).toBeCloseTo(0.01, 9);
    expect(cabs(s.branchCurrents.get('R2')!)).toBeLessThan(1e-9);
  });

  it('LED wird nicht unterstützt, Leerlauf ist kein Fehler', () => {
    const led: Circuit = {
      id: 'led',
      components: [
        { kind: 'vsource', id: 'U1', pos: '1', neg: '0', U: 3 },
        { kind: 'led', id: 'D1', a: '1', b: '0', color: 'red' },
      ],
    };
    expect(solveAC(led, 50).ok).toBe(false);
    expect(solveAC({ id: 'leer', components: [] }, 50).ok).toBe(true);
  });

  it('Quellenmasche aus zwei idealen Quellen ist nicht lösbar', () => {
    const c: Circuit = {
      id: 'loop',
      components: [
        { kind: 'vsource', id: 'U1', pos: '1', neg: '0', U: 3 },
        { kind: 'vsource', id: 'U2', pos: '1', neg: '0', U: 5 },
      ],
    };
    expect(solveAC(c, 50).ok).toBe(false);
  });
});
