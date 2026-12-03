import { describe, expect, it } from 'vitest';
import { readMeter, displaySpec, formatDisplay, isOverload } from './readMeter';
import {
  METER_RANGES,
  ammeterSpec,
  isValidRange,
  ohmOpenVoltage,
  ohmTestCurrent,
  resolveRange,
  type ActiveMeterMode,
} from './spec';
import type { Circuit, MeterMode } from '../model/types';
import { G, I, M, R, V, W, circuit, expectClose } from '../test-utils/builders';

const voltmeterOnSource = (U: number, range: number, swapped = false): Circuit =>
  circuit(V('U1', 'n1', G, U), swapped ? M('M1', G, 'n1', 'V_DC', range) : M('M1', 'n1', G, 'V_DC', range));
const ammeterInSeries = (mode: MeterMode, range: number, U: number, Rl: number): Circuit =>
  circuit(V('U1', 'n1', G, U), M('M1', 'n1', 'n2', mode, range), R('RL', 'n2', G, Rl));
const ohmmeterOn = (Rx: number, range: number): Circuit =>
  circuit(R('RX', 'n1', G, Rx), M('M1', 'n1', G, 'OHM', range));

describe('Kenndaten', () => {
  it('Prüfströme je Ohm-Bereich', () => {
    expect([200, 2000, 20e3, 200e3, 2e6, 20e6].map(ohmTestCurrent)).toEqual([
      1e-3, 1e-3, 1e-4, 1e-5, 1e-6, 1e-7,
    ]);
    expect(ohmTestCurrent(1e9)).toBe(1e-7);
    expect(ohmOpenVoltage(2000)).toBe(3);
  });
  it('Shunts je mA-Bereich und 10-A-Buchse', () => {
    expect(METER_RANGES.A_DC_mA.map((r) => ammeterSpec('A_DC_mA', r).shunt)).toEqual([1000, 100, 10, 1]);
    expect(ammeterSpec('A_DC_mA', 0.2).fuse).toBe(0.2);
    expect(ammeterSpec('A_DC_10A', 10)).toEqual({ shunt: 0.01, fuse: 10 });
  });
  it('Bereichsprüfung und Fallback', () => {
    expect(isValidRange('V_DC', 20)).toBe(true);
    expect(isValidRange('V_DC', 0.2 + 1e-17)).toBe(true);
    expect(isValidRange('V_DC', 10)).toBe(false);
    expect(resolveRange('OHM', NaN)).toBe(20e6);
    expect(resolveRange('V_DC', -1)).toBe(600);
    expect(resolveRange('V_DC', 20)).toBe(20);
  });
  it('Anzeigeeinheit und Dezimalstellen je Bereich', () => {
    const table: [ActiveMeterMode, number, string, number][] = [
      ['V_DC', 0.2, 'mV', 1],
      ['V_DC', 2, 'V', 3],
      ['V_DC', 20, 'V', 2],
      ['V_DC', 200, 'V', 1],
      ['V_DC', 600, 'V', 0],
      ['A_DC_mA', 0.0002, 'µA', 1],
      ['A_DC_mA', 0.002, 'mA', 3],
      ['A_DC_mA', 0.02, 'mA', 2],
      ['A_DC_mA', 0.2, 'mA', 1],
      ['A_DC_10A', 10, 'A', 2],
      ['OHM', 200, 'Ω', 1],
      ['OHM', 2000, 'kΩ', 3],
      ['OHM', 20e3, 'kΩ', 2],
      ['OHM', 200e3, 'kΩ', 1],
      ['OHM', 2e6, 'MΩ', 3],
      ['OHM', 20e6, 'MΩ', 2],
    ];
    for (const [mode, range, unit, decimals] of table) {
      expect(displaySpec(mode, range)).toMatchObject({ unit, decimals });
    }
    expect(formatDisplay(-0.0001, displaySpec('V_DC', 2))).toBe('0.000');
    expect(isOverload(1.999, 2)).toBe(false);
    expect(isOverload(1.9991, 2)).toBe(true);
  });
});

describe('readMeter – Spannung', () => {
  it('9 V in allen Bereichen', () => {
    expect(readMeter(voltmeterOnSource(9, 20), 'M1')).toEqual({
      display: '9.00',
      value: 9,
      unit: 'V',
      overload: false,
      events: [],
    });
    expect(readMeter(voltmeterOnSource(9, 200), 'M1').display).toBe('9.0');
    expect(readMeter(voltmeterOnSource(9, 600), 'M1').display).toBe('9');
    const ol = readMeter(voltmeterOnSource(9, 2), 'M1');
    expect(ol).toMatchObject({ display: 'OL', overload: true, unit: 'V' });
    expect(Number.isNaN(ol.value)).toBe(true);
    expect(ol.events).toEqual([{ type: 'meter-overload', meterId: 'M1' }]);
  });

  it('mV-Bereich und vertauschte Leitungen', () => {
    expect(readMeter(voltmeterOnSource(0.1234, 0.2), 'M1')).toMatchObject({ display: '123.4', unit: 'mV' });
    expect(readMeter(voltmeterOnSource(9, 20, true), 'M1').display).toBe('-9.00');
  });

  it('OL exakt an der Grenze 1999/2000 Digits', () => {
    expect(readMeter(voltmeterOnSource(1.999, 2), 'M1')).toMatchObject({ display: '1.999', overload: false });
    expect(readMeter(voltmeterOnSource(-1.999, 2), 'M1').display).toBe('-1.999');
    expect(readMeter(voltmeterOnSource(1.9995, 2), 'M1').display).toBe('OL');
    expect(readMeter(voltmeterOnSource(2, 2), 'M1').display).toBe('OL');
    expect(readMeter(voltmeterOnSource(19.99, 20), 'M1').display).toBe('19.99');
    expect(readMeter(voltmeterOnSource(20, 20), 'M1').display).toBe('OL');
    expect(readMeter(voltmeterOnSource(0.1999, 0.2), 'M1').display).toBe('199.9');
    expect(readMeter(voltmeterOnSource(0.2, 0.2), 'M1').display).toBe('OL');
  });

  it('Belastung durch 10 MΩ Innenwiderstand', () => {
    const c = circuit(
      V('U1', 'n1', G, 10),
      R('R1', 'n1', 'n2', 10e6),
      R('R2', 'n2', G, 10e6),
      M('M1', 'n2', G, 'V_DC', 20),
    );
    const r = readMeter(c, 'M1');
    expectClose(r.value, 10 / 3);
    expect(r.display).toBe('3.33');
  });

  it('nicht angeschlossen, aus, unbekannt', () => {
    expect(readMeter(circuit(M('M1', null, G, 'V_DC', 20)), 'M1')).toMatchObject({
      display: '0.00',
      value: 0,
    });
    expect(readMeter(circuit(M('M1', 'n1', null, 'A_DC_mA', 0.2)), 'M1')).toMatchObject({
      display: '0.0',
      unit: 'mA',
    });
    const off = readMeter(circuit(M('M1', 'n1', G, 'off', 20)), 'M1');
    expect(off).toMatchObject({ display: '', unit: '', overload: false, events: [] });
    expect(Number.isNaN(off.value)).toBe(true);
    expect(readMeter(voltmeterOnSource(9, 20), 'nix').display).toBe('');
    expect(readMeter(voltmeterOnSource(9, 20), 'U1').display).toBe('');
  });

  it('ungültiger Bereich: größter Bereich', () => {
    expect(readMeter(voltmeterOnSource(9, NaN), 'M1').display).toBe('9');
  });

  it('nicht lösbare Schaltung: Err', () => {
    const c = circuit(V('U1', 'n1', G, 9), R('R1', 'n1', G, 1e-320), M('M1', 'n1', G, 'V_DC', 20));
    expect(readMeter(c, 'M1')).toMatchObject({ display: 'Err', overload: false });
  });
});

describe('readMeter – Strom', () => {
  it('mA-Bereiche mit Shunt je Bereich', () => {
    const r20 = readMeter(ammeterInSeries('A_DC_mA', 0.02, 9, 1000), 'M1');
    expectClose(r20.value, 9 / 1010);
    expect(r20).toMatchObject({ display: '8.91', unit: 'mA', overload: false });
    const r200 = readMeter(ammeterInSeries('A_DC_mA', 0.2, 9, 1000), 'M1');
    expectClose(r200.value, 9 / 1001);
    expect(r200.display).toBe('9.0');
    const r2u = readMeter(ammeterInSeries('A_DC_mA', 0.0002, 9, 100e3), 'M1');
    expectClose(r2u.value, 9 / 101e3);
    expect(r2u).toMatchObject({ display: '89.1', unit: 'µA' });
    expect(readMeter(ammeterInSeries('A_DC_mA', 0.002, 9, 1000), 'M1')).toMatchObject({
      display: 'OL',
      overload: true,
    });
  });

  it('10-A-Buchse und vertauschte Leitungen', () => {
    const r = readMeter(ammeterInSeries('A_DC_10A', 10, 9, 1), 'M1');
    expectClose(r.value, 9 / 1.01);
    expect(r).toMatchObject({ display: '8.91', unit: 'A' });
    const c = circuit(V('U1', 'n1', G, 9), M('M1', 'n2', 'n1', 'A_DC_mA', 0.02), R('RL', 'n2', G, 1000));
    expect(readMeter(c, 'M1').display).toBe('-8.91');
  });

  it('Grenze 1999 Digits mit eingeprägtem Strom', () => {
    const at = (i: number): string =>
      readMeter(circuit(I('I1', G, 'n1', i), M('M1', 'n1', G, 'A_DC_mA', 0.002)), 'M1').display;
    expect(at(0.001999)).toBe('1.999');
    expect(at(0.002)).toBe('OL');
  });

  it('Amperemeter parallel zur Quelle: Sicherung brennt, Anzeige 0.0', () => {
    const r = readMeter(
      circuit(V('U1', 'n1', G, 9), R('R1', 'n1', G, 100), M('M1', 'n1', G, 'A_DC_mA', 0.2)),
      'M1',
    );
    expect(r).toMatchObject({ display: '0.0', value: 0, unit: 'mA', overload: false });
    expect(r.events).toContainEqual({ type: 'fuse-blown', fuseId: 'M1:fuse', current: 9 });
    expect(r.events).toContainEqual({ type: 'ammeter-parallel', meterId: 'M1', current: 9 });
  });

  it('10-A-Buchse brennt erst über 10 A', () => {
    const r = readMeter(circuit(V('U1', 'n1', G, 1), M('M1', 'n1', G, 'A_DC_10A', 10)), 'M1');
    expect(r.display).toBe('0.00');
    expect(r.events.map((e) => e.type)).toEqual(['fuse-blown', 'ammeter-parallel']);
  });
});

describe('readMeter – Widerstand', () => {
  it('Widerstände in passenden Bereichen', () => {
    expect(readMeter(ohmmeterOn(150, 200), 'M1')).toMatchObject({ display: '150.0', unit: 'Ω' });
    expect(readMeter(ohmmeterOn(1000, 2000), 'M1')).toMatchObject({
      display: '1.000',
      unit: 'kΩ',
      value: 1000,
    });
    expect(readMeter(ohmmeterOn(10e3, 20e3), 'M1')).toMatchObject({ display: '10.00', unit: 'kΩ' });
    expect(readMeter(ohmmeterOn(47e3, 200e3), 'M1')).toMatchObject({ display: '47.0', unit: 'kΩ' });
    expect(readMeter(ohmmeterOn(1.5e6, 2e6), 'M1')).toMatchObject({ display: '1.500', unit: 'MΩ' });
    expect(readMeter(ohmmeterOn(10e6, 20e6), 'M1')).toMatchObject({ display: '10.00', unit: 'MΩ' });
    expectClose(readMeter(ohmmeterOn(4700, 20e3), 'M1').value, 4700);
  });

  it('Grenze 1999 Digits und offene Prüfspitzen', () => {
    expect(readMeter(ohmmeterOn(1999, 2000), 'M1').display).toBe('1.999');
    expect(readMeter(ohmmeterOn(2000, 2000), 'M1').display).toBe('OL');
    expect(readMeter(ohmmeterOn(470, 200), 'M1')).toMatchObject({ display: 'OL', overload: true });
    const open = readMeter(circuit(M('M1', 'n1', G, 'OHM', 2000)), 'M1');
    expect(open).toMatchObject({
      display: 'OL',
      overload: true,
      events: [{ type: 'meter-overload', meterId: 'M1' }],
    });
    expect(readMeter(circuit(M('M1', null, G, 'OHM', 2000)), 'M1').display).toBe('OL');
  });

  it('Ohmmessung unter Spannung: Err und ohm-under-voltage', () => {
    const c = circuit(
      V('U1', 'n1', G, 9),
      R('R1', 'n1', 'n2', 1000),
      R('R2', 'n2', G, 1000),
      M('M1', 'n2', G, 'OHM', 2000),
    );
    const before = JSON.stringify(c);
    const r = readMeter(c, 'M1');
    expect(r).toMatchObject({ display: 'Err', overload: false, unit: 'kΩ' });
    expect(r.events).toHaveLength(1);
    const e = r.events[0]!;
    expect(e.type === 'ohm-under-voltage' && e.meterId === 'M1').toBe(true);
    if (e.type === 'ohm-under-voltage') expectClose(e.voltage, 4.5);
    expect(JSON.stringify(c)).toBe(before);
  });

  it('kleine Fremdspannung unter 0,1 V wird toleriert', () => {
    const c = circuit(V('U1', 'n1', G, 0.05, 1000), M('M1', 'n1', G, 'OHM', 2000));
    expect(readMeter(c, 'M1').display).not.toBe('Err');
  });

  it('Prüfspitzen an verschiedenen, getrennten Schaltungsteilen: OL statt Err', () => {
    const c = circuit(
      V('U1', 'n1', G, 9),
      R('R1', 'n1', G, 100),
      R('R2', 'x', 'y', 100),
      M('M1', 'n1', 'x', 'OHM', 2000),
    );
    expect(readMeter(c, 'M1').display).toBe('OL');
  });

  it('Anzeige höchstens 3½ Stellen', () => {
    const vals = [0.0123, 0.15, 1.2345, 12.345, 150, 599];
    for (const U of vals) {
      for (const range of METER_RANGES.V_DC) {
        const d = readMeter(voltmeterOnSource(U, range), 'M1').display;
        if (d === 'OL') continue;
        const digits = d.replace(/[-.]/g, '');
        expect(digits.length).toBeLessThanOrEqual(4);
        if (digits.length === 4) expect(Number(digits[0])).toBeLessThanOrEqual(1);
      }
    }
  });

  it('Drahtbrücke statt Widerstand: 0 Ω', () => {
    const c = circuit(W('W1', 'n1', G), M('M1', 'n1', G, 'OHM', 200));
    expect(readMeter(c, 'M1').display).toBe('0.0');
  });
});
