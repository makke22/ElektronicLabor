import { describe, expect, it } from 'vitest';
import { capacitanceFromReactance, capacitiveReactance, rcWave, type RcWaveParams } from '../analytic/ac';

/** Referenz: RK4 über viele Perioden ab u_C = 0 bis zum eingeschwungenen Zustand */
function integrate(p: RcWaveParams, tEnd: number, steps: number): number {
  const fn = rcWave(p);
  const Rt = p.R + (p.Ri ?? 0);
  const du = (t: number, u: number) => (fn(t).source - u) / (Rt * p.C);
  const h = tEnd / steps;
  let u = 0;
  for (let k = 0; k < steps; k++) {
    const t = k * h;
    const k1 = du(t, u);
    const k2 = du(t + h / 2, u + (h / 2) * k1);
    const k3 = du(t + h / 2, u + (h / 2) * k2);
    const k4 = du(t + h, u + h * k3);
    u += (h / 6) * (k1 + 2 * k2 + 2 * k3 + k4);
  }
  return u;
}

describe('rcWave', () => {
  it('Rechteck: stimmt mit der Integration der Differentialgleichung überein', () => {
    // Integration ohne Sprung im Schritt: Schrittweite teilt die Halbperiode genau
    const p: RcWaveParams = { wave: 'square', Uss: 6, f: 400, R: 4700, C: 0.22e-6, Ri: 50 };
    const T = 1 / p.f;
    for (const frac of [0.1, 0.3, 0.6, 0.9]) {
      const ref = integrate(p, 20 * T + frac * T, 200_000);
      expect(Math.abs(rcWave(p)(frac * T).uC - ref) / p.Uss).toBeLessThan(1e-3);
    }
  });

  it('Sinus: stimmt mit der Integration überein', () => {
    const p: RcWaveParams = { wave: 'sine', Uss: 4, f: 200, R: 4700, C: 0.22e-6 };
    const T = 1 / p.f;
    for (const frac of [0, 0.25, 0.5, 0.8]) {
      const ref = integrate(p, 30 * T + frac * T, 100_000);
      expect(Math.abs(rcWave(p)(frac * T).uC - ref) / p.Uss).toBeLessThan(1e-3);
    }
  });

  it('Klemmenspannung fällt um Ri · i', () => {
    const p: RcWaveParams = { wave: 'square', Uss: 6, f: 100, R: 4700, C: 0.22e-6, Ri: 50 };
    const s = rcWave(p)(0);
    const i = (s.source - s.uC) / 4750;
    expect(s.terminal).toBeCloseTo(s.source - 50 * i, 12);
    // negative Zeiten liegen in der Vorperiode
    expect(rcWave(p)(-0.004).uC).toBeCloseTo(rcWave(p)(0.006).uC, 12);
  });

  it('X_C und C hin und zurück', () => {
    const X = capacitiveReactance(1000, 0.47e-6);
    expect(X).toBeCloseTo(338.6, 1);
    expect(capacitanceFromReactance(1000, X)).toBeCloseTo(0.47e-6, 15);
  });
});
