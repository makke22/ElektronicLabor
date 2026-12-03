import { describe, expect, it } from 'vitest';
import {
  axisPrefix,
  axisTitle,
  decimalsForStep,
  formatDecimal,
  formatSignificant,
  formatTicks,
  niceCeil,
} from './format';
import { buildUIData } from './uiData';
import { capDevicePixelRatio } from './dpr';

describe('Diagramm-Zahlenformat', () => {
  it('formatiert deutsch mit Dezimalkomma und echtem Minus', () => {
    expect(formatDecimal(2.5, 1)).toBe('2,5');
    expect(formatDecimal(-0.25, 2)).toBe('−0,25');
    expect(formatDecimal(-0.001, 1)).toBe('0,0');
    expect(formatDecimal(1500, 0)).toBe('1500');
    expect(formatSignificant(9.574468)).toBe('9,57');
    expect(formatSignificant(0)).toBe('0');
    expect(formatSignificant(Number.NaN)).toBe('–');
  });

  it('wählt Nachkommastellen nach der Teilung', () => {
    expect(decimalsForStep(5)).toBe(0);
    expect(decimalsForStep(0.5)).toBe(1);
    expect(decimalsForStep(0.25)).toBe(2);
    expect(formatTicks([0, 0.0025, 0.005], 1e-3)).toEqual(['0,0', '2,5', '5,0']);
  });

  it('bildet Achsentitel nach CEI EN 60027 mit SI-Präfix', () => {
    expect(axisTitle('I', 'A', axisPrefix(0.0255))).toBe('I in mA');
    expect(axisTitle('I', 'A', axisPrefix(1.2e-4))).toBe('I in µA');
    expect(axisTitle('U', 'V', axisPrefix(12))).toBe('U in V');
  });

  it('rundet Achsenenden auf runde Werte auf', () => {
    expect(niceCeil(0.0268)).toBeCloseTo(0.03, 12);
    expect(niceCeil(5.25e-5)).toBeCloseTo(6e-5, 12);
    expect(niceCeil(1)).toBe(1);
  });
});

describe('buildUIData', () => {
  it('berechnet I = U / R auf dem Raster und fügt Messpunkte ein', () => {
    const d = buildUIData([{ R: 100, label: '' }], 10, 11, { U: 5, I: 0.05 }, [{ U: 2.5, I: 0.024 }]);
    expect(d.x).toHaveLength(12);
    expect(d.x[3]).toBe(2.5);
    expect(d.lineValues[0]![11]).toBeCloseTo(0.1, 12);
    expect(d.meas[3]).toBe(0.024);
    expect(d.op[d.x.indexOf(5)]).toBe(0.05);
    expect(d.yRange).toEqual([0, 0.12]);
    expect(d.xRange).toEqual([0, 10]);
  });

  it('liefert keine Werte für ungültige Widerstände', () => {
    const d = buildUIData([{ R: 0, label: '' }], 10, 3);
    expect(d.lineValues[0]).toEqual([null, null, null]);
  });
});

describe('capDevicePixelRatio', () => {
  it('begrenzt devicePixelRatio auf 2', () => {
    const w = window as Window & { __elektrolabDprCap?: true };
    const prevFlag = w.__elektrolabDprCap;
    delete w.__elektrolabDprCap;
    Object.defineProperty(window, 'devicePixelRatio', { configurable: true, get: () => 3 });
    capDevicePixelRatio();
    expect(window.devicePixelRatio).toBe(2);
    Object.defineProperty(window, 'devicePixelRatio', { configurable: true, value: 1, writable: true });
    if (prevFlag) w.__elektrolabDprCap = prevFlag;
  });
});
