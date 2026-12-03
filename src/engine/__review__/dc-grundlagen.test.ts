/**
 * Unabhängige Referenztests (physics-reviewer) für den DC-Löser.
 * Erwartete Werte sind von Hand hergeleitet (Rechenweg im Kommentar), nicht aus der Engine übernommen.
 * Vertrag: docs/engine-api.md, Typen: src/engine/model/types.ts.
 * Toleranz: relativer Fehler < 1e-3 (Definition of Done: < 0,1 %).
 */
import { describe, expect, it } from 'vitest';
import { solveDC, validateCircuit } from '../index';
import type { Circuit, Component, Solution } from '../index';

// Bezugsknoten (GROUND laut types.ts)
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

const circuit = (...components: Component[]): Circuit => ({ id: 'review', components });
const R = (id: string, a: string, b: string, value: number): Component => ({
  kind: 'resistor',
  id,
  a,
  b,
  R: value,
});
const V = (id: string, pos: string, neg: string, U: number, Ri?: number): Component =>
  Ri === undefined ? { kind: 'vsource', id, pos, neg, U } : { kind: 'vsource', id, pos, neg, U, Ri };
const I = (id: string, from: string, to: string, value: number): Component => ({
  kind: 'isource',
  id,
  from,
  to,
  I: value,
});

const u = (s: Solution, node: string): number | undefined => (node === G ? 0 : s.nodeVoltages.get(node));
const i = (s: Solution, id: string): number | undefined => s.branchCurrents.get(id);
const p = (s: Solution, id: string): number | undefined => s.power.get(id);
const sumPower = (s: Solution): number => [...s.power.values()].reduce((x, y) => x + y, 0);
const maxAbsPower = (s: Solution): number => Math.max(...[...s.power.values()].map(Math.abs));

/** Energieerhaltung: Σ P = 0, relativ zur größten Einzelleistung (Vertrag: 1e-9) */
function expectPowerBalance(s: Solution): void {
  expect(Math.abs(sumPower(s)) / maxAbsPower(s)).toBeLessThan(1e-9);
}

// ---------------------------------------------------------------------------
describe('1 Ohmsches Gesetz und Leistung', () => {
  it('9 V an 470 Ω: I = U/R = 19,1489 mA, P = U²/R = 172,34 mW', () => {
    // I = 9 V / 470 Ω = 0,019148936 A ; P = 81 V² / 470 Ω = 0,172340426 W
    const s = solveDC(circuit(V('U1', 'n1', G, 9), R('R1', 'n1', G, 470)));
    expect(s.ok).toBe(true);
    expectClose(u(s, 'n1'), 9, 1e-9);
    expectClose(i(s, 'R1'), 0.019148936170212766);
    expectClose(p(s, 'R1'), 0.1723404255319149);
    expectClose(i(s, 'U1'), 0.019148936170212766); // liefert → positiv
    expectClose(p(s, 'U1'), -0.1723404255319149); // Quelle gibt ab → negativ
  });

  it('230 V an 52,9 Ω: I = 4,3478 A, P = 1000 W (Wasserkocher)', () => {
    // I = 230 / 52,9 = 4,347826 A ; P = 230² / 52,9 = 52900 / 52,9 = 1000 W
    const s = solveDC(circuit(V('U1', 'n1', G, 230), R('R1', 'n1', G, 52.9)));
    expectClose(i(s, 'R1'), 4.3478260869565215);
    expectClose(p(s, 'R1'), 1000);
    expectClose(p(s, 'U1'), -1000);
  });

  it('12 V an 4,7 kΩ: I = 2,5532 mA, P = 30,64 mW', () => {
    // I = 12 / 4700 = 2,553191 mA ; P = 144 / 4700 = 0,0306383 W
    const s = solveDC(circuit(V('U1', 'n1', G, 12), R('R1', 'n1', G, 4700)));
    expectClose(i(s, 'R1'), 12 / 4700);
    expectClose(p(s, 'R1'), 144 / 4700);
  });

  it('Widerstandsstrom a→b positiv, b→a negativ', () => {
    // R1 mit a an Masse, b an +9 V: Strom fließt von b nach a → negativ
    const s = solveDC(circuit(V('U1', 'n1', G, 9), R('R1', G, 'n1', 470)));
    expectClose(i(s, 'R1'), -9 / 470);
    expectClose(p(s, 'R1'), 81 / 470); // Leistung am Widerstand bleibt ≥ 0
  });
});

// ---------------------------------------------------------------------------
describe('2 Reihenschaltung', () => {
  it('Fritzing-Referenz: 9 V, 100/220/330/470 Ω', () => {
    // R_ges = 100 + 220 + 330 + 470 = 1120 Ω
    // I = 9 V / 1120 Ω = 8,035714 mA (in allen Widerständen gleich)
    // U1 = 0,803571 V ; U2 = 1,767857 V ; U3 = 2,651786 V ; U4 = 3,776786 V ; Σ = 9 V
    // Potentiale: φ2 = 9 − 0,803571 = 8,196429 V ; φ3 = 6,428571 V ; φ4 = 3,776786 V
    const s = solveDC(
      circuit(
        V('U1', 'n1', G, 9),
        R('R1', 'n1', 'n2', 100),
        R('R2', 'n2', 'n3', 220),
        R('R3', 'n3', 'n4', 330),
        R('R4', 'n4', G, 470),
      ),
    );
    expect(s.ok).toBe(true);
    const Iref = 9 / 1120;
    for (const id of ['R1', 'R2', 'R3', 'R4', 'U1']) expectClose(i(s, id), Iref);
    // R_ges aus der Simulation
    expectClose(9 / (i(s, 'U1') as number), 1120);
    expectClose(u(s, 'n2'), 8.196428571428571);
    expectClose(u(s, 'n3'), 6.428571428571429);
    expectClose(u(s, 'n4'), 3.776785714285714);
    const U1 = (u(s, 'n1') as number) - (u(s, 'n2') as number);
    const U2 = (u(s, 'n2') as number) - (u(s, 'n3') as number);
    const U3 = (u(s, 'n3') as number) - (u(s, 'n4') as number);
    const U4 = u(s, 'n4') as number;
    expectClose(U1, 0.8035714285714285);
    expectClose(U2, 1.7678571428571428);
    expectClose(U3, 2.651785714285714);
    expectClose(U4, 3.776785714285714);
    // Maschenregel: U1 + U2 + U3 + U4 − U = 0
    expectClose(U1 + U2 + U3 + U4, 9, 1e-9);
    // Leistung: P_ges = U·I = 72,321 mW
    expectClose(p(s, 'U1'), -9 * Iref);
    expectPowerBalance(s);
  });

  it('2 Widerstände: 12 V, 1 kΩ + 2,2 kΩ → I = 3,75 mA, U1 = 3,75 V, U2 = 8,25 V', () => {
    // R_ges = 3200 Ω ; I = 12 / 3200 = 3,75 mA ; U1 = 1000·3,75 mA ; U2 = 2200·3,75 mA
    const s = solveDC(circuit(V('U1', 'a', G, 12), R('R1', 'a', 'b', 1000), R('R2', 'b', G, 2200)));
    expectClose(i(s, 'R1'), 0.00375);
    expectClose(i(s, 'R2'), 0.00375);
    expectClose(u(s, 'b'), 8.25);
  });

  it('6 Widerstände: 24 V, 100/220/330/470/680/1000 Ω → R_ges = 2800 Ω, I = 8,5714 mA', () => {
    // I = 24 / 2800 = 8,571429 mA
    // U_k = R_k · I: 0,857143 / 1,885714 / 2,828571 / 4,028571 / 5,828571 / 8,571429 V ; Σ = 24 V
    const values = [100, 220, 330, 470, 680, 1000];
    const expectedU = [0.857142857, 1.885714286, 2.828571429, 4.028571429, 5.828571429, 8.571428571];
    const nodes = ['n0', 'n1', 'n2', 'n3', 'n4', 'n5', G];
    const comps: Component[] = [V('U1', 'n0', G, 24)];
    values.forEach((r, k) => comps.push(R(`R${k + 1}`, nodes[k] as string, nodes[k + 1] as string, r)));
    const s = solveDC(circuit(...comps));
    let sumU = 0;
    values.forEach((_, k) => {
      expectClose(i(s, `R${k + 1}`), 24 / 2800);
      const Uk = (u(s, nodes[k] as string) as number) - (u(s, nodes[k + 1] as string) as number);
      expectClose(Uk, expectedU[k] as number);
      sumU += Uk;
    });
    expectClose(sumU, 24, 1e-9);
    expectPowerBalance(s);
  });
});

// ---------------------------------------------------------------------------
describe('3 Parallelschaltung', () => {
  it('12 V an 100 Ω ‖ 220 Ω ‖ 330 Ω', () => {
    // I1 = 12/100 = 120 mA ; I2 = 12/220 = 54,545 mA ; I3 = 12/330 = 36,364 mA
    // I_ges = 210,909 mA ; 1/R_ges = 1/100 + 1/220 + 1/330 → R_ges = 56,8966 Ω
    const s = solveDC(
      circuit(V('U1', 'n1', G, 12), R('R1', 'n1', G, 100), R('R2', 'n1', G, 220), R('R3', 'n1', G, 330)),
    );
    expectClose(i(s, 'R1'), 0.12);
    expectClose(i(s, 'R2'), 0.05454545454545454);
    expectClose(i(s, 'R3'), 0.03636363636363636);
    expectClose(i(s, 'U1'), 0.21090909090909088);
    // Knotenregel: Σ zufließend = Σ abfließend
    expectClose(
      (i(s, 'R1') as number) + (i(s, 'R2') as number) + (i(s, 'R3') as number),
      i(s, 'U1') as number,
      1e-9,
    );
    expectClose(12 / (i(s, 'U1') as number), 56.896551724137936);
    expectPowerBalance(s);
  });

  it('zwei gleiche Widerstände: 2 × 1 kΩ an 10 V → R_ges = 500 Ω, I = 20 mA', () => {
    const s = solveDC(circuit(V('U1', 'n1', G, 10), R('R1', 'n1', G, 1000), R('R2', 'n1', G, 1000)));
    expectClose(i(s, 'U1'), 0.02);
  });
});

// ---------------------------------------------------------------------------
describe('4 Gemischte Schaltungen', () => {
  it('24 V, R1 = 100 Ω in Reihe zu (R2 = 220 Ω ‖ R3 = 330 Ω)', () => {
    // R23 = 220·330 / 550 = 132 Ω ; R_ges = 232 Ω ; I = 24/232 = 103,448 mA
    // U1 = 10,3448 V ; U23 = 13,6552 V ; I2 = 62,069 mA ; I3 = 41,379 mA
    const s = solveDC(
      circuit(V('U1', 'n1', G, 24), R('R1', 'n1', 'n2', 100), R('R2', 'n2', G, 220), R('R3', 'n2', G, 330)),
    );
    expectClose(i(s, 'R1'), 0.10344827586206896);
    expectClose(u(s, 'n2'), 13.655172413793103);
    expectClose(i(s, 'R2'), 0.06206896551724138);
    expectClose(i(s, 'R3'), 0.041379310344827586);
    expectClose(24 / (i(s, 'U1') as number), 232);
    expectPowerBalance(s);
  });

  it('unabgeglichene Brücke (Wheatstone) mit Brückenwiderstand', () => {
    // 10 V an A. R1 A–C 100 Ω, R2 C–0 200 Ω, R3 A–D 300 Ω, R4 D–0 400 Ω, R5 C–D 500 Ω.
    // Knoten C: (φC−10)/100 + φC/200 + (φC−φD)/500 = 0  → 17 φC − 2 φD = 100
    // Knoten D: (φD−10)/300 + φD/400 + (φD−φC)/500 = 0  → −12 φC + 47 φD = 200
    // → φD = 4600/775 = 184/31 = 5,935484 V ; φC = 204/31 = 6,580645 V
    // I5 (C→D) = (20/31)/500 = 1,290323 mA ; I1 = (106/31)/100 = 34,1935 mA ; I3 = (126/31)/300 = 13,5484 mA
    // I_ges = 1,48/31 = 47,7419 mA ; R_ges = 310/1,48 = 209,4595 Ω
    const s = solveDC(
      circuit(
        V('U1', 'A', G, 10),
        R('R1', 'A', 'C', 100),
        R('R2', 'C', G, 200),
        R('R3', 'A', 'D', 300),
        R('R4', 'D', G, 400),
        R('R5', 'C', 'D', 500),
      ),
    );
    expectClose(u(s, 'C'), 204 / 31);
    expectClose(u(s, 'D'), 184 / 31);
    expectClose(i(s, 'R5'), 20 / 31 / 500);
    expectClose(i(s, 'R1'), 1.06 / 31);
    expectClose(i(s, 'R3'), 0.42 / 31);
    expectClose(i(s, 'U1'), 1.48 / 31);
    expectClose(10 / (i(s, 'U1') as number), 209.45945945945945);
    // Knotenregel in C: I1 = I2 + I5
    expectClose(i(s, 'R1') as number, (i(s, 'R2') as number) + (i(s, 'R5') as number), 1e-9);
    expectPowerBalance(s);
  });

  it('abgeglichene Brücke: R1/R2 = R3/R4 → Brückenstrom 0', () => {
    // 100/200 = 150/300 → φC = φD = 10·200/300 = 6,6667 V ; I5 = 0
    const s = solveDC(
      circuit(
        V('U1', 'A', G, 10),
        R('R1', 'A', 'C', 100),
        R('R2', 'C', G, 200),
        R('R3', 'A', 'D', 150),
        R('R4', 'D', G, 300),
        R('R5', 'C', 'D', 470),
      ),
    );
    expectClose(u(s, 'C'), 20 / 3);
    expectClose(u(s, 'D'), 20 / 3);
    expect(Math.abs(i(s, 'R5') as number)).toBeLessThan(1e-9);
  });

  it('R-2R-Leiternetz: 8 V → 4 V → 2 V', () => {
    // Von N3 aus: 2 kΩ ‖ 2 kΩ = 1 kΩ ; + 1 kΩ = 2 kΩ ; ‖ 2 kΩ an N2 = 1 kΩ ; + 1 kΩ = 2 kΩ
    // I = 8 V / 2 kΩ = 4 mA ; φ2 = 8 − 4 = 4 V ; φ3 = 4·1k/2k = 2 V
    const s = solveDC(
      circuit(
        V('U1', 'N1', G, 8),
        R('Ra', 'N1', 'N2', 1000),
        R('Rb', 'N2', G, 2000),
        R('Rc', 'N2', 'N3', 1000),
        R('Rd', 'N3', G, 2000),
        R('Re', 'N3', G, 2000),
      ),
    );
    expectClose(i(s, 'U1'), 0.004);
    expectClose(u(s, 'N2'), 4);
    expectClose(u(s, 'N3'), 2);
    expectClose(i(s, 'Rb'), 0.002);
    expectClose(i(s, 'Re'), 0.001);
  });
});

// ---------------------------------------------------------------------------
describe('5 Spannungsteiler und Innenwiderstand', () => {
  it('unbelasteter Teiler: 12 V, R1 = 10 kΩ, R2 = 4,7 kΩ → U2 = 3,8367 V', () => {
    // U2 = U · R2/(R1+R2) = 12 · 4,7/14,7 = 3,836735 V
    const s = solveDC(circuit(V('U1', 'n1', G, 12), R('R1', 'n1', 'n2', 10e3), R('R2', 'n2', G, 4.7e3)));
    expectClose(u(s, 'n2'), 3.8367346938775517);
  });

  it('belasteter Teiler: zusätzlich RL = 4,7 kΩ → U2 = 2,2834 V', () => {
    // R2 ‖ RL = 2,35 kΩ ; U2 = 12 · 2,35/12,35 = 2,283401 V ; I_L = 0,48583 mA
    const s = solveDC(
      circuit(
        V('U1', 'n1', G, 12),
        R('R1', 'n1', 'n2', 10e3),
        R('R2', 'n2', G, 4.7e3),
        R('RL', 'n2', G, 4.7e3),
      ),
    );
    expectClose(u(s, 'n2'), 2.2834008097165994);
    expectClose(i(s, 'RL'), 0.00048582995951417006);
  });

  it('Innenwiderstand: U₀ = 9 V, Ri = 2 Ω, RL = 16 Ω → I = 0,5 A, U_K = U₀ − I·Ri = 8 V', () => {
    const s = solveDC(circuit(V('U1', 'n1', G, 9, 2), R('RL', 'n1', G, 16)));
    expectClose(i(s, 'U1'), 0.5);
    expectClose(i(s, 'RL'), 0.5);
    expectClose(u(s, 'n1'), 8); // Klemmenspannung
    expectClose(p(s, 'RL'), 4);
    // Vertrag: Klemmenleistung −U_K·I = −(U₀·I − I²·Ri) = −(4,5 − 0,5) = −4 W
    expectClose(p(s, 'U1'), -4);
    expectPowerBalance(s); // Verlust in Ri steckt in der Quellenleistung
  });

  it('Leistungsanpassung: RL = Ri = 2 Ω → U_K = U₀/2 = 4,5 V, P_L = U₀²/(4Ri) = 10,125 W', () => {
    const s = solveDC(circuit(V('U1', 'n1', G, 9, 2), R('RL', 'n1', G, 2)));
    expectClose(u(s, 'n1'), 4.5);
    expectClose(p(s, 'RL'), 10.125);
  });

  it('Leerlauf mit Ri: U_K = U₀ (kein Strom)', () => {
    // Nur Voltmeter-ähnliche Last 10 MΩ: I = 9/(10 MΩ + 2 Ω) ≈ 0,9 µA → U_K = 9 V − 1,8 µV
    const s = solveDC(circuit(V('U1', 'n1', G, 9, 2), R('RL', 'n1', G, 10e6)));
    expectClose(u(s, 'n1'), 9, 1e-6);
  });

  it('Kurzschlussstrom mit Ri: I_K = U₀/Ri = 4,5 A (Drahtbrücke)', () => {
    const s = solveDC(circuit(V('U1', 'n1', G, 9, 2), { kind: 'wire', id: 'W1', a: 'n1', b: G }));
    expect(s.ok).toBe(true);
    expectClose(i(s, 'U1'), 4.5);
    expectClose(i(s, 'W1'), 4.5);
  });
});

// ---------------------------------------------------------------------------
describe('6 Stromquelle', () => {
  it('10 mA in 1 kΩ: U = 10 V, P_R = 0,1 W, P_Quelle = −0,1 W', () => {
    // Quelle: innen von 0 nach n1 → außen aus n1 heraus ; U = I·R = 10 V
    const s = solveDC(circuit(I('I1', G, 'n1', 0.01), R('R1', 'n1', G, 1000)));
    expectClose(u(s, 'n1'), 10);
    expectClose(i(s, 'R1'), 0.01);
    expectClose(i(s, 'I1'), 0.01);
    expectClose(p(s, 'R1'), 0.1);
    expectClose(p(s, 'I1'), -0.1);
    expectPowerBalance(s);
  });

  it('10 mA in 1 kΩ ‖ 4 kΩ: R_ges = 800 Ω, U = 8 V, I1 = 8 mA, I2 = 2 mA (Stromteiler)', () => {
    const s = solveDC(circuit(I('I1', G, 'n1', 0.01), R('R1', 'n1', G, 1000), R('R2', 'n1', G, 4000)));
    expectClose(u(s, 'n1'), 8);
    expectClose(i(s, 'R1'), 0.008);
    expectClose(i(s, 'R2'), 0.002);
  });

  it('10 mA durch 470 Ω + 330 Ω in Reihe: U = 8 V, Teilspannung 3,3 V', () => {
    const s = solveDC(circuit(I('I1', G, 'n1', 0.01), R('R1', 'n1', 'n2', 470), R('R2', 'n2', G, 330)));
    expectClose(u(s, 'n1'), 8);
    expectClose(u(s, 'n2'), 3.3);
  });

  it('Stromquelle nimmt Leistung auf: P = (φ(from) − φ(to))·I = +0,11 W', () => {
    // 12 V über 100 Ω an n2 ; Stromquelle innen von n2 nach 0 mit 10 mA
    // φ(n2) = 12 − 0,01·100 = 11 V ; P_I = 11 V · 0,01 A = 0,11 W ; P_R = 0,01 W ; P_U = −0,12 W
    const s = solveDC(circuit(V('U1', 'n1', G, 12), R('R1', 'n1', 'n2', 100), I('I1', 'n2', G, 0.01)));
    expectClose(u(s, 'n2'), 11);
    expectClose(i(s, 'I1'), 0.01);
    expectClose(p(s, 'I1'), 0.11);
    expectClose(p(s, 'R1'), 0.01);
    expectClose(p(s, 'U1'), -0.12);
    expectPowerBalance(s);
  });

  it('umgekehrte Richtung: innen von n1 nach 0 → φ(n1) = −10 V', () => {
    const s = solveDC(circuit(I('I1', 'n1', G, 0.01), R('R1', 'n1', G, 1000)));
    expectClose(u(s, 'n1'), -10);
    expectClose(p(s, 'I1'), -0.1);
  });
});

// ---------------------------------------------------------------------------
describe('7 Vorzeichen und Energieerhaltung', () => {
  it('umgepolte Quelle: φ(n1) = −9 V, Quellenstrom trotzdem +U/R', () => {
    const s = solveDC(circuit(V('U1', G, 'n1', 9), R('R1', 'n1', G, 470)));
    expectClose(u(s, 'n1'), -9);
    expectClose(i(s, 'U1'), 9 / 470);
    expectClose(i(s, 'R1'), -9 / 470);
    expectClose(p(s, 'U1'), -81 / 470);
  });

  it('zwei Quellen gegeneinander (Laden): 12 V und 9 V über 10 Ω', () => {
    // I = (12 − 9)/10 = 0,3 A ; 12-V-Quelle liefert: I = +0,3 A, P = −3,6 W
    // 9-V-Quelle nimmt auf: I = −0,3 A, P = +2,7 W ; R: P = 0,3²·10 = 0,9 W ; Σ = 0
    const s = solveDC(circuit(V('UA', 'n1', G, 12), R('R1', 'n1', 'n2', 10), V('UB', 'n2', G, 9)));
    expectClose(i(s, 'UA'), 0.3);
    expectClose(i(s, 'UB'), -0.3);
    expectClose(p(s, 'UA'), -3.6);
    expectClose(p(s, 'UB'), 2.7);
    expectClose(p(s, 'R1'), 0.9);
    expectPowerBalance(s);
  });

  it('Σ P = 0 in Brücke mit Strom- und Spannungsquelle', () => {
    const s = solveDC(
      circuit(
        V('U1', 'A', G, 10, 1),
        I('I1', G, 'C', 0.005),
        R('R1', 'A', 'C', 100),
        R('R2', 'C', G, 200),
        R('R3', 'A', 'D', 300),
        R('R4', 'D', G, 400),
        R('R5', 'C', 'D', 500),
      ),
    );
    expectPowerBalance(s);
    for (const id of ['R1', 'R2', 'R3', 'R4', 'R5']) expect(p(s, id) as number).toBeGreaterThanOrEqual(0);
  });
});

// ---------------------------------------------------------------------------
describe('9 Sicherung', () => {
  it('Überstrom: 12 V, 6 Ω, Sicherung 1 A → I wäre 2 A → fuse-blown, danach I = 0', () => {
    const c = circuit(
      V('U1', 'n1', G, 12),
      { kind: 'fuse', id: 'F1', a: 'n1', b: 'n2', Irated: 1 },
      R('R1', 'n2', G, 6),
    );
    const before = JSON.stringify(c);
    const s = solveDC(c);
    const ev = s.events.find((e) => e.type === 'fuse-blown');
    expect(ev).toBeDefined();
    if (ev?.type === 'fuse-blown') {
      expect(ev.fuseId).toBe('F1');
      expectClose(ev.current, 2); // Strom vor dem Auslösen: 12 V / 6 Ω
    }
    expect(Math.abs(i(s, 'R1') as number)).toBeLessThan(1e-9);
    expect(Math.abs(i(s, 'F1') ?? 0)).toBeLessThan(1e-9);
    expect(Math.abs(u(s, 'n2') as number)).toBeLessThan(1e-6);
    expect(JSON.stringify(c)).toBe(before); // Eingabe nicht mutiert
  });

  it('Nennbetrieb: 12 V, 24 Ω, Sicherung 1 A → I = 0,5 A, kein Auslösen', () => {
    const s = solveDC(
      circuit(
        V('U1', 'n1', G, 12),
        { kind: 'fuse', id: 'F1', a: 'n1', b: 'n2', Irated: 1 },
        R('R1', 'n2', G, 24),
      ),
    );
    expect(s.events.some((e) => e.type === 'fuse-blown')).toBe(false);
    expectClose(i(s, 'F1'), 0.5);
    expectClose(u(s, 'n2'), 12, 1e-5);
  });

  it('bereits durchgebrannte Sicherung (blown: true) ist offen', () => {
    const s = solveDC(
      circuit(
        V('U1', 'n1', G, 12),
        { kind: 'fuse', id: 'F1', a: 'n1', b: 'n2', Irated: 1, blown: true },
        R('R1', 'n2', G, 24),
        R('R2', 'n1', G, 120),
      ),
    );
    expect(Math.abs(i(s, 'R1') as number)).toBeLessThan(1e-9);
    expectClose(i(s, 'R2'), 0.1);
  });
});

// ---------------------------------------------------------------------------
describe('Schalter und Drahtbrücke', () => {
  it('offener Schalter: I = 0 ; geschlossener Schalter: I = U/R', () => {
    const mk = (closed: boolean) =>
      circuit(
        V('U1', 'n1', G, 9),
        { kind: 'switch', id: 'S1', a: 'n1', b: 'n2', closed },
        R('R1', 'n2', G, 470),
      );
    expect(Math.abs(i(solveDC(mk(false)), 'R1') as number)).toBeLessThan(1e-9);
    expectClose(i(solveDC(mk(true)), 'R1'), 9 / 470);
  });

  it('gezogene Drahtbrücke (removed) unterbricht den Stromkreis', () => {
    const s = solveDC(
      circuit(
        V('U1', 'n1', G, 9),
        { kind: 'wire', id: 'W1', a: 'n1', b: 'n2', removed: true },
        R('R1', 'n2', G, 470),
      ),
    );
    expect(Math.abs(i(s, 'R1') as number)).toBeLessThan(1e-9);
  });
});

// ---------------------------------------------------------------------------
describe('11 Robustheit und Validierung', () => {
  it('Kurzschluss einer idealen Quelle stürzt nicht ab', () => {
    const c = circuit(V('U1', 'n1', G, 9), { kind: 'wire', id: 'W1', a: 'n1', b: G });
    let s: Solution | undefined;
    expect(() => {
      s = solveDC(c);
    }).not.toThrow();
    const sol = s as Solution;
    expect(sol.ok === false || sol.events.some((e) => e.type === 'short-circuit')).toBe(true);
    const sc = sol.events.find((e) => e.type === 'short-circuit');
    if (sc?.type === 'short-circuit') {
      expect(sc.sourceId).toBe('U1');
      expect(Math.abs(sc.current)).toBeGreaterThan(1e3); // „sehr großer Strom“
    }
  });

  it('offener Knoten → floating-node, Potential NaN, Rest wird gelöst', () => {
    const s = solveDC(circuit(V('U1', 'n1', G, 9), R('R1', 'n1', G, 470), R('Rx', 'n5', 'n6', 1000)));
    const floating = s.events
      .filter((e) => e.type === 'floating-node')
      .map((e) => (e.type === 'floating-node' ? e.node : ''));
    expect(floating.some((n) => n === 'n5' || n === 'n6')).toBe(true);
    expect(Number.isNaN(s.nodeVoltages.get('n5'))).toBe(true);
    expect(Number.isNaN(s.nodeVoltages.get('n6'))).toBe(true);
    expectClose(i(s, 'R1'), 9 / 470);
  });

  it('offenes Bauteilende ist kein floating-node: Knoten nimmt Potential an, I = 0', () => {
    // Vertrag: n9 hat über R2 einen Pfad zur Masse → φ(n9) = φ(n1) = 9 V, Strom in R2 = 0
    const s = solveDC(circuit(V('U1', 'n1', G, 9), R('R1', 'n1', G, 470), R('R2', 'n1', 'n9', 1000)));
    expect(s.events.some((e) => e.type === 'floating-node')).toBe(false);
    expectClose(u(s, 'n9'), 9, 1e-9);
    expect(Math.abs(i(s, 'R2') as number)).toBeLessThan(1e-12);
    expectClose(i(s, 'R1'), 9 / 470);
  });

  it('leere Schaltung: ok, keine Potentiale ungleich 0', () => {
    const s = solveDC(circuit());
    expect(s.ok).toBe(true);
    for (const v of s.nodeVoltages.values()) expect(v).toBe(0);
  });

  it('solveDC mutiert die Eingabe nicht', () => {
    const c = circuit(V('U1', 'n1', G, 9), R('R1', 'n1', 'n2', 100), R('R2', 'n2', G, 220));
    const before = JSON.stringify(c);
    solveDC(c);
    expect(JSON.stringify(c)).toBe(before);
  });

  it('validateCircuit: gültige Schaltung ok', () => {
    expect(validateCircuit(circuit(V('U1', 'n1', G, 9), R('R1', 'n1', G, 470))).ok).toBe(true);
  });

  it('validateCircuit: no-ground, duplicate-id, invalid-value, self-loop', () => {
    const codes = (c: Circuit) => validateCircuit(c).errors.map((e) => e.code);
    expect(codes(circuit(V('U1', 'a', 'b', 9), R('R1', 'a', 'b', 470)))).toContain('no-ground');
    expect(codes(circuit(V('X', 'n1', G, 9), R('X', 'n1', G, 470)))).toContain('duplicate-id');
    expect(codes(circuit(V('U1', 'n1', G, 9), R('R1', 'n1', G, 0)))).toContain('invalid-value');
    expect(codes(circuit(V('U1', 'n1', G, 9), R('R1', 'n1', G, -100)))).toContain('invalid-value');
    expect(codes(circuit(V('U1', 'n1', G, 9), R('R1', 'n1', G, 470), R('R2', 'n1', 'n1', 100)))).toContain(
      'self-loop',
    );
    const bad = validateCircuit(circuit(V('U1', 'n1', G, 9), R('R1', 'n1', G, 0)));
    expect(bad.ok).toBe(false);
    expect(bad.errors.find((e) => e.code === 'invalid-value')?.componentId).toBe('R1');
  });
});
