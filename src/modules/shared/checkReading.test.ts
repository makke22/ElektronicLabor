import { describe, expect, it } from 'vitest';
import type { MeterReading } from '../../engine';
import { checkReading, displayedCurrent } from './checkReading';

const reading = (display: string, unit: string): MeterReading => ({
  display,
  unit,
  value: NaN,
  overload: false,
  events: [],
});

describe('checkReading (abgelesener Strom)', () => {
  it('Anzeige als Wert und Auflösung', () => {
    const d = displayedCurrent(reading('7.96', 'mA'));
    expect(d.value).toBeCloseTo(0.00796, 12);
    expect(d.count).toBeCloseTo(0.00001, 12);
    expect(displayedCurrent(reading('187.5', 'µA')).value).toBeCloseTo(187.5e-6, 12);
  });

  it('genau abgelesen bzw. eine Stelle daneben ist richtig', () => {
    expect(checkReading('I', 'I', reading('7.96', 'mA'), '7,96').status).toBe('correct');
    expect(checkReading('I', 'I', reading('7.96', 'mA'), '7,97').status).toBe('correct');
    // kleine Anzeige: 0.5 µA → eine Stelle sind 20 %
    expect(checkReading('I', 'I', reading('0.5', 'µA'), '0,0006').status).toBe('correct');
  });

  it('µA-Anzeige in mA umgerechnet ist richtig', () => {
    expect(checkReading('I', 'I', reading('187.5', 'µA'), '0,1875').status).toBe('correct');
  });

  it('der gerechnete Idealwert (1 % daneben) ist nur „fast“', () => {
    const r = checkReading('I', 'I', reading('7.96', 'mA'), '8,04');
    expect(r.status).toBe('close');
    expect(r.message).toMatch(/Trag genau ab/);
  });

  it('weit daneben ist falsch', () => {
    expect(checkReading('I', 'I', reading('7.96', 'mA'), '5').status).toBe('wrong');
  });
});
