import { describe, expect, it } from 'vitest';
import { measureSeries, rangeLabel } from './measure';

describe('measureSeries (Amperemeter mit Bereichswahl)', () => {
  it('Arbeitsblatt 9 V, 100/220/330/470 Ω: 20-mA-Bereich, 7,96 mA an jeder Stelle', () => {
    for (let at = 0; at < 4; at++) {
      const m = measureSeries(9, [100, 220, 330, 470], at);
      expect(m.range).toBe(0.02);
      expect(m.reading.display).toBe('7.96');
      expect(m.reading.value).toBeCloseTo(9 / 1130, 6);
    }
  });

  it('wählt bei kleinem Strom den kleinsten passenden Bereich', () => {
    // 1 V an 2 × 10 kΩ → 50 µA (mit 1-kΩ-Shunt: 1 V / 21 kΩ = 47,6 µA)
    const m = measureSeries(1, [10_000, 10_000], 1);
    expect(m.range).toBe(0.0002);
    expect(m.reading.unit).toBe('µA');
    expect(m.reading.value).toBeCloseTo(1 / 21_000, 9);
  });

  it('zeigt OL bzw. Sicherung im größten Bereich, wenn der Strom zu groß ist', () => {
    const m = measureSeries(24, [10, 10], 0);
    expect(m.range).toBe(0.2);
    expect(m.reading.overload || m.reading.events.some((e) => e.type === 'fuse-blown')).toBe(true);
  });

  it('Bereichsnamen', () => {
    expect(rangeLabel(0.0002)).toBe('200 µA');
    expect(rangeLabel(0.02)).toBe('20 mA');
  });
});
