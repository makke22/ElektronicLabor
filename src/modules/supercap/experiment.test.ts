import { describe, expect, it } from 'vitest';
import {
  clock,
  computeRun,
  faultOnSwitch,
  indexAt,
  ledOffTime,
  STEP,
  surgeCrossing,
  toTsv,
  type ExperimentParams,
  type Segment,
} from './experiment';

const base: ExperimentParams = {
  setup: 'charge',
  U: 2.5,
  R: 22,
  C: [100, 100],
  realistic: false,
  reversed: false,
  uf: 2.3,
};
const at = (min: number) => min * 60;

describe('Versuch über die Szene (Idealmodus) – Referenzwerte Abschnitt 6', () => {
  it('Abb. 1 Laden: U_C, I und U_R nach 10 min', () => {
    const seg: Segment = { t0: 0, u0: [0], on: true };
    const r = computeRun(base, seg);
    const k = indexAt(seg, at(10));
    expect(r.uc[0]![k]!).toBeCloseTo(0.597, 3);
    expect(r.i[k]! * 1000).toBeCloseTo(86.5, 1);
    expect(r.uR[k]!).toBeCloseTo(1.903, 3);
    expect(r.i[0]! * 1000).toBeCloseTo(113.6, 1);
  });
  it('Abb. 2 Entladen: U_C = 1,903 V und |I| = 86,5 mA nach 10 min', () => {
    const seg: Segment = { t0: 0, u0: [2.5], on: true };
    const r = computeRun({ ...base, setup: 'discharge' }, seg);
    const k = indexAt(seg, at(10));
    expect(r.uc[0]![k]!).toBeCloseTo(1.903, 3);
    expect(r.i[k]! * 1000).toBeCloseTo(86.5, 1);
  });
  it('Abb. 6/7: nach 5 min parallel 0,165 V, Reihe 0,597 V (je 0,298 V)', () => {
    const seg: Segment = { t0: 0, u0: [0, 0], on: true };
    const par = computeRun({ ...base, setup: 'parallel' }, seg);
    const ser = computeRun({ ...base, setup: 'series' }, seg);
    const k = indexAt(seg, at(5));
    expect(Math.abs(par.uc[0]![k]! - 0.165)).toBeLessThanOrEqual(0.002);
    expect(Math.abs(ser.uTotal[k]! - 0.597)).toBeLessThanOrEqual(0.002);
    expect(Math.abs(ser.uc[0]![k]! - 0.298)).toBeLessThanOrEqual(0.002);
    expect(Math.abs(ser.uc[1]![k]! - 0.298)).toBeLessThanOrEqual(0.002);
  });
  it('Abb. 3 LED: I₀ ≈ 7,6 mA, kaum noch sichtbar (< 1 mA) nach ca. 3 h bei U_C ≈ 2,2 V', () => {
    const seg: Segment = { t0: 0, u0: [2.5], on: true };
    const r = computeRun({ ...base, setup: 'led', R: 33 }, seg);
    expect(r.i[0]! * 1000).toBeCloseTo(7.6, 1);
    const off = ledOffTime(r, seg, 1e-3);
    expect(off).not.toBeNull();
    expect(off! / 3600).toBeGreaterThan(3 * 0.7);
    expect(off! / 3600).toBeLessThan(3 * 1.3);
    expect(Math.abs(r.uc[0]![indexAt(seg, off!)]! - 2.2)).toBeLessThan(0.05);
  });
});

describe('Realistischer Modus', () => {
  it('Amperemeter 0,83 Ω und ESR: I₀ kleiner als ideal (2,5 V / 22,865 Ω)', () => {
    const seg: Segment = { t0: 0, u0: [0], on: true };
    const r = computeRun({ ...base, realistic: true }, seg);
    expect(r.i[0]!).toBeCloseTo(2.5 / (22 + 0.83 + 0.035), 5);
  });
  it('kleinere Kapazität (80 F) lädt schneller', () => {
    const seg: Segment = { t0: 0, u0: [0], on: true };
    const r = computeRun({ ...base, realistic: true, C: [80] }, seg);
    expect(r.uc[0]![indexAt(seg, at(10))]!).toBeGreaterThan(0.597);
  });
});

describe('Fehlerfälle', () => {
  it('falsche Polung, Kurzschluss (≈ 71 A) und LED ohne Vorwiderstand', () => {
    const on: Segment = { t0: 0, u0: [2.5], on: true };
    expect(faultOnSwitch({ ...base, reversed: true }, on)).toEqual({ kind: 'polarity' });
    const short = faultOnSwitch({ ...base, setup: 'discharge', R: 0 }, on);
    expect(short?.kind).toBe('short');
    expect(short && 'current' in short ? short.current : 0).toBeCloseTo(71.4, 1);
    const led = faultOnSwitch({ ...base, setup: 'led', R: 0 }, on);
    expect(led?.kind).toBe('burnt');
    // die LED-Kennlinie begrenzt: etwa 1 A, nicht 71 A
    expect(led && 'current' in led ? led.current : 0).toBeGreaterThan(0.9);
    expect(led && 'current' in led ? led.current : 99).toBeLessThan(1.1);
    expect(faultOnSwitch(base, { ...on, on: false })).toBeNull();
  });
  it('Polung nur mit Netzgerät; Kurzschluss nur bei geladenem Supercap und über 5,2 A', () => {
    const on: Segment = { t0: 0, u0: [2.5], on: true };
    expect(faultOnSwitch({ ...base, setup: 'discharge', reversed: true }, on)).toBeNull();
    expect(faultOnSwitch({ ...base, setup: 'discharge', R: 0 }, { ...on, u0: [0.01] })).toBeNull();
    // realistisch mit Amperemeter 0,83 Ω: 2,5 V / 0,865 Ω ≈ 2,9 A – unter der Dauerstrom-Grenze
    expect(faultOnSwitch({ ...base, setup: 'discharge', R: 0, realistic: true }, on)).toBeNull();
    const r = computeRun({ ...base, setup: 'discharge', R: 0, realistic: true }, on);
    expect(r.i[0]).toBeCloseTo(2.5 / (0.035 + 0.83), 1);
  });
  it('LED mit 10 Ω: U_F = 2,1 V ≈ 37 mA, 2,0 V ≈ 46 mA – beide brennen durch', () => {
    const on: Segment = { t0: 0, u0: [2.5], on: true };
    for (const [uf, mA] of [
      [2.1, 37],
      [2, 46],
    ] as const) {
      const f = faultOnSwitch({ ...base, setup: 'led', R: 10, uf }, on);
      expect(f?.kind).toBe('burnt');
      expect(f && 'current' in f ? f.current * 1000 : 0).toBeCloseTo(mA, -1);
    }
    expect(faultOnSwitch({ ...base, setup: 'led', R: 33 }, on)).toBeNull();
  });
  it('LED-Aufbau ohne Widerstand bei offenem Schalter: endliche Werte (kein NaN)', () => {
    const r = computeRun({ ...base, setup: 'led', R: 0 }, { t0: 0, u0: [2.5], on: false });
    expect(Number.isFinite(r.uc[0]![0]!)).toBe(true);
    expect(r.uc[0]![0]!).toBeCloseTo(2.5, 3);
  });
  it('Netzgerät 3 V: Stoßspannung 2,7 V wird nach etwa 84 min überschritten', () => {
    const seg: Segment = { t0: 0, u0: [0], on: true };
    const r = computeRun({ ...base, U: 3 }, seg);
    // u = 3 V · (1 − e^(−t/2200 s)) = 2,7 V → t = 2200 s · ln 10 ≈ 5066 s (84 min)
    expect(surgeCrossing(r, seg, 0, 3600)).toBeNull();
    const hit = surgeCrossing(r, seg, 3600, 7200);
    expect(hit).not.toBeNull();
    expect(Math.abs(hit!.t - 2200 * Math.log(10))).toBeLessThanOrEqual(STEP);
  });
  it('ohne Vorwiderstand: Netzgerät begrenzt auf 0,3 A, danach konstant', () => {
    const seg: Segment = { t0: 0, u0: [0], on: true };
    const r = computeRun({ ...base, R: 0 }, seg);
    expect(r.limitedUntil).toBeGreaterThan(0);
    expect(r.i[0]).toBeCloseTo(0.3, 6);
    // 2,5 V · 100 F / 0,3 A ≈ 833 s
    expect(r.uc[0]![indexAt(seg, 400)]!).toBeCloseTo((0.3 * Math.round(400 / STEP) * STEP) / 100, 6);
    expect(r.uc[0]![indexAt(seg, 1200)]!).toBeCloseTo(2.5, 6);
    expect(r.i[indexAt(seg, 1200)]).toBe(0);
  });
});

describe('Hilfsfunktionen', () => {
  it('Stoppuhr und Tabelle', () => {
    expect(clock(0)).toBe('0:00');
    expect(clock(605)).toBe('10:05');
    expect(clock(3 * 3600 + 7)).toBe('3:00:07');
    expect(toTsv(['t', 'U'], [['0', '0,000']])).toBe('t\tU\n0\t0,000');
  });
});

describe('Strombegrenzung mit Vorwiderstand', () => {
  it('10 V über 22 Ω: konstant 0,300 A, U_R = 6,6 V, bis U_C = 10 V − 0,3 A · 22 Ω = 3,4 V', () => {
    const seg: Segment = { t0: 0, u0: [0], on: true };
    const r = computeRun({ ...base, U: 10 }, seg);
    expect(r.i[0]).toBeCloseTo(0.3, 6);
    expect(r.uR[0]).toBeCloseTo(6.6, 6);
    // Umschalten nach 3,4 V · 100 F / 0,3 A ≈ 1133 s, danach RC-Verlauf mit sinkendem Strom
    expect(r.limitedUntil * STEP).toBeGreaterThan(1100);
    expect(r.limitedUntil * STEP).toBeLessThan(1150);
    const k = r.limitedUntil + 200;
    expect(r.i[k]!).toBeLessThan(0.3);
    expect(Math.abs((10 - r.uc[0]![k]!) / 22 - r.i[k]!)).toBeLessThan(1e-3);
  });
  it('2,5 V über 22 Ω: keine Begrenzung (113,6 mA)', () => {
    const r = computeRun(base, { t0: 0, u0: [0], on: true });
    expect(r.limitedUntil).toBe(0);
  });
});
