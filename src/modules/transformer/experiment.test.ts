import { describe, expect, it } from 'vitest';
import { transformerAC } from '../../engine';
import { autoVoltsPerDiv, readTrafo, sceneOf, type TrafoParams } from './experiment';

const base: TrafoParams = { U: 6, ac: true, N1: 500, N2: 250, RL: null, realistic: false };

describe('Versuch Transformator – Messwerte', () => {
  it('ideal im Leerlauf: U₂ = U₁ · N₂/N₁, keine Ströme', () => {
    const r = readTrafo(base);
    expect(r.U1).toBeCloseTo(6, 6);
    expect(r.U2).toBeCloseTo(3, 6);
    // nur die 10-MΩ-Voltmeter belasten: unter 1 µA
    expect(r.I1).toBeLessThan(1e-6);
    expect(r.I2).toBeLessThan(1e-6);
  });

  it('ideal mit 10 Ω: I₂ = 300 mA, I₁ = 150 mA, P₁ = P₂ = 0,9 W, in Phase', () => {
    const r = readTrafo({ ...base, RL: 10 });
    expect(r.I2).toBeCloseTo(0.3, 5);
    expect(r.I1).toBeCloseTo(0.15, 5);
    expect(r.P1).toBeCloseTo(0.9, 5);
    expect(r.P2).toBeCloseTo(0.9, 5);
    expect(r.phase).toBeCloseTo(0, 6);
  });

  it('hochsetzen 250 → 1000: aus 6 V werden 24 V', () => {
    expect(readTrafo({ ...base, N1: 250, N2: 1000 }).U2).toBeCloseTo(24, 6);
  });

  it('realistisch: Leerlaufstrom, Spannungsfall unter Last, Wirkungsgrad unter 100 %', () => {
    const open = readTrafo({ ...base, realistic: true });
    const load = readTrafo({ ...base, realistic: true, RL: 10 });
    expect(open.I1).toBeGreaterThan(0.01);
    expect(load.U2).toBeLessThan(open.U2);
    const eta = load.P2 / load.P1;
    expect(eta).toBeGreaterThan(0.5);
    expect(eta).toBeLessThan(1);
    // Gegenprobe mit der geschlossenen Formel; A₁ (0,83 Ω) liegt hier zusätzlich in Reihe zu R₁
    const ref = transformerAC({
      U1: 6,
      f: 50,
      N1: 500,
      N2: 250,
      RL: Infinity,
      R1: 2.5 + 0.83,
      R2: 0.6,
      L1: 0.4,
      k: 0.97,
      RFe: 300,
    });
    expect(Math.abs(open.U2 / Math.hypot(ref.U2.re, ref.U2.im) - 1)).toBeLessThan(1e-3);
  });

  it('Gleichspannung: nichts übertragen; ideal Kurzschluss, realistisch nur Kupfer + Amperemeter', () => {
    const ideal = readTrafo({ ...base, ac: false, RL: 10 });
    expect(ideal.short).toBe(true);
    expect(ideal.U2).toBe(0);
    const real = readTrafo({ ...base, ac: false, RL: 10, realistic: true });
    expect(real.short).toBe(false);
    expect(real.I1).toBeCloseTo(6 / (2.5 + 0.83), 4);
    expect(real.U2).toBeCloseTo(0, 9);
  });

  it('Szene: galvanisch getrennt, Trafo mit Windungszahlen', () => {
    const s = sceneOf({ ...base, RL: 47 });
    const t = s.circuit.components.find((c) => c.kind === 'transformer');
    expect(t).toMatchObject({ N1: 500, N2: 250, p1: 'a', p2: '0', s1: 's', s2: 'r' });
    expect(s.circuit.components.some((c) => c.id === 'RL')).toBe(true);
    expect(sceneOf(base).circuit.components.some((c) => c.id === 'RL')).toBe(false);
  });

  it('Volt je Teil: Spitze höchstens 3,5 Teile', () => {
    expect(autoVoltsPerDiv(8.49)).toBe(5);
    expect(autoVoltsPerDiv(1)).toBe(0.5);
    expect(autoVoltsPerDiv(33.9)).toBe(10);
    expect(autoVoltsPerDiv(1000)).toBe(20);
  });
});
