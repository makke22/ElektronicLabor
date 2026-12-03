import { describe, expect, it } from 'vitest';
import { measureParallel } from './measure';

describe('measureParallel (Amperemeter mit Bereichswahl)', () => {
  const U = 12;
  const R = [1000, 2200, 4700];

  it('Zweigströme: Shunt des gewählten Bereichs liegt in Reihe zum Zweigwiderstand', () => {
    // 12 V / 1 kΩ = 12 mA → 20-mA-Bereich (10 Ω): 12 V / 1010 Ω = 11,88 mA
    const m1 = measureParallel(U, R, 1);
    expect(m1.range).toBe(0.02);
    expect(m1.reading.value).toBeCloseTo(12 / 1010, 8);
    expect(m1.reading.display).toBe('11.88');
    // 12 V / 4,7 kΩ = 2,55 mA → 20-mA-Bereich (2 mA reicht nicht): 12 V / 4710 Ω
    const m3 = measureParallel(U, R, 3);
    expect(m3.range).toBe(0.02);
    expect(m3.reading.value).toBeCloseTo(12 / 4710, 8);
  });

  it('Gesamtstrom: ideal knapp über 20 mA, mit 10-Ω-Shunt darunter → bleibt im 20-mA-Bereich', () => {
    const rp = 1 / (1 / 1000 + 1 / 2200 + 1 / 4700);
    expect(U / rp).toBeGreaterThan(0.02);
    const m = measureParallel(U, R, 0);
    expect(m.range).toBe(0.02);
    expect(m.reading.value).toBeCloseTo(U / (rp + 10), 8);
    expect(m.reading.display).toBe('19.68');
  });

  it('wählt den 200-mA-Bereich, wenn der Gesamtstrom auch mit Shunt über 19,99 mA liegt', () => {
    const m = measureParallel(12, [470, 470], 0);
    expect(m.range).toBe(0.2);
    expect(m.reading.value).toBeCloseTo(12 / (235 + 1), 8);
  });

  it('Knotenregel: Die Teilströme ergeben (fast) den Gesamtstrom – Abweichung nur durch die Shunts', () => {
    const total = measureParallel(U, R, 0).reading.value;
    const sum = R.reduce((a, _, k) => a + measureParallel(U, R, k + 1).reading.value, 0);
    expect(Math.abs(sum - total) / total).toBeLessThan(0.02);
  });

  it('zu großer Gesamtstrom: Sicherung bzw. OL im größten Bereich', () => {
    const m = measureParallel(24, [100, 100, 100, 100], 0);
    expect(m.range).toBe(0.2);
    expect(m.reading.overload || m.reading.events.some((e) => e.type === 'fuse-blown')).toBe(true);
  });
});
