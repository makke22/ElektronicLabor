import { describe, expect, it } from 'vitest';
import { solveAC } from '../ac/solve';
import { cabs } from '../ac/complex';
import { solveTransient } from '../transient/solve';
import type { Circuit } from '../model/types';
import {
  criticalResistance,
  dampingOf,
  lcEnergy,
  parallelResonance,
  resonanceFrequency,
  rlcFree,
  seriesQuality,
  seriesResonance,
} from './rlc';

const rel = (a: number, b: number) => Math.abs(a - b) / Math.max(Math.abs(b), 1e-15);

/** geladener Kondensator, Widerstand und Spule in Reihe (Strom positiv aus der Plusplatte) */
const freeCircuit = (U0: number, R: number, L: number, C: number): Circuit => ({
  id: 'lc',
  components: [
    { kind: 'capacitor', id: 'C1', a: 'a', b: '0', C, u0: U0 },
    { kind: 'resistor', id: 'R1', a: 'a', b: 'b', R },
    { kind: 'inductor', id: 'L1', a: 'b', b: '0', L },
  ],
});

describe('Kennwerte', () => {
  it('Thomsonsche Formel: 1 H und 10 µF → 50,33 Hz', () => {
    expect(resonanceFrequency(1, 10e-6)).toBeCloseTo(50.329, 3);
    // Lehrbuch: 100 µH und 100 pF → 1,59 MHz (Mittelwelle)
    expect(rel(resonanceFrequency(100e-6, 100e-12), 1.5915e6)).toBeLessThan(1e-4);
  });

  it('Grenzwiderstand, Güte und Art der Dämpfung', () => {
    expect(criticalResistance(1, 10e-6)).toBeCloseTo(632.456, 3);
    expect(seriesQuality(10, 1, 10e-6)).toBeCloseTo(31.623, 3);
    expect(dampingOf(0, 1, 10e-6)).toBe('undamped');
    expect(dampingOf(100, 1, 10e-6)).toBe('underdamped');
    expect(dampingOf(criticalResistance(1, 10e-6), 1, 10e-6)).toBe('critical');
    expect(dampingOf(1000, 1, 10e-6)).toBe('overdamped');
  });
});

describe('freie Schwingung: rlcFree', () => {
  it('Anfangswerte u_C(0) = U0, i(0) = 0 und Energieerhaltung ohne R', () => {
    for (const R of [0, 50, criticalResistance(1, 10e-6), 2000]) {
      const s = rlcFree(10, R, 1, 10e-6, 0);
      expect(s.uC).toBeCloseTo(10, 12);
      expect(s.i).toBeCloseTo(0, 12);
    }
    const W0 = 0.5 * 10e-6 * 100;
    for (const t of [0.001, 0.0037, 0.01, 0.05]) {
      const s = rlcFree(10, 0, 1, 10e-6, t);
      const { WC, WL } = lcEnergy(1, 10e-6, s.uC, s.i);
      expect(rel(WC + WL, W0)).toBeLessThan(1e-12);
    }
  });

  it('ohne R: nach T/4 ist die Energie ganz in der Spule, i = U0·√(C/L)', () => {
    const T = 1 / resonanceFrequency(1, 10e-6);
    const s = rlcFree(10, 0, 1, 10e-6, T / 4);
    expect(s.uC).toBeCloseTo(0, 9);
    expect(s.i).toBeCloseTo(10 * Math.sqrt(10e-6 / 1), 9);
    // nach T/2 ist C umgekehrt geladen
    expect(rlcFree(10, 0, 1, 10e-6, T / 2).uC).toBeCloseTo(-10, 9);
  });

  it('gedämpft: Amplitude nimmt je Periode um e^(−αT_d) ab', () => {
    const R = 20;
    const L = 1;
    const C = 10e-6;
    const a = R / (2 * L);
    const wd = Math.sqrt(1 / (L * C) - a * a);
    const Td = (2 * Math.PI) / wd;
    expect(rel(rlcFree(10, R, L, C, Td).uC, 10 * Math.exp(-a * Td))).toBeLessThan(1e-12);
  });

  it('Grenzfälle stetig: knapp unter, auf und knapp über R = 2√(L/C)', () => {
    const Rc = criticalResistance(1, 10e-6);
    for (const t of [0.001, 0.005, 0.02]) {
      const lo = rlcFree(10, Rc * (1 - 1e-6), 1, 10e-6, t);
      const mid = rlcFree(10, Rc, 1, 10e-6, t);
      const hi = rlcFree(10, Rc * (1 + 1e-6), 1, 10e-6, t);
      expect(rel(lo.uC, mid.uC)).toBeLessThan(1e-4);
      expect(rel(hi.uC, mid.uC)).toBeLessThan(1e-4);
      expect(rel(lo.i, mid.i)).toBeLessThan(1e-4);
      expect(rel(hi.i, mid.i)).toBeLessThan(1e-4);
    }
  });
});

describe('solveTransient gegen rlcFree (4 Perioden, h = min(T/400, L/(80 R)))', () => {
  const L = 1;
  const C = 10e-6;
  const T = 1 / resonanceFrequency(L, C);
  const cases: [string, number][] = [
    ['ungedämpft', 0],
    ['schwach gedämpft (22 Ω)', 22],
    ['stark gedämpft (220 Ω)', 220],
    ['aperiodischer Grenzfall', criticalResistance(L, C)],
    ['Kriechfall (2,2 kΩ)', 2200],
  ];
  for (const [name, R] of cases) {
    it(name, () => {
      // Kriechfall: der schnelle Anteil (τ ≥ L/R) braucht 80 Schritte je τ
      const h = Math.min(T / 400, R > 0 ? L / (80 * R) : Infinity);
      const steps = Math.ceil((4 * T) / h);
      const s = solveTransient(freeCircuit(10, R, L, C), { tEnd: 4 * T, steps });
      expect(s.ok).toBe(true);
      const iScale = 10 * Math.sqrt(C / L);
      let eu = 0;
      let ei = 0;
      for (let k = 0; k <= steps; k++) {
        const ref = rlcFree(10, R, L, C, s.t[k]!);
        eu = Math.max(eu, Math.abs(s.nodeVoltages.get('a')![k]! - ref.uC) / 10);
        ei = Math.max(ei, Math.abs(s.branchCurrents.get('L1')![k]! - ref.i) / iScale);
      }
      // größter Fehler bezogen auf U0 bzw. U0·√(C/L) unter 0,1 %
      expect(eu).toBeLessThan(1e-3);
      expect(ei).toBeLessThan(1e-3);
    });
  }
});

describe('Resonanzkurven: solveAC gegen geschlossene Formeln', () => {
  const L = 1;
  const C = 10e-6;
  const f0 = resonanceFrequency(L, C);

  const seriesCircuit = (R: number): Circuit => ({
    id: 'rs',
    components: [
      { kind: 'vsource', id: 'G', pos: '1', neg: '0', U: 1, Ri: 50, ac: true },
      { kind: 'resistor', id: 'R1', a: '1', b: '2', R },
      { kind: 'inductor', id: 'L1', a: '2', b: '3', L },
      { kind: 'capacitor', id: 'C1', a: '3', b: '0', C },
    ],
  });

  it('Reihenschwingkreis: Strom und Teilspannungen bei 0,5 f₀ … 2 f₀', () => {
    for (const f of [0.5 * f0, 0.9 * f0, f0, 1.1 * f0, 2 * f0]) {
      const s = solveAC(seriesCircuit(10), f);
      expect(s.ok).toBe(true);
      const ref = seriesResonance({ U: 1, Ri: 50, R: 10, L, C, f });
      expect(rel(cabs(s.branchCurrents.get('R1')!), cabs(ref.I))).toBeLessThan(1e-6);
      const uC = cabs(s.nodeVoltages.get('3')!);
      expect(rel(uC, cabs(ref.UC))).toBeLessThan(1e-6);
    }
  });

  it('bei f₀: I = U/(Ri + R), U_L = U_C = I·X_L (Spannungsüberhöhung)', () => {
    const ref = seriesResonance({ U: 1, Ri: 50, R: 10, L, C, f: f0 });
    expect(cabs(ref.I)).toBeCloseTo(1 / 60, 9);
    const XL = 2 * Math.PI * f0 * L;
    expect(rel(cabs(ref.UL), XL / 60)).toBeLessThan(1e-9);
    expect(rel(cabs(ref.UC), cabs(ref.UL))).toBeLessThan(1e-9);
    // Q bezogen auf den ganzen Widerstand im Kreis: U_C / U = Q
    expect(rel(cabs(ref.UC), seriesQuality(60, L, C))).toBeLessThan(1e-9);
  });

  it('Parallelschwingkreis hinter Vorwiderstand: Generatorstrom und Spannung am Kreis', () => {
    const c: Circuit = {
      id: 'rp',
      components: [
        { kind: 'vsource', id: 'G', pos: '1', neg: '0', U: 1, Ri: 50, ac: true },
        { kind: 'resistor', id: 'RV', a: '1', b: 'p', R: 1000 },
        { kind: 'resistor', id: 'R1', a: 'p', b: '0', R: 2200 },
        { kind: 'inductor', id: 'L1', a: 'p', b: '0', L },
        { kind: 'capacitor', id: 'C1', a: 'p', b: '0', C },
      ],
    };
    for (const f of [0.5 * f0, f0, 2 * f0]) {
      const s = solveAC(c, f);
      const ref = parallelResonance({ U: 1, Ri: 50, RV: 1000, R: 2200, L, C, f });
      expect(rel(cabs(s.branchCurrents.get('RV')!), cabs(ref.I))).toBeLessThan(1e-6);
      expect(rel(cabs(s.nodeVoltages.get('p')!), cabs(ref.Up))).toBeLessThan(1e-6);
    }
    // bei f₀ heben sich L und C auf: Z_p = R_p rein ohmsch
    const at = parallelResonance({ U: 1, RV: 1000, R: 2200, L, C, f: f0 });
    expect(rel(at.Zp.re, 2200)).toBeLessThan(1e-9);
    expect(Math.abs(at.Zp.im)).toBeLessThan(1e-6);
    // ohne R_p sperrt der Kreis bei f₀ vollständig
    const ideal = parallelResonance({ U: 1, RV: 1000, R: 0, L, C, f: f0 });
    expect(cabs(ideal.I)).toBe(0);
    expect(cabs(ideal.Up)).toBe(1);
  });
});
