import { describe, expect, it } from 'vitest';
import { createRng, drawUntil, eSeriesValues, pickE12, pickE24 } from './rng';
import { E12 } from '../../engine';

describe('createRng (mulberry32)', () => {
  it('ist deterministisch', () => {
    const a = createRng(42);
    const b = createRng(42);
    for (let i = 0; i < 100; i++) expect(a.next()).toBe(b.next());
  });
  it('liefert für verschiedene Seeds verschiedene Folgen', () => {
    const a = createRng(1);
    const b = createRng(2);
    const sa = Array.from({ length: 5 }, () => a.next());
    const sb = Array.from({ length: 5 }, () => b.next());
    expect(sa).not.toEqual(sb);
  });
  it('bekannte Referenzwerte (mulberry32, Seed 1)', () => {
    const r = createRng(1);
    expect(r.next()).toBeCloseTo(0.6270739405881613, 12);
    expect(r.next()).toBeCloseTo(0.002735721180215478, 12);
  });
  it('bleibt in [0, 1) und ist grob gleichverteilt', () => {
    const r = createRng(123);
    const bins = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
    for (let i = 0; i < 10000; i++) {
      const x = r.next();
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThan(1);
      bins[Math.floor(x * 10)]!++;
    }
    for (const b of bins) expect(b).toBeGreaterThan(850);
  });
  it('int liefert alle Werte in [min, max]', () => {
    const r = createRng(7);
    const seen = new Set<number>();
    for (let i = 0; i < 500; i++) {
      const v = r.int(2, 5);
      expect(v).toBeGreaterThanOrEqual(2);
      expect(v).toBeLessThanOrEqual(5);
      seen.add(v);
    }
    expect([...seen].sort()).toEqual([2, 3, 4, 5]);
  });
  it('pick wählt aus der Liste und wirft bei leerer Liste', () => {
    const r = createRng(3);
    for (let i = 0; i < 50; i++) expect(['a', 'b']).toContain(r.pick(['a', 'b']));
    expect(() => r.pick([])).toThrow();
  });
  it('akzeptiert negative und gebrochene Seeds', () => {
    expect(createRng(-5).next()).toBe(createRng(-5).next());
    expect(createRng(3.7).next()).toBe(createRng(3).next());
  });
});

describe('eSeriesValues / pickE12', () => {
  it('10 Ω … 100 kΩ enthält genau 4 Dekaden E12 plus 100 kΩ', () => {
    const v = eSeriesValues('E12', 10, 100e3);
    expect(v.length).toBe(4 * 12 + 1);
    expect(v[0]).toBe(10);
    expect(v.at(-1)).toBe(100e3);
    expect(v).toContain(4700);
    expect(v).toContain(82);
    expect(v).toContain(2200);
  });
  it('Werte sind exakt (keine Gleitkomma-Reste)', () => {
    for (const x of eSeriesValues('E12', 1, 1e6)) expect(String(x)).not.toMatch(/\.\d*(0000|9999)/);
  });
  it('E24 enthält Zwischenwerte', () => {
    expect(eSeriesValues('E24', 1000, 9999)).toContain(5100);
    expect(eSeriesValues('E24', 1000, 9999).length).toBe(24);
  });
  it('pickE12 bleibt im Bereich und trifft nur Normwerte', () => {
    const r = createRng(99);
    for (let i = 0; i < 200; i++) {
      const v = pickE12(r, 100, 10e3);
      expect(v).toBeGreaterThanOrEqual(100);
      expect(v).toBeLessThanOrEqual(10e3);
      const m = v / 10 ** Math.floor(Math.log10(v));
      expect(E12.some((e) => Math.abs(e - m) < 1e-9)).toBe(true);
    }
  });
  it('pickE12 / pickE24 werfen bei leerem Bereich', () => {
    const r = createRng(1);
    expect(() => pickE12(r, 1.3, 1.4)).toThrow();
    expect(() => pickE24(r, 1.25, 1.28)).toThrow();
    expect(pickE24(r, 1.3, 1.3)).toBe(1.3);
  });
  it('pickE12 ist deterministisch', () => {
    const a = Array.from(
      { length: 10 },
      (
        (r) => () =>
          pickE12(r, 10, 1e5)
      )(createRng(5)),
    );
    const b = Array.from(
      { length: 10 },
      (
        (r) => () =>
          pickE12(r, 10, 1e5)
      )(createRng(5)),
    );
    expect(a).toEqual(b);
  });
});

describe('drawUntil', () => {
  it('zieht neu, bis die Bedingung erfüllt ist', () => {
    const v = drawUntil(
      createRng(1),
      (r) => r.int(0, 9),
      (x) => x === 7,
    );
    expect(v).toBe(7);
  });
  it('wirft, wenn nichts passt', () => {
    expect(() =>
      drawUntil(
        createRng(1),
        (r) => r.int(0, 9),
        (x) => x > 9,
        20,
      ),
    ).toThrow();
  });
});
