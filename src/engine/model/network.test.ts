import { describe, expect, it } from 'vitest';
import { solveDC } from '../mna/solve';
import type { Circuit } from './types';
import {
  MIXED_COUNT,
  mixedNetwork,
  networkComponents,
  networkLeaves,
  networkResistance,
  reduceNetwork,
  type MixedTopology,
  type Network,
} from './network';

const U = 12;
const rel = (a: number, b: number) => Math.abs(a - b) / Math.abs(b);
const circuitOf = (n: Network): Circuit => ({
  id: 'net',
  components: [{ kind: 'vsource', id: 'U1', pos: '1', neg: '0', U }, ...networkComponents(n, '1', '0')],
});
/** Gesamtwiderstand aus solveDC: U / I der Quelle */
const simulated = (n: Network) => U / Math.abs(solveDC(circuitOf(n)).branchCurrents.get('U1')!);

const TOPOLOGIES: MixedTopology[] = ['r1-r23', 'r12-r3', 'r12-r34'];
const VALUES = [
  [100, 220, 330, 470],
  [1000, 1000, 1000, 1000],
  [47, 10e3, 2200, 68],
];

describe('Reihen-Parallel-Netze', () => {
  it('Ersatzwiderstand der Grundschaltungen gegen die Formel (Handrechnung)', () => {
    const [R1, R2, R3, R4] = [100, 220, 330, 470];
    expect(networkResistance(mixedNetwork('r1-r23', [R1, R2, R3]))).toBeCloseTo(
      R1 + (R2 * R3) / (R2 + R3),
      9,
    );
    expect(networkResistance(mixedNetwork('r12-r3', [R1, R2, R3]))).toBeCloseTo(
      ((R1 + R2) * R3) / (R1 + R2 + R3),
      9,
    );
    expect(networkResistance(mixedNetwork('r12-r34', [R1, R2, R3, R4]))).toBeCloseTo(
      (R1 * R2) / (R1 + R2) + (R3 * R4) / (R3 + R4),
      9,
    );
  });

  for (const t of TOPOLOGIES) {
    for (const R of VALUES) {
      const vals = R.slice(0, MIXED_COUNT[t]);
      it(`${t} [${vals.join(', ')}]: solveDC stimmt mit der Formel überein, auch nach jedem Schritt (0,1 %)`, () => {
        const net = mixedNetwork(t, vals);
        const Rges = networkResistance(net);
        expect(rel(simulated(net), Rges)).toBeLessThan(1e-3);
        const steps = reduceNetwork(net);
        for (const s of steps) {
          // Der Strom aus der Quelle bleibt bei jedem Schritt gleich
          expect(rel(simulated(s.network), Rges)).toBeLessThan(1e-3);
          expect(rel(networkResistance(s.network), Rges)).toBeLessThan(1e-12);
          expect(s.group.parts.every((p) => p.kind === 'R')).toBe(true);
        }
        const last = steps.at(-1)!;
        expect(last.network).toEqual({ kind: 'R', id: 'Rges', R: Rges });
      });
    }
  }

  it('Schritte und Namen: R₁ + (R₂ ∥ R₃) → R₂₃, dann R_ges', () => {
    const steps = reduceNetwork(mixedNetwork('r1-r23', [100, 220, 330]));
    expect(steps.map((s) => [s.group.kind, s.merged.id])).toEqual([
      ['parallel', 'R23'],
      ['series', 'Rges'],
    ]);
    expect(steps[0]!.merged.R).toBeCloseTo(132, 9);
  });

  it('Schritte: (R₁ ∥ R₂) + (R₃ ∥ R₄) → R₁₂, R₃₄, R_ges', () => {
    const steps = reduceNetwork(mixedNetwork('r12-r34', [100, 100, 220, 220]));
    expect(steps.map((s) => s.merged.id)).toEqual(['R12', 'R34', 'Rges']);
    expect(steps.map((s) => s.merged.R)).toEqual([50, 110, 160]);
  });

  it('Netzliste: Reihen-Knoten, Widerstände von a nach b, Blätter in Reihenfolge', () => {
    const net = mixedNetwork('r12-r3', [1, 2, 3]);
    expect(networkLeaves(net).map((l) => l.id)).toEqual(['R1', 'R2', 'R3']);
    expect(networkComponents(net, 'x', 'y', 'k')).toEqual([
      { kind: 'resistor', id: 'R1', a: 'x', b: 'k1', R: 1 },
      { kind: 'resistor', id: 'R2', a: 'k1', b: 'y', R: 2 },
      { kind: 'resistor', id: 'R3', a: 'x', b: 'y', R: 3 },
    ]);
    expect(reduceNetwork({ kind: 'R', id: 'R1', R: 5 })).toEqual([]);
  });

  it('Sonderfall: 0-Ω-Zweig in einer Parallelschaltung ergibt 0 Ω', () => {
    expect(
      networkResistance({
        kind: 'parallel',
        parts: [
          { kind: 'R', id: 'R1', R: 0 },
          { kind: 'R', id: 'R2', R: 5 },
        ],
      }),
    ).toBe(0);
  });
});
