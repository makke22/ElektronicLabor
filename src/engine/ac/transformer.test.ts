import { describe, expect, it } from 'vitest';
import type { Circuit, Transformer } from '../model/types';
import { solveAC } from './solve';
import { solveDC } from '../mna/solve';
import { solveTransient } from '../transient/solve';
import { readMeter } from '../meter/readMeter';
import { validateCircuit } from '../model/validate';
import { transformerAC, type TransformerCase } from '../analytic/transformer';
import { cabs, carg, csub } from './complex';

type Extra = Omit<Transformer, 'kind' | 'id' | 'p1' | 'p2' | 's1' | 's2' | 'N1' | 'N2'>;

function circuit(p: TransformerCase): Circuit {
  const t: Transformer = {
    kind: 'transformer',
    id: 'T',
    p1: '1',
    p2: '0',
    s1: '2',
    s2: '3',
    N1: p.N1,
    N2: p.N2,
  };
  const extra: Extra = {};
  if (p.R1 !== undefined) extra.R1 = p.R1;
  if (p.R2 !== undefined) extra.R2 = p.R2;
  if (p.L1 !== undefined) extra.L1 = p.L1;
  if (p.k !== undefined) extra.k = p.k;
  if (p.RFe !== undefined) extra.RFe = p.RFe;
  const comps: Circuit['components'] = [
    { kind: 'vsource', id: 'G', pos: '1', neg: '0', U: p.U1, ac: true },
    { ...t, ...extra },
    // galvanisch getrennte Sekundärseite: über einen sehr großen Widerstand an Masse gebunden
    { kind: 'resistor', id: 'Rb', a: '3', b: '0', R: 1e7 },
  ];
  if (Number.isFinite(p.RL)) comps.push({ kind: 'resistor', id: 'RL', a: '2', b: '3', R: p.RL });
  return { id: 't', components: comps };
}

const rel = (a: number, b: number) => Math.abs(a - b) / Math.max(Math.abs(b), 1e-15);

const CASES: [string, TransformerCase][] = [
  ['ideal, 230 V → 12 V, 10 Ω', { U1: 230, f: 50, N1: 1150, N2: 60, RL: 10 }],
  ['ideal, aufwärts 1 : 4', { U1: 6, f: 50, N1: 250, N2: 1000, RL: 470 }],
  ['ideal mit Wicklungswiderständen', { U1: 12, f: 50, N1: 500, N2: 250, RL: 22, R1: 2.5, R2: 0.6 }],
  ['Hauptinduktivität, k = 1', { U1: 6, f: 50, N1: 500, N2: 1000, RL: 100, L1: 0.5 }],
  [
    'realistisch: R1, R2, L1, k = 0,97, RFe',
    { U1: 12, f: 50, N1: 500, N2: 250, RL: 10, R1: 2.5, R2: 0.6, L1: 0.5, k: 0.97, RFe: 2000 },
  ],
  [
    'realistisch im Leerlauf',
    { U1: 12, f: 50, N1: 500, N2: 1000, RL: Infinity, R1: 2.5, R2: 9.5, L1: 0.5, k: 0.97 },
  ],
  [
    'ideal im Leerlauf mit Eisenverlusten',
    { U1: 6, f: 50, N1: 250, N2: 1000, RL: Infinity, R1: 0.6, RFe: 250 },
  ],
];

describe('solveAC – Transformator gegen geschlossene Formeln', () => {
  for (const [name, p] of CASES) {
    it(name, () => {
      const s = solveAC(circuit(p), p.f);
      expect(s.ok).toBe(true);
      const ref = transformerAC(p);
      const I1 = s.branchCurrents.get('T')!;
      const I2 = s.branchCurrents.get('T.2')!;
      const u2 = s.nodeVoltages.get('2')!;
      const u3 = s.nodeVoltages.get('3')!;
      const U2 = { re: u2.re - u3.re, im: u2.im - u3.im };
      expect(rel(cabs(I1), cabs(ref.I1))).toBeLessThan(1e-3);
      expect(Math.abs(carg(I1) - carg(ref.I1))).toBeLessThan(1e-3);
      expect(rel(cabs(U2), cabs(ref.U2))).toBeLessThan(1e-3);
      if (Number.isFinite(p.RL)) expect(rel(cabs(I2), cabs(ref.I2))).toBeLessThan(1e-3);
      // Quelle liefert denselben Strom
      expect(rel(cabs(s.branchCurrents.get('G')!), cabs(I1))).toBeLessThan(1e-6);
      // innere Knoten und Hilfszweige erscheinen nicht
      expect([...s.nodeVoltages.keys()].some((k) => k.includes('#'))).toBe(false);
      expect([...s.branchCurrents.keys()].some((k) => k.includes('#'))).toBe(false);
    });
  }

  it('idealer Trafo: U2 = U1/ü und I1 = I2/ü (Lehrbuch)', () => {
    const s = solveAC(circuit({ U1: 230, f: 50, N1: 1150, N2: 60, RL: 10 }), 50);
    const u = 1150 / 60;
    const U2 = cabs(csub(s.nodeVoltages.get('2')!, s.nodeVoltages.get('3')!));
    expect(U2).toBeCloseTo(230 / u, 6);
    expect(cabs(s.branchCurrents.get('T.2')!)).toBeCloseTo(230 / u / 10, 6);
    expect(cabs(s.branchCurrents.get('T')!)).toBeCloseTo(230 / u / 10 / u, 6);
  });

  it('vertauschte Sekundärwicklung dreht die Phase um 180°', () => {
    const c = circuit({ U1: 10, f: 50, N1: 100, N2: 100, RL: 50 });
    const t = c.components[1] as Transformer;
    c.components[1] = { ...t, s1: '3', s2: '2' };
    const s = solveAC(c, 50);
    const u = s.nodeVoltages.get('2')!.re - s.nodeVoltages.get('3')!.re;
    expect(u).toBeCloseTo(-10, 6);
  });
});

describe('Transformator im Gleichstrom', () => {
  it('überträgt nichts; die Primärwicklung ist nur ihr Widerstand', () => {
    const c = circuit({ U1: 6, f: 50, N1: 500, N2: 250, RL: 10, R1: 2.5, R2: 0.6, L1: 0.5 });
    c.components[0] = { kind: 'vsource', id: 'G', pos: '1', neg: '0', U: 6, Ri: 0.5 };
    const s = solveDC(c);
    expect(s.branchCurrents.get('T')!).toBeCloseTo(6 / 3, 6);
    expect(s.branchCurrents.get('T.2')!).toBeCloseTo(0, 9);
    expect(s.nodeVoltages.get('2')! - s.nodeVoltages.get('3')!).toBeCloseTo(0, 6);
  });

  it('ohne Wicklungswiderstand: Kurzschluss der Quelle', () => {
    const c = circuit({ U1: 6, f: 50, N1: 500, N2: 250, RL: 10 });
    c.components[0] = { kind: 'vsource', id: 'G', pos: '1', neg: '0', U: 6 };
    expect(solveDC(c).events.some((e) => e.type === 'short-circuit')).toBe(true);
  });

  it('Messgerät und Zeitrechnung sehen dieselben getrennten Wicklungen', () => {
    const c = circuit({ U1: 6, f: 50, N1: 500, N2: 250, RL: 10, R1: 3 });
    c.components[0] = { kind: 'vsource', id: 'G', pos: '1', neg: '0', U: 6 };
    c.components.push({ kind: 'meter', id: 'V', plus: '1', com: '0', mode: 'V_DC', range: 20 });
    expect(readMeter(c, 'V').value).toBeCloseTo(6, 2);
    const tr = solveTransient(c, { tEnd: 1e-3, steps: 4 });
    expect(tr.branchCurrents.get('T')![4]!).toBeCloseTo(2, 6);
  });
});

describe('validateCircuit – Transformator', () => {
  const base = circuit({ U1: 6, f: 50, N1: 500, N2: 250, RL: 10 });
  const withT = (extra: Partial<Transformer>): Circuit => ({
    ...base,
    components: base.components.map((x) => (x.kind === 'transformer' ? { ...x, ...extra } : x)),
  });
  it('akzeptiert gültige Werte', () => expect(validateCircuit(base).ok).toBe(true));
  it.each([[{ N1: 0 }], [{ N2: -5 }], [{ k: 1.2 }], [{ k: 0 }], [{ R1: -1 }], [{ L1: NaN }]])(
    'lehnt %o ab',
    (extra) => {
      expect(validateCircuit(withT(extra)).ok).toBe(false);
    },
  );
});
