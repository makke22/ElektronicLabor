/**
 * Unabhängige Referenztests (physics-reviewer) für das Multimeter-Modell laut docs/engine-api.md.
 * Innenschaltung: V_DC 10 MΩ ; A_DC_mA Shunt 1 Ω + Sicherung 0,2 A ; A_DC_10A 0,01 Ω + 10 A ;
 * OHM Prüfstrom 1 mA (≤ 2 kΩ) bzw. 1 µA (≥ 20 kΩ). 3½ Stellen, max. 1999 Digits.
 * Toleranz: relativer Fehler < 1e-3.
 */
import { describe, expect, it } from 'vitest';
import { readMeter, solveDC } from '../index';
import type { Circuit, Component, MeterMode, MeterReading } from '../index';

const G = '0';

function expectClose(actual: number | undefined, expected: number, rel = 1e-3): void {
  expect(actual, `Wert fehlt (erwartet ${expected})`).toBeTypeOf('number');
  const a = actual as number;
  expect(Number.isFinite(a), `Wert ${a} ist nicht endlich (erwartet ${expected})`).toBe(true);
  if (expected === 0) {
    expect(Math.abs(a)).toBeLessThan(1e-9);
    return;
  }
  const err = Math.abs((a - expected) / expected);
  expect(err, `Ist ${a}, Soll ${expected}, rel. Fehler ${err}`).toBeLessThan(rel);
}

const circuit = (...components: Component[]): Circuit => ({ id: 'review-meter', components });
const R = (id: string, a: string, b: string, value: number): Component => ({
  kind: 'resistor',
  id,
  a,
  b,
  R: value,
});
const V = (id: string, pos: string, neg: string, U: number): Component => ({
  kind: 'vsource',
  id,
  pos,
  neg,
  U,
});
const M = (plus: string | null, com: string | null, mode: MeterMode, range: number): Component => ({
  kind: 'meter',
  id: 'M1',
  plus,
  com,
  mode,
  range,
});

const UNIT_FACTOR: Record<string, number> = {
  V: 1,
  mV: 1e-3,
  A: 1,
  mA: 1e-3,
  µA: 1e-6, // U+00B5
  μA: 1e-6, // U+03BC
  Ω: 1,
  kΩ: 1e3,
  MΩ: 1e6,
};
/** Anzahl Nachkommastellen der Anzeige */
const decimals = (d: string): number => (d.includes('.') ? (d.split('.')[1] as string).length : 0);
/** Anzeige → SI-Wert */
const displaySI = (r: MeterReading): number => Number.parseFloat(r.display) * (UNIT_FACTOR[r.unit] ?? NaN);
/** höchstens 3½ Stellen: ±1999 Digits */
function expectThreeAndHalfDigits(r: MeterReading): void {
  const digits = r.display.replace(/[-.]/g, '');
  expect(Number.parseInt(digits, 10)).toBeLessThanOrEqual(1999);
}

// Fritzing-Referenz: 9 V, 100/220/330/470 Ω in Reihe
const series = (...extra: Component[]): Circuit =>
  circuit(
    V('U1', 'n1', G, 9),
    R('R1', 'n1', 'n2', 100),
    R('R2', 'n2', 'n3', 220),
    R('R3', 'n3', 'n4', 330),
    R('R4', 'n4', G, 470),
    ...extra,
  );

// ---------------------------------------------------------------------------
describe('8a Voltmeter (V_DC, Ri = 10 MΩ)', () => {
  it('9 V am 20-V-Bereich → "9.00" V', () => {
    const r = readMeter(circuit(V('U1', 'n1', G, 9), R('R1', 'n1', G, 470), M('n1', G, 'V_DC', 20)), 'M1');
    expect(r.display).toBe('9.00');
    expect(r.unit).toBe('V');
    expectClose(r.value, 9);
    expect(r.overload).toBe(false);
  });

  it('vertauschte Messleitungen → "-9.00"', () => {
    const r = readMeter(circuit(V('U1', 'n1', G, 9), R('R1', 'n1', G, 470), M(G, 'n1', 'V_DC', 20)), 'M1');
    expect(r.display).toBe('-9.00');
    expectClose(r.value, -9);
  });

  it('U4 an 470 Ω in der Reihenschaltung, 20-V-Bereich → "3.78"', () => {
    // R4 ‖ 10 MΩ = 469,978 Ω ; U4 = 9 · 469,978/(650 + 469,978) = 3,776683 V (unbelastet 3,776786 V)
    const r = readMeter(series(M('n4', G, 'V_DC', 20)), 'M1');
    expectClose(r.value, 3.776682698521036);
    expect(r.display).toBe('3.78');
  });

  it('U1 = 0,8036 V im 2-V-Bereich → 3 Nachkommastellen (0.804)', () => {
    const r = readMeter(series(M('n1', 'n2', 'V_DC', 2)), 'M1');
    expectClose(r.value, 0.8035714285714285);
    expect(decimals(r.display)).toBe(3);
    expectClose(Number.parseFloat(r.display), 0.804, 1e-9);
    expect(r.unit).toBe('V');
  });

  it('0,1 V im 200-mV-Bereich → "100.0" mV', () => {
    // 9 V an 8,9 kΩ + 100 Ω: U = 9 · 100/9000 = 0,1 V (Belastung durch 10 MΩ vernachlässigbar: −1e-5)
    const r = readMeter(
      circuit(V('U1', 'n1', G, 9), R('Ra', 'n1', 'n2', 8900), R('Rb', 'n2', G, 100), M('n2', G, 'V_DC', 0.2)),
      'M1',
    );
    expectClose(r.value, 0.1);
    expect(r.unit).toBe('mV');
    expect(r.display).toBe('100.0');
  });

  it('9 V im 200-V-Bereich → "9.0"', () => {
    const r = readMeter(circuit(V('U1', 'n1', G, 9), R('R1', 'n1', G, 470), M('n1', G, 'V_DC', 200)), 'M1');
    expect(r.display).toBe('9.0');
  });

  it('230 V im 600-V-Bereich → "230" (Auflösung 1 V)', () => {
    const r = readMeter(
      circuit(V('U1', 'n1', G, 230), R('R1', 'n1', G, 52.9), M('n1', G, 'V_DC', 600)),
      'M1',
    );
    expect(r.display).toBe('230');
    expectClose(r.value, 230);
  });

  it('Bereichsüberschreitung: 9 V im 2-V-Bereich → OL, overload, meter-overload, value NaN', () => {
    const r = readMeter(circuit(V('U1', 'n1', G, 9), R('R1', 'n1', G, 470), M('n1', G, 'V_DC', 2)), 'M1');
    expect(r.display).toBe('OL');
    expect(r.overload).toBe(true);
    expect(Number.isNaN(r.value)).toBe(true);
    expect(r.events.some((e) => e.type === 'meter-overload' && e.meterId === 'M1')).toBe(true);
  });

  it('Bereichsüberschreitung: 230 V im 200-V-Bereich → OL', () => {
    const r = readMeter(
      circuit(V('U1', 'n1', G, 230), R('R1', 'n1', G, 52.9), M('n1', G, 'V_DC', 200)),
      'M1',
    );
    expect(r.display).toBe('OL');
    expect(r.overload).toBe(true);
  });

  it('Belastungsfehler am hochohmigen Teiler: 10 V, 2 × 1 MΩ → 4,7619 V statt 5 V', () => {
    // 1 MΩ ‖ 10 MΩ = 0,909091 MΩ ; U = 10 · 0,909091/(1 + 0,909091) = 4,761905 V
    // Messabweichung: (4,7619 − 5)/5 = −4,76 %
    const r = readMeter(
      circuit(V('U1', 'n1', G, 10), R('R1', 'n1', 'n2', 1e6), R('R2', 'n2', G, 1e6), M('n2', G, 'V_DC', 20)),
      'M1',
    );
    expectClose(r.value, 4.761904761904761);
    expect(Math.abs(r.value - 5)).toBeGreaterThan(0.2);
    expect(r.display).toBe('4.76');
  });

  it('solveDC mit Voltmeter: Strom im Messgerät = U/10 MΩ (plus → com)', () => {
    const s = solveDC(
      circuit(V('U1', 'n1', G, 10), R('R1', 'n1', 'n2', 1e6), R('R2', 'n2', G, 1e6), M('n2', G, 'V_DC', 20)),
    );
    expectClose(s.nodeVoltages.get('n2'), 4.761904761904761);
    expectClose(s.branchCurrents.get('M1'), 4.761904761904761 / 10e6);
  });

  it('nicht angeschlossene Leitung → "0.00"', () => {
    const r = readMeter(circuit(V('U1', 'n1', G, 9), R('R1', 'n1', G, 470), M('n1', null, 'V_DC', 20)), 'M1');
    expect(r.display).toBe('0.00');
  });

  it('Gerät aus → leere Anzeige, keine Einheit', () => {
    const r = readMeter(circuit(V('U1', 'n1', G, 9), R('R1', 'n1', G, 470), M('n1', G, 'off', 20)), 'M1');
    expect(r.display).toBe('');
    expect(r.unit).toBe('');
  });
});

// ---------------------------------------------------------------------------
describe('8b Amperemeter (A_DC_mA: Shunt je Bereich + 0,2 A ; A_DC_10A: 0,01 Ω + 10 A)', () => {
  // Vertrag (geändert): Shunt 200 µA → 1 kΩ, 2 mA → 100 Ω, 20 mA → 10 Ω, 200 mA → 1 Ω
  // Drahtbrücke W1 zwischen n2 und n2b gezogen, Amperemeter plus = n2, com = n2b
  const seriesWithAmmeter = (mode: MeterMode, range: number, swap = false): Circuit =>
    circuit(
      V('U1', 'n1', G, 9),
      R('R1', 'n1', 'n2', 100),
      { kind: 'wire', id: 'W1', a: 'n2', b: 'n2b', removed: true },
      swap ? M('n2b', 'n2', mode, range) : M('n2', 'n2b', mode, range),
      R('R2', 'n2b', 'n3', 220),
      R('R3', 'n3', 'n4', 330),
      R('R4', 'n4', G, 470),
    );

  it('in Reihe statt Drahtbrücke, 20-mA-Bereich (Shunt 10 Ω) → "7.96" mA', () => {
    // R_ges = 1120 Ω + 10 Ω Shunt = 1130 Ω ; I = 9/1130 = 7,964602 mA (ohne Messgerät 8,035714 mA, −0,88 %)
    const c = seriesWithAmmeter('A_DC_mA', 0.02);
    const r = readMeter(c, 'M1');
    expectClose(r.value, 9 / 1130);
    expect(r.unit).toBe('mA');
    expect(r.display).toBe('7.96');
    const s = solveDC(c);
    expectClose(s.branchCurrents.get('M1'), 9 / 1130); // plus → com positiv
    for (const id of ['R1', 'R2', 'R3', 'R4']) expectClose(s.branchCurrents.get(id), 9 / 1130);
    // Bürdenspannung am Messgerät: U = I · 10 Ω = 79,65 mV
    expectClose(
      (s.nodeVoltages.get('n2') as number) - (s.nodeVoltages.get('n2b') as number),
      (9 / 1130) * 10,
    );
  });

  it('200-mA-Bereich (Shunt 1 Ω): I = 9/1121 = 8,0285 mA → "8.0" mA', () => {
    const r = readMeter(seriesWithAmmeter('A_DC_mA', 0.2), 'M1');
    expectClose(r.value, 9 / 1121);
    expect(r.display).toBe('8.0');
    expect(r.unit).toBe('mA');
  });

  it('2-mA-Bereich → OL', () => {
    // auch mit 100-Ω-Shunt: I = 9/1220 = 7,377 mA > 1,999 mA
    const r = readMeter(seriesWithAmmeter('A_DC_mA', 0.002), 'M1');
    expect(r.display).toBe('OL');
    expect(r.overload).toBe(true);
    expect(r.events.some((e) => e.type === 'meter-overload')).toBe(true);
  });

  it('vertauschte Leitungen → "-7.96"', () => {
    const r = readMeter(seriesWithAmmeter('A_DC_mA', 0.02, true), 'M1');
    expect(r.display).toBe('-7.96');
    expectClose(r.value, -9 / 1130);
  });

  it('Anzeige höchstens 3½ Stellen und passend zum Wert', () => {
    const cases: [number, number][] = [
      [0.02, 9 / 1130],
      [0.2, 9 / 1121],
    ];
    for (const [range, I] of cases) {
      const r = readMeter(seriesWithAmmeter('A_DC_mA', range), 'M1');
      expectThreeAndHalfDigits(r);
      expect(Math.abs(displaySI(r) - I)).toBeLessThanOrEqual(range / 2000 / 2 + 1e-12);
    }
  });

  describe('Belastungsfehler des Shunts je Bereich: 1 V an 10 kΩ bzw. 1 kΩ', () => {
    const loop = (Rx: number, range: number): Circuit =>
      circuit(
        V('U1', 'n1', G, 1),
        { kind: 'wire', id: 'W1', a: 'n1', b: 'n2', removed: true },
        M('n1', 'n2', 'A_DC_mA', range),
        R('Rx', 'n2', G, Rx),
      );

    it('200 µA (1 kΩ): 1 V / 11 kΩ = 90,909 µA statt 100 µA → "90.9" µA', () => {
      const r = readMeter(loop(10e3, 0.0002), 'M1');
      expectClose(r.value, 1 / 11e3);
      expect(r.unit).toBe('\u00B5A');
      expect(r.display).toBe('90.9');
    });

    it('2 mA (100 Ω): 1 V / 1100 Ω = 0,90909 mA → "0.909" mA', () => {
      const r = readMeter(loop(1e3, 0.002), 'M1');
      expectClose(r.value, 1 / 1100);
      expect(r.unit).toBe('mA');
      expect(decimals(r.display)).toBe(3);
      expectClose(Number.parseFloat(r.display), 0.909, 1e-9);
    });

    it('20 mA (10 Ω): 1 V / 1010 Ω = 0,990099 mA → "0.99" mA', () => {
      const r = readMeter(loop(1e3, 0.02), 'M1');
      expectClose(r.value, 1 / 1010);
      expectClose(Number.parseFloat(r.display), 0.99, 1e-9);
      expect(decimals(r.display)).toBe(2);
    });

    it('200 mA (1 Ω): 1 V / 1001 Ω = 0,999001 mA → "1.0" mA', () => {
      const r = readMeter(loop(1e3, 0.2), 'M1');
      expectClose(r.value, 1 / 1001);
      expect(r.display).toBe('1.0');
    });

    it('Leistung im Messgerät = I²·R_Shunt ≥ 0, Σ P = 0', () => {
      // 2-mA-Bereich: P = (1/1100)² · 100 Ω = 82,645 µW
      const s = solveDC(loop(1e3, 0.002));
      expectClose(s.power.get('M1'), (1 / 1100) ** 2 * 100);
      const sum = [...s.power.values()].reduce((x, y) => x + y, 0);
      expect(Math.abs(sum) / (1 / 1100)).toBeLessThan(1e-9);
    });
  });

  it('10-A-Bereich: 230 V an 52,9 Ω → 230/52,91 = 4,347 A → "4.35" A', () => {
    const r = readMeter(
      circuit(
        V('U1', 'n1', G, 230),
        { kind: 'wire', id: 'W1', a: 'n1', b: 'n2', removed: true },
        M('n1', 'n2', 'A_DC_10A', 10),
        R('R1', 'n2', G, 52.9),
      ),
      'M1',
    );
    expectClose(r.value, 230 / 52.91);
    expect(r.unit).toBe('A');
    expect(r.display).toBe('4.35');
  });

  it('Amperemeter parallel zur Quelle → fuse-blown (M1:fuse) + ammeter-parallel, Anzeige 0', () => {
    // ohne Sicherung: I = 9 V / 1 Ω = 9 A > 0,2 A
    const c = circuit(V('U1', 'n1', G, 9), R('R1', 'n1', G, 470), M('n1', G, 'A_DC_mA', 0.2));
    const r = readMeter(c, 'M1');
    const fuse = r.events.find((e) => e.type === 'fuse-blown');
    expect(fuse).toBeDefined();
    if (fuse?.type === 'fuse-blown') expect(fuse.fuseId).toBe('M1:fuse');
    const par = r.events.find((e) => e.type === 'ammeter-parallel');
    expect(par).toBeDefined();
    if (par?.type === 'ammeter-parallel') {
      expect(par.meterId).toBe('M1');
      expectClose(par.current, 9);
    }
    expect(r.value).toBe(0);
    expect(Number.parseFloat(r.display)).toBe(0);
    expect(r.overload).toBe(false);
    // Restschaltung arbeitet weiter: Strom im Widerstand unverändert 9/470
    const s = solveDC(c);
    expectClose(s.branchCurrents.get('R1'), 9 / 470);
    expectClose(s.nodeVoltages.get('n1'), 9);
  });

  it('10-A-Buchse parallel zur Quelle: 9 V / 0,01 Ω = 900 A > 10 A → Sicherung brennt', () => {
    const r = readMeter(
      circuit(V('U1', 'n1', G, 9), R('R1', 'n1', G, 470), M('n1', G, 'A_DC_10A', 10)),
      'M1',
    );
    expect(r.events.some((e) => e.type === 'fuse-blown' && e.fuseId === 'M1:fuse')).toBe(true);
    expect(r.value).toBe(0);
  });

  it('mA-Buchse in Reihe bei 230 V / 52,9 Ω (≈ 4,27 A > 0,2 A) → Sicherung brennt, Strom 0', () => {
    const c = circuit(
      V('U1', 'n1', G, 230),
      { kind: 'wire', id: 'W1', a: 'n1', b: 'n2', removed: true },
      M('n1', 'n2', 'A_DC_mA', 0.2),
      R('R1', 'n2', G, 52.9),
    );
    const r = readMeter(c, 'M1');
    expect(r.events.some((e) => e.type === 'fuse-blown')).toBe(true);
    expect(r.value).toBe(0);
    expect(Math.abs(solveDC(c).branchCurrents.get('R1') as number)).toBeLessThan(1e-9);
  });

  it('nicht angeschlossenes Amperemeter → 0', () => {
    const r = readMeter(
      circuit(V('U1', 'n1', G, 9), R('R1', 'n1', G, 470), M(null, G, 'A_DC_mA', 0.2)),
      'M1',
    );
    expect(r.value === 0 || Number.parseFloat(r.display) === 0).toBe(true);
    expect(Number.parseFloat(r.display)).toBe(0);
  });
});

// ---------------------------------------------------------------------------
describe('8c Ohmmeter', () => {
  it('4,7 kΩ spannungsfrei im 20-kΩ-Bereich → "4.70" kΩ', () => {
    const r = readMeter(circuit(R('R1', 'n1', G, 4700), M('n1', G, 'OHM', 20e3)), 'M1');
    expectClose(r.value, 4700);
    expect(r.unit).toBe('kΩ');
    expect(r.display).toBe('4.70');
    expect(r.overload).toBe(false);
  });

  it('4,7 kΩ im 2-kΩ-Bereich → OL', () => {
    const r = readMeter(circuit(R('R1', 'n1', G, 4700), M('n1', G, 'OHM', 2000)), 'M1');
    expect(r.display).toBe('OL');
    expect(r.overload).toBe(true);
  });

  it('100 Ω im 200-Ω-Bereich → "100.0" Ω', () => {
    const r = readMeter(circuit(R('R1', 'n1', G, 100), M('n1', G, 'OHM', 200)), 'M1');
    expectClose(r.value, 100);
    expect(r.unit).toBe('Ω');
    expect(r.display).toBe('100.0');
  });

  it('1,5 kΩ im 2-kΩ-Bereich: Anzeige stimmt auf 1 Digit (1 Ω)', () => {
    const r = readMeter(circuit(R('R1', 'n1', G, 1500), M('n1', G, 'OHM', 2000)), 'M1');
    expectClose(r.value, 1500);
    expectThreeAndHalfDigits(r);
    expect(Math.abs(displaySI(r) - 1500)).toBeLessThanOrEqual(1);
  });

  it('1 MΩ im 2-MΩ-Bereich (Prüfstrom 1 µA)', () => {
    const r = readMeter(circuit(R('R1', 'n1', G, 1e6), M('n1', G, 'OHM', 2e6)), 'M1');
    expectClose(r.value, 1e6);
    expect(Math.abs(displaySI(r) - 1e6)).toBeLessThanOrEqual(1e3);
  });

  it('spannungsfreies Netz 100 ‖ 220 ‖ 330 Ω → 56,897 Ω → "56.9"', () => {
    const r = readMeter(
      circuit(R('R1', 'n1', G, 100), R('R2', 'n1', G, 220), R('R3', 'n1', G, 330), M('n1', G, 'OHM', 200)),
      'M1',
    );
    expectClose(r.value, 56.896551724137936);
    expect(r.display).toBe('56.9');
  });

  it('Reihenschaltung ohne Quelle: 1120 Ω im 2-kΩ-Bereich', () => {
    const r = readMeter(
      circuit(
        R('R1', 'n1', 'n2', 100),
        R('R2', 'n2', 'n3', 220),
        R('R3', 'n3', 'n4', 330),
        R('R4', 'n4', G, 470),
        M('n1', G, 'OHM', 2000),
      ),
      'M1',
    );
    expectClose(r.value, 1120);
  });

  it('Ohmmessung unter Spannung → ohm-under-voltage, "Err"', () => {
    // Spannung an R4 ohne Messgerät: 3,776786 V > 0,1 V
    const r = readMeter(series(M('n4', G, 'OHM', 2000)), 'M1');
    expect(r.display).toBe('Err');
    const ev = r.events.find((e) => e.type === 'ohm-under-voltage');
    expect(ev).toBeDefined();
    if (ev?.type === 'ohm-under-voltage') {
      expect(ev.meterId).toBe('M1');
      expectClose(Math.abs(ev.voltage), 3.776785714285714);
    }
  });

  describe('Prüfstrom je Bereich (Vertrag: 1 mA, 1 mA, 100 µA, 10 µA, 1 µA, 100 nA)', () => {
    // Messspannung an den Spitzen U = I_Prüf · Rx (Betrag, Polarität nicht festgelegt)
    const cases: [number, number, number][] = [
      // [Bereich, Rx, I_Prüf]
      [200, 100, 1e-3], // U = 0,1 V
      [2000, 1500, 1e-3], // U = 1,5 V
      [20e3, 4700, 100e-6], // U = 0,47 V
      [200e3, 100e3, 10e-6], // U = 1 V
      [2e6, 1e6, 1e-6], // U = 1 V
      [20e6, 10e6, 100e-9], // U = 1 V
    ];
    for (const [range, Rx, Ip] of cases) {
      it(`Bereich ${range} Ω, Rx = ${Rx} Ω → |U| = ${Ip * Rx} V, |I| = ${Ip} A, Anzeige = Rx`, () => {
        const c = circuit(R('Rx', 'n1', G, Rx), M('n1', G, 'OHM', range));
        const s = solveDC(c);
        expectClose(Math.abs(s.nodeVoltages.get('n1') as number), Ip * Rx);
        expectClose(Math.abs(s.branchCurrents.get('Rx') as number), Ip);
        const r = readMeter(c, 'M1');
        expectClose(r.value, Rx);
        expect(r.overload).toBe(false);
        expect(Math.abs(displaySI(r) - Rx)).toBeLessThanOrEqual(range / 2000 / 2 + 1e-9);
      });
    }

    it('10 MΩ im 20-MΩ-Bereich → "10.00" MΩ', () => {
      const r = readMeter(circuit(R('Rx', 'n1', G, 10e6), M('n1', G, 'OHM', 20e6)), 'M1');
      expect(r.unit).toBe('MΩ');
      expect(r.display).toBe('10.00');
    });

    it('Leerlaufbegrenzung max(3 V; 1,5·I·Bereich): 10 MΩ im 2-MΩ-Bereich bräuchte 10 V → OL', () => {
      const c = circuit(R('Rx', 'n1', G, 10e6), M('n1', G, 'OHM', 2e6));
      expect(readMeter(c, 'M1').display).toBe('OL');
      // Spannung an den Spitzen höchstens 3 V
      expect(Math.abs(solveDC(c).nodeVoltages.get('n1') as number)).toBeLessThanOrEqual(3 + 1e-9);
    });
  });

  it('nicht angeschlossenes Ohmmeter → OL', () => {
    const r = readMeter(circuit(R('R1', 'n1', G, 4700), M('n1', null, 'OHM', 20e3)), 'M1');
    expect(r.display).toBe('OL');
  });

  it('offene Messspitzen über gezogener Brücke → OL', () => {
    const r = readMeter(
      circuit(
        { kind: 'wire', id: 'W1', a: 'n1', b: 'n2', removed: true },
        R('R1', 'n2', G, 100),
        M('n1', 'n2', 'OHM', 200),
      ),
      'M1',
    );
    expect(r.display).toBe('OL');
  });
});
