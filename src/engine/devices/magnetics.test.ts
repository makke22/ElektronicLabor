import { describe, expect, it } from 'vitest';
import { solveAC } from '../ac/solve';
import { transformerAC } from '../analytic/transformer';
import {
  conductorForce,
  electromagnet,
  ELECTRICAL_STEEL,
  faraday,
  holdingForce,
  HPS_CORE,
  HPS_FARADAY,
  HPS_TRAFO,
  hpsTransformer,
  inducedVoltage,
  magnetFlux,
  magnetFluxSlope,
  magnetRun,
  MAX_FLUX_SLOPE,
  motionalVoltage,
  MU0,
  solveMagneticCircuit,
  steelB,
  steelH,
} from './magnetics';

const rel = (a: number, b: number) => Math.abs(a - b) / Math.abs(b);

describe('Kennlinie Elektroblech', () => {
  it('trifft die Stützstellen und ist umkehrbar', () => {
    for (const [H, B] of ELECTRICAL_STEEL) {
      expect(steelB(H)).toBeCloseTo(B, 12);
      expect(steelH(B)).toBeCloseTo(H, 9);
    }
    for (const H of [12, 180, 777, 3000, 20000]) expect(steelH(steelB(H))).toBeCloseTo(H, 6);
    expect(steelB(-100)).toBeCloseTo(-1, 12);
  });
  it('ist linear zwischen den Stützstellen und wächst darüber wie Luft', () => {
    expect(steelB(1250)).toBeCloseTo((1.55 + 1.61) / 2, 12);
    expect(steelB(20000) - 1.9).toBeCloseTo(MU0 * 10000, 12);
  });
});

describe('magnetischer Kreis', () => {
  it('erfüllt Θ = H_Fe · l_Fe + B · δ / μ₀', () => {
    for (const [theta, gap] of [
      [90, 6e-5],
      [90, 2.6e-4],
      [15, 8e-3],
      [400, 0],
    ] as const) {
      const c = solveMagneticCircuit(theta, 0.15, gap);
      expect(rel(steelH(c.B) * 0.15 + (c.B * gap) / MU0, theta)).toBeLessThan(1e-3);
      expect(rel(c.thetaFe + c.thetaGap, theta)).toBeLessThan(1e-3);
    }
  });
  it('großer Luftspalt: B ≈ μ₀ Θ / δ (Eisen vernachlässigbar)', () => {
    const c = solveMagneticCircuit(10, 0.15, 0.05);
    expect(rel(c.B, (MU0 * 10) / 0.05)).toBeLessThan(2e-3);
  });
  it('ohne Luftspalt: Arbeitspunkt auf der Kennlinie bei H = Θ / l', () => {
    const c = solveMagneticCircuit(150, 0.15, 0);
    expect(rel(c.B, steelB(1000))).toBeLessThan(1e-3);
  });
});

describe('Elektromagnet', () => {
  it('Luftspule: B = μ₀ N I / l', () => {
    const r = electromagnet(900, 0.15, 'air');
    expect(r.theta).toBeCloseTo(135, 9);
    expect(rel(r.B, (MU0 * 135) / HPS_CORE.coilLength)).toBeLessThan(1e-9);
    expect(r.force).toBeNull();
  });
  it('gleiche Durchflutung ergibt gleiches Feld (300 Wdg./150 mA = 900 Wdg./50 mA)', () => {
    expect(electromagnet(300, 0.15, 'half').B).toBeCloseTo(electromagnet(900, 0.05, 'half').B, 12);
  });
  it('Papier im Luftspalt senkt B und die Haltekraft stark', () => {
    const closed = electromagnet(900, 0.1, 'closed');
    const p1 = electromagnet(900, 0.1, 'paper1');
    const p2 = electromagnet(900, 0.1, 'paper2');
    expect(closed.B).toBeGreaterThan(p1.B);
    expect(p1.B).toBeGreaterThan(p2.B);
    expect(closed.force! / p1.force!).toBeGreaterThan(5);
    expect(rel(closed.force!, holdingForce(closed.B, 2 * HPS_CORE.A))).toBeLessThan(1e-12);
    expect(closed.muR).toBeGreaterThan(100);
  });
  it('Haltekraft F = B² A / (2 μ₀)', () => {
    expect(rel(holdingForce(1, 1e-4), 1e-4 / (2 * MU0))).toBeLessThan(1e-12);
  });
});

describe('Kraft und Induktion (Formeln)', () => {
  it('F = B · I · l', () => {
    expect(conductorForce(0.5, 12, 0.2)).toBeCloseTo(1.2, 12);
    expect(conductorForce(0.4, -10, 0.1)).toBeCloseTo(-0.4, 12);
  });
  it('u = B · l · v · z und u = −N ΔΦ/Δt', () => {
    expect(motionalVoltage(0.6, 0.25, 4)).toBeCloseTo(0.6, 12);
    expect(motionalVoltage(0.6, 0.25, 4, 20)).toBeCloseTo(12, 12);
    expect(inducedVoltage(500, 0.4e-3, 0.01)).toBeCloseTo(-20, 12);
  });
});

describe('Magnet durch die Spule', () => {
  it('dΦ/dx passt zur numerischen Ableitung', () => {
    for (const x of [-0.05, -0.01, 0.003, 0.02]) {
      const h = 1e-7;
      const num = (magnetFlux(x + h) - magnetFlux(x - h)) / (2 * h);
      expect(rel(magnetFluxSlope(x), num)).toBeLessThan(1e-5);
    }
    expect(rel(Math.abs(magnetFluxSlope(0.01)), MAX_FLUX_SLOPE)).toBeLessThan(1e-12);
  });
  it('Spitze = N · v · max|dΦ/dx|, Vorzeichen nach Lenz, ruhend 0', () => {
    const run = magnetRun(900, 1, 'in', 4000);
    expect(rel(run.peak, 900 * MAX_FLUX_SLOPE)).toBeLessThan(1e-3);
    expect(Math.min(...run.u)).toBeLessThan(0);
    expect(Math.max(...magnetRun(900, 1, 'out').u)).toBeGreaterThan(0);
    expect(magnetRun(900, 1, 'rest').peak).toBe(0);
    expect(rel(magnetRun(300, 2, 'in', 4000).peak, 300 * 2 * MAX_FLUX_SLOPE)).toBeLessThan(1e-3);
  });
  it('∫u dt = −N · ΔΦ', () => {
    const r = magnetRun(900, 0.5, 'in', 8000);
    let integral = 0;
    for (let i = 1; i < r.t.length; i++) integral += ((r.u[i]! + r.u[i - 1]!) / 2) * (r.t[i]! - r.t[i - 1]!);
    expect(rel(integral, -900 * (r.flux.at(-1)! - r.flux[0]!))).toBeLessThan(1e-4);
  });
});

describe('Faraday-Versuch', () => {
  it('eingeschwungen: Strom stetig an den Flanken, τ = L/R', () => {
    const f = faraday(900, 'closed');
    const half = 1 / (2 * HPS_FARADAY.f);
    expect(f.tau).toBeCloseTo((HPS_TRAFO.AL.closed * 900 ** 2) / 1000, 12);
    expect(f.i1(0)).toBeCloseTo(f.iLow, 12);
    expect(f.i1(half - 1e-12)).toBeCloseTo(f.iHigh, 9);
    expect(f.i1(2 * half - 1e-12)).toBeCloseTo(f.iLow, 9);
  });
  it('Spitze ≈ k · N₂/N₁ · 6 V bei kurzer Zeitkonstante', () => {
    const c = faraday(900, 'closed');
    expect(c.peak).toBeCloseTo(0.985 * (6 - 1000 * c.iLow), 12);
    expect(c.peak).toBeCloseTo(5.9, 1);
    expect(faraday(300, 'closed').peak).toBeCloseTo(c.peak / 3, 12);
    expect(faraday(900, 'none').peak).toBeCloseTo(0.05 * 6, 3);
    expect(faraday(900, 'closed').u2(1e-9)).toBeGreaterThan(0);
    expect(faraday(900, 'closed').u2(1 / 100 + 1e-9)).toBeLessThan(0);
  });
});

describe('hps-Transformator (Lösungsheft 16.2 / 16.3)', () => {
  const nodes = { p1: 'a', p2: '0', s1: 's', s2: '0s' } as const;
  const u2 = (N1: number, N2: number, core: 'closed' | 'gap' | 'none', U1: number) => {
    const t = hpsTransformer('T', nodes, N1, N2, core);
    return transformerAC({ U1, f: HPS_TRAFO.f, N1, N2, RL: Infinity, L1: t.L1!, k: t.k! });
  };
  const abs = (z: { re: number; im: number }) => Math.hypot(z.re, z.im);
  it('Leerlauf U₂ = k · N₂/N₁ · U₁', () => {
    expect(abs(u2(900, 900, 'closed', 4).U2)).toBeCloseTo(3.94, 2);
    expect(abs(u2(900, 900, 'gap', 4).U2)).toBeCloseTo(3.66, 2);
    expect(abs(u2(900, 900, 'none', 4).U2)).toBeCloseTo(0.2, 3);
    expect(abs(u2(900, 300, 'closed', 6).U2)).toBeCloseTo(1.97, 2);
  });
  it('Netzliste (solveAC) und analytische Lösung stimmen überein', () => {
    const T = hpsTransformer('T', nodes, 900, 300, 'gap');
    const s = solveAC(
      {
        id: 't',
        components: [
          { kind: 'vsource', id: 'U1', pos: 'a', neg: '0', U: 6, ac: true },
          T,
          { kind: 'resistor', id: 'RL', a: 's', b: '0s', R: 100 },
          { kind: 'resistor', id: 'Rg', a: '0s', b: '0', R: 1e9 },
        ],
      },
      HPS_TRAFO.f,
    );
    const ref = transformerAC({ U1: 6, f: HPS_TRAFO.f, N1: 900, N2: 300, RL: 100, L1: T.L1!, k: T.k! });
    const vs = s.nodeVoltages.get('s')!;
    const v0 = s.nodeVoltages.get('0s')!;
    expect(rel(Math.hypot(vs.re - v0.re, vs.im - v0.im), abs(ref.U2))).toBeLessThan(1e-3);
  });
});
