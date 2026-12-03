import { describe, expect, it } from 'vitest';
import { flowSpeeds, maxSpeed, MIN_SPEED } from './speed';

describe('flowSpeeds', () => {
  it('ist proportional zum Strom innerhalb einer Szene (Knotenregel sichtbar)', () => {
    const [main, b1, b2] = flowSpeeds([0.03, 0.02, 0.01]);
    expect(main! / b1!).toBeCloseTo(1.5);
    expect(main! / b2!).toBeCloseTo(3);
  });

  it('übernimmt das Vorzeichen (technische Stromrichtung)', () => {
    const [a, b] = flowSpeeds([0.01, -0.01]);
    expect(a).toBeGreaterThan(0);
    expect(b).toBe(-a!);
  });

  it('bewegt sich bei I = 0 nicht', () => {
    expect(flowSpeeds([0, 0])).toEqual([0, 0]);
    expect(flowSpeeds([0.01, 0])[1]).toBe(0);
    expect(flowSpeeds([Number.NaN])).toEqual([0]);
  });

  it('begrenzt die Höchstgeschwindigkeit logarithmisch (mA und A sichtbar)', () => {
    expect(maxSpeed(1e-3)).toBeGreaterThan(maxSpeed(1e-4));
    expect(maxSpeed(1)).toBeGreaterThan(maxSpeed(1e-3));
    expect(maxSpeed(1e-6)).toBe(maxSpeed(1e-4));
    expect(maxSpeed(1000)).toBe(maxSpeed(10));
    expect(maxSpeed(10) / maxSpeed(1e-4)).toBeLessThan(5);
  });

  it('hält eine Mindestgeschwindigkeit für sehr kleine Teilströme', () => {
    const [, small] = flowSpeeds([1, 1e-6]);
    expect(small).toBe(MIN_SPEED);
  });
});
