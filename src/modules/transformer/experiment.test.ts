import { describe, expect, it } from 'vitest';
import { transformerAC } from '../../engine';
import { autoVoltsPerDiv, phaseText, readTrafo, sceneOf, type TrafoParams } from './experiment';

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
    // Gegenprobe mit der geschlossenen Formel; A₁ (0,03 Ω) liegt hier zusätzlich in Reihe zu R₁
    const ref = transformerAC({
      U1: 6,
      f: 50,
      N1: 500,
      N2: 250,
      RL: Infinity,
      R1: 2.5 + 0.03,
      R2: 0.6,
      L1: 0.4,
      k: 0.97,
      RFe: 1000,
    });
    expect(Math.abs(open.U2 / Math.hypot(ref.U2.re, ref.U2.im) - 1)).toBeLessThan(1e-3);
  });

  it('Gleichspannung: nichts übertragen; ideal Kurzschluss, realistisch nur Kupfer + Amperemeter', () => {
    const ideal = readTrafo({ ...base, ac: false, RL: 10 });
    expect(ideal.short).toBe(true);
    expect(ideal.limited).toBe(true);
    // Netzgerät in der Strombegrenzung: Grenzstrom, Klemmenspannung praktisch 0 V
    expect(ideal.I1).toBeCloseTo(5, 9);
    expect(Math.abs(ideal.U1)).toBeLessThan(1e-3);
    expect(ideal.U2).toBe(0);
    const real = readTrafo({ ...base, ac: false, RL: 10, realistic: true });
    expect(real.short).toBe(false);
    expect(real.limited).toBe(false);
    expect(real.I1).toBeCloseTo(6 / (2.5 + 0.03), 4);
    expect(real.U2).toBeCloseTo(0, 9);
    const big = readTrafo({ ...base, U: 12, N1: 250, ac: false, realistic: true });
    expect(big.limited).toBe(true);
    expect(big.I1).toBeCloseTo(5, 9);
    expect(big.U1).toBeCloseTo(5 * 0.6, 6);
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

describe('phaseText', () => {
  it('in Phase, nacheilend, voreilend, gegenphasig', () => {
    expect(phaseText(0.02)).toBe('Beide Kurven sind in Phase.');
    expect(phaseText((-44.5 * Math.PI) / 180)).toBe('u 2 eilt u 1 um etwa 45 Grad nach.');
    expect(phaseText((10 * Math.PI) / 180)).toBe('u 2 eilt u 1 um etwa 10 Grad vor.');
    expect(phaseText(Math.PI)).toBe('u 2 ist gegenphasig zu u 1.');
    expect(phaseText(-Math.PI + 0.01)).toBe('u 2 ist gegenphasig zu u 1.');
  });
});

describe('Versuchsplatz hps-Koffer (Lösungsheft 16.2 / 16.3)', () => {
  const hps = (N1: number, N2: number, core: 'closed' | 'gap' | 'none', U: number) =>
    readTrafo({ U, ac: true, N1, N2, RL: null, realistic: true, hps: core });
  it('Kopplungsgrad 900/900 bei 4 V: 3,94 V / 3,66 V / 0,2 V', () => {
    expect(hps(900, 900, 'closed', 4).U2).toBeCloseTo(3.94, 2);
    expect(hps(900, 900, 'gap', 4).U2).toBeCloseTo(3.66, 2);
    expect(hps(900, 900, 'none', 4).U2).toBeCloseTo(0.2, 3);
  });
  it('Übersetzung 900/300 bei 6 V: U₂ ≈ 1,97 V', () => {
    expect(hps(900, 300, 'closed', 6).U2).toBeCloseTo(1.97, 2);
    expect(hps(900, 300, 'closed', 6).U1).toBeCloseTo(6, 6);
  });
});
