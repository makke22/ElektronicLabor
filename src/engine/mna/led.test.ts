import { describe, expect, it } from 'vitest';
import { solveDC } from './solve';
import { readMeter } from '../meter/readMeter';
import { validateCircuit } from '../model/validate';
import { ledSeriesCurrent } from '../analytic/dc';
import {
  LED_I_MAX,
  LED_UF,
  ledCurrent,
  ledSaturationCurrent,
  ledVoltage,
  limitLedStep,
  type LedColor,
} from '../led/spec';
import { G, L, M, R, V, circuit } from '../test-utils/builders';

const COLORS: LedColor[] = ['red', 'green', 'blue'];
const rel = (a: number, b: number) => Math.abs(a - b) / Math.abs(b);

describe('LED-Kennlinie (Shockley)', () => {
  it.each(COLORS)('%s: U_F bei 20 mA wie im Plan (1,8 / 2,1 / 3,0 V)', (color) => {
    expect(ledVoltage(color, 0.02)).toBeCloseTo(LED_UF[color], 9);
    expect(rel(ledCurrent(color, LED_UF[color]), 0.02)).toBeLessThan(1e-6);
  });
  it('Strom wächst exponentiell: +n·U_T·ln 10 ≈ 118 mV je Faktor 10', () => {
    const du = ledVoltage('red', 0.01) - ledVoltage('red', 0.001);
    expect(du).toBeCloseTo(2 * 0.025693 * Math.log(10), 6);
  });
  it('Sperrrichtung: praktisch kein Strom', () => {
    expect(Math.abs(ledCurrent('red', -9))).toBeLessThan(1e-10);
    expect(ledSaturationCurrent('blue')).toBeLessThan(ledSaturationCurrent('red'));
  });
  it('Schrittbegrenzung: große Sprünge oberhalb der kritischen Spannung werden logarithmisch', () => {
    expect(limitLedStep('red', 9, 0)).toBeLessThan(1);
    expect(limitLedStep('red', 9, 1.7)).toBeLessThan(1.7 + 0.3);
    expect(limitLedStep('red', 1.7001, 1.7)).toBe(1.7001);
    expect(limitLedStep('red', -5, 1.7)).toBe(-5);
  });
});

describe('MNA mit LED (Newton-Raphson)', () => {
  it.each([
    ['red', 9, 470],
    ['green', 9, 470],
    ['blue', 9, 330],
    ['red', 4.5, 150],
    ['blue', 12, 680],
    ['green', 24, 1200],
    ['red', 2, 100],
  ] as const)('%s an %d V mit %d Ω: Strom wie Bisektion (< 0,1 %)', (color, U, Rv) => {
    const s = solveDC(circuit(V('U1', 'p', G, U), R('R1', 'p', 'a', Rv), L('D1', 'a', G, color)));
    const ref = ledSeriesCurrent(U, Rv, (I) => ledVoltage(color, I));
    expect(s.ok).toBe(true);
    expect(rel(s.branchCurrents.get('D1')!, ref)).toBeLessThan(1e-3);
    expect(rel(s.branchCurrents.get('R1')!, ref)).toBeLessThan(1e-3);
    // Maschenregel: U = U_R + U_LED
    expect(s.nodeVoltages.get('a')! + Rv * s.branchCurrents.get('R1')!).toBeCloseTo(U, 6);
    expect(s.power.get('D1')!).toBeCloseTo(s.nodeVoltages.get('a')! * ref, 6);
  });

  it('Faustformel: rot, 9 V, 360 Ω → knapp 20 mA', () => {
    const s = solveDC(circuit(V('U1', 'p', G, 9), R('R1', 'p', 'a', 360), L('D1', 'a', G, 'red')));
    expect(s.branchCurrents.get('D1')!).toBeGreaterThan(0.019);
    expect(s.branchCurrents.get('D1')!).toBeLessThan(0.0201);
  });

  it('falsch herum (Sperrrichtung): kein Strom, ganze Spannung an der LED', () => {
    const s = solveDC(circuit(V('U1', 'p', G, 9), R('R1', 'p', 'a', 470), L('D1', G, 'a', 'red')));
    expect(Math.abs(s.branchCurrents.get('D1')!)).toBeLessThan(1e-8);
    expect(s.nodeVoltages.get('a')!).toBeCloseTo(9, 4);
    expect(s.events).toEqual([]);
  });

  it('ohne Vorwiderstand: LED brennt durch und ist danach offen', () => {
    const s = solveDC(circuit(V('U1', 'p', G, 9), L('D1', 'p', G, 'red')));
    const ev = s.events.find((e) => e.type === 'led-burnt');
    expect(ev).toMatchObject({ type: 'led-burnt', ledId: 'D1' });
    expect(ev && 'current' in ev ? ev.current : 0).toBeGreaterThan(LED_I_MAX);
    expect(s.branchCurrents.get('D1')).toBe(0);
    expect(s.branchCurrents.get('U1')).toBe(0);
  });

  it('zu kleiner Vorwiderstand (9 V, 100 Ω ≈ 72 mA): brennt durch', () => {
    const s = solveDC(circuit(V('U1', 'p', G, 9), R('R1', 'p', 'a', 100), L('D1', 'a', G, 'red')));
    expect(s.events.map((e) => e.type)).toContain('led-burnt');
  });

  it('knapp unter dem Höchststrom bleibt sie heil', () => {
    const s = solveDC(circuit(V('U1', 'p', G, 9), R('R1', 'p', 'a', 270), L('D1', 'a', G, 'red')));
    expect(s.branchCurrents.get('D1')!).toBeLessThan(LED_I_MAX);
    expect(s.events).toEqual([]);
  });

  it('durchgebrannte LED (burnt) leitet nicht', () => {
    const s = solveDC(circuit(V('U1', 'p', G, 9), R('R1', 'p', 'a', 470), L('D1', 'a', G, 'red', true)));
    expect(s.branchCurrents.get('D1')).toBe(0);
    expect(s.branchCurrents.get('R1')).toBe(0);
  });

  it('zwei LEDs in Reihe teilen sich die Spannung (rot + grün)', () => {
    const s = solveDC(
      circuit(
        V('U1', 'p', G, 12),
        R('R1', 'p', 'a', 330),
        L('D1', 'a', 'b', 'red'),
        L('D2', 'b', G, 'green'),
      ),
    );
    const ref = ledSeriesCurrent(12, 330, (I) => ledVoltage('red', I) + ledVoltage('green', I));
    expect(rel(s.branchCurrents.get('D1')!, ref)).toBeLessThan(1e-3);
    expect(rel(s.branchCurrents.get('D2')!, ref)).toBeLessThan(1e-3);
  });

  it('rote und blaue LED parallel an einem Vorwiderstand: die rote übernimmt fast den ganzen Strom', () => {
    const s = solveDC(
      circuit(V('U1', 'p', G, 9), R('R1', 'p', 'a', 470), L('D1', 'a', G, 'red'), L('D2', 'a', G, 'blue')),
    );
    const ir = s.branchCurrents.get('D1')!;
    const ib = s.branchCurrents.get('D2')!;
    expect(ir + ib).toBeCloseTo(s.branchCurrents.get('R1')!, 9);
    expect(ib / ir).toBeLessThan(1e-6);
    expect(ib).toBeCloseTo(ledCurrent('blue', s.nodeVoltages.get('a')!), 12);
  });

  it('offener Kreis: LED ohne Rückleiter bleibt stromlos, keine Konvergenzprobleme', () => {
    const s = solveDC(circuit(V('U1', 'p', G, 9), R('R1', 'p', 'a', 470), L('D1', 'a', 'x', 'red')));
    expect(s.ok).toBe(true);
    expect(Math.abs(s.branchCurrents.get('D1')!)).toBeLessThan(1e-12);
    // freies Katodenende liegt über die (stromlose) LED auf dem Potential der Anode
    expect(s.nodeVoltages.get('x')!).toBeCloseTo(9, 6);
  });

  it('Voltmeter an der LED misst die Durchlassspannung', () => {
    const c = circuit(
      V('U1', 'p', G, 9),
      R('R1', 'p', 'a', 470),
      L('D1', 'a', G, 'red'),
      M('M1', 'a', G, 'V_DC', 20),
    );
    const r = readMeter(c, 'M1');
    const ref = ledVoltage(
      'red',
      ledSeriesCurrent(9, 470, (I) => ledVoltage('red', I)),
    );
    expect(rel(r.value, ref)).toBeLessThan(5e-3);
  });

  it('Validierung: unbekannte Farbe ist ungültig', () => {
    const bad = circuit(V('U1', 'p', G, 9), { kind: 'led', id: 'D1', a: 'p', b: G, color: 'pink' as 'red' });
    expect(validateCircuit(bad).errors.map((e) => e.code)).toContain('invalid-value');
    expect(solveDC(bad).branchCurrents.get('D1')).toBe(0);
  });
});
