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
    expect(faultOnSwitch({ ...base, setup: 'led', R: 0 }, on)?.kind).toBe('burnt');
    expect(faultOnSwitch(base, { ...on, on: false })).toBeNull();
  });
  it('LED mit 10 Ω und U_F = 2,0 V brennt durch (über 30 mA)', () => {
    const r = computeRun({ ...base, setup: 'led', R: 10, uf: 2 }, { t0: 0, u0: [2.5], on: true });
    expect(r.ledBurnt).toBe(true);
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
    expect(r.limited).toBe(true);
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
