import { describe, expect, it } from 'vitest';
import { solveCore, solveDC, R_ON } from './solve';
import type { Circuit, Solution } from '../model/types';
import { voltageDivider, parallelResistance, currentDivider, seriesResistance } from '../analytic/dc';
import { F, G, I, M, R, S, V, W, circuit, expectClose } from '../test-utils/builders';

const powerSum = (s: Solution): { sum: number; scale: number } => {
  let sum = 0;
  let scale = 0;
  for (const p of s.power.values()) {
    sum += p;
    scale += Math.abs(p);
  }
  return { sum, scale };
};
const expectEnergyBalance = (s: Solution): void => {
  const { sum, scale } = powerSum(s);
  expect(Math.abs(sum)).toBeLessThanOrEqual(1e-9 * Math.max(scale, 1e-300));
};

describe('solveDC – Grundschaltungen', () => {
  it('Spannungsteiler gegen analytische Lösung', () => {
    const s = solveDC(circuit(V('U1', 'n1', G, 12), R('R1', 'n1', 'n2', 1000), R('R2', 'n2', G, 2000)));
    expect(s.ok).toBe(true);
    expect(s.events).toEqual([]);
    expect(s.nodeVoltages.get(G)).toBe(0);
    expectClose(s.nodeVoltages.get('n1'), 12);
    expectClose(s.nodeVoltages.get('n2'), voltageDivider(12, 1000, 2000));
    expectClose(s.branchCurrents.get('R1'), 0.004);
    expectClose(s.branchCurrents.get('R2'), 0.004);
    // Quelle liefert: positiver Strom, negative Leistung
    expectClose(s.branchCurrents.get('U1'), 0.004);
    expectClose(s.power.get('U1'), -0.048);
    expectClose(s.power.get('R1'), 0.016);
    expectClose(s.power.get('R2'), 0.032);
    expectEnergyBalance(s);
  });

  it('Quelle verkehrt herum: negative Potentiale, Strom bleibt positiv (Quelle liefert)', () => {
    const s = solveDC(circuit(V('U1', G, 'n1', 5), R('R1', 'n1', G, 100)));
    expectClose(s.nodeVoltages.get('n1'), -5);
    expectClose(s.branchCurrents.get('U1'), 0.05);
    expectClose(s.branchCurrents.get('R1'), -0.05);
    expectClose(s.power.get('U1'), -0.25);
  });

  it('Spannungsquelle mit Innenwiderstand: Klemmenspannung und Klemmenleistung', () => {
    const s = solveDC(circuit(V('U1', 'n1', G, 9, 1), R('RL', 'n1', G, 8)));
    expectClose(s.branchCurrents.get('U1'), 1);
    expectClose(s.nodeVoltages.get('n1'), 8);
    // −U_K·I = −(U₀·I − I²·Ri)
    expectClose(s.power.get('U1'), -(9 * 1 - 1 * 1));
    expectClose(s.power.get('RL'), 8);
    expectEnergyBalance(s);
  });

  it('Stromquelle: Richtung from → to, Leistung (φfrom − φto)·I', () => {
    const s = solveDC(circuit(I('I1', G, 'n1', 0.001), R('R1', 'n1', G, 1000)));
    expectClose(s.nodeVoltages.get('n1'), 1);
    expectClose(s.branchCurrents.get('I1'), 0.001);
    expectClose(s.power.get('I1'), -0.001);
    expectEnergyBalance(s);
    const r = solveDC(circuit(I('I1', 'n1', G, 0.001), R('R1', 'n1', G, 1000)));
    expectClose(r.nodeVoltages.get('n1'), -1);
    expectClose(r.power.get('I1'), -0.001);
  });

  it('Stromteiler mit drei parallelen Widerständen', () => {
    const s = solveDC(
      circuit(I('I1', G, 'n1', 0.06), R('R1', 'n1', G, 100), R('R2', 'n1', G, 200), R('R3', 'n1', G, 300)),
    );
    const Rp = parallelResistance([100, 200, 300]);
    expectClose(s.nodeVoltages.get('n1'), 0.06 * Rp);
    expectClose(s.branchCurrents.get('R1'), (0.06 * Rp) / 100);
    const s2 = solveDC(circuit(I('I1', G, 'n1', 0.03), R('R1', 'n1', G, 470), R('R2', 'n1', G, 1000)));
    expectClose(s2.branchCurrents.get('R1'), currentDivider(0.03, 470, 1000));
  });

  it('Wheatstone-Brücke gegen Ersatzspannungsquelle', () => {
    const U = 10;
    const [R1, R2, R3, R4, R5] = [100, 220, 330, 470, 1000];
    const s = solveDC(
      circuit(
        V('U', 'top', G, U),
        R('R1', 'top', 'a', R1),
        R('R2', 'a', G, R2),
        R('R3', 'top', 'b', R3),
        R('R4', 'b', G, R4),
        R('R5', 'a', 'b', R5),
      ),
    );
    // Ersatzspannungsquelle zwischen a und b
    const Uth = voltageDivider(U, R1, R2) - voltageDivider(U, R3, R4);
    const Rth = parallelResistance([R1, R2]) + parallelResistance([R3, R4]);
    expectClose(s.branchCurrents.get('R5'), Uth / (Rth + R5));
    expectEnergyBalance(s);
  });

  it('Mehrere Quellen: Überlagerung', () => {
    // U1 — R1 — n — R2 — U2, R3 von n nach Masse
    const s = solveDC(
      circuit(
        V('U1', 'p', G, 10),
        V('U2', 'q', G, 5),
        R('R1', 'p', 'n', 100),
        R('R2', 'q', 'n', 200),
        R('R3', 'n', G, 300),
      ),
    );
    const un = (10 / 100 + 5 / 200) / (1 / 100 + 1 / 200 + 1 / 300);
    expectClose(s.nodeVoltages.get('n'), un);
    expectEnergyBalance(s);
  });

  it('Reihenschaltung mit Draht, geschlossenem Schalter und Sicherung (je 1 µΩ)', () => {
    const s = solveDC(
      circuit(
        V('U1', 'n1', G, 10),
        W('W1', 'n1', 'n2'),
        S('S1', 'n2', 'n3', true),
        F('F1', 'n3', 'n4', 1),
        R('R1', 'n4', G, 100),
      ),
    );
    expectClose(s.branchCurrents.get('R1'), 10 / (100 + 3 * R_ON), 1e-12);
    expectClose(s.branchCurrents.get('W1'), 0.1, 1e-6);
    expectClose(s.branchCurrents.get('S1'), 0.1, 1e-6);
    expectClose(s.branchCurrents.get('F1'), 0.1, 1e-6);
    expectEnergyBalance(s);
  });

  it('offener Schalter und gezogener Draht unterbrechen', () => {
    for (const open of [S('X', 'n1', 'n2', false), W('X', 'n1', 'n2', true)]) {
      const s = solveDC(circuit(V('U1', 'n1', G, 10), open, R('R1', 'n2', G, 100), R('R2', 'n1', G, 50)));
      expect(s.branchCurrents.get('X')).toBe(0);
      expect(s.power.get('X')).toBe(0);
      expect(s.branchCurrents.get('R1')).toBe(0);
      expectClose(s.nodeVoltages.get('n2'), 0);
      expectClose(s.branchCurrents.get('U1'), 0.2);
    }
  });

  it('20-stufige Leiter gegen rekursive Lösung', () => {
    const comps = [V('U', 'n0', G, 12)];
    const N = 20;
    for (let k = 0; k < N; k++) {
      comps.push(R(`Rs${k}`, `n${k}`, `n${k + 1}`, 100));
      comps.push(R(`Rp${k}`, `n${k + 1}`, G, 200));
    }
    const s = solveDC(circuit(...comps));
    // Eingangswiderstand von hinten nach vorn
    let Rin = 200;
    const Rins: number[] = [];
    for (let k = N - 1; k >= 0; k--) {
      const total = seriesResistance([100, Rin]);
      Rins.unshift(total);
      if (k > 0) Rin = parallelResistance([200, total]);
    }
    expectClose(s.branchCurrents.get('U'), 12 / Rins[0]!);
    expectEnergyBalance(s);
  });
});

describe('solveDC – Sonderfälle', () => {
  it('leere Schaltung: ok, nur Masse mit 0 V', () => {
    const s = solveDC(circuit());
    expect(s.ok).toBe(true);
    expect(s.events).toEqual([]);
    expect([...s.nodeVoltages]).toEqual([[G, 0]]);
    expect(s.branchCurrents.size).toBe(0);
  });

  it('ohne Quelle: alle Potentiale 0', () => {
    const s = solveDC(circuit(R('R1', 'n1', G, 10), R('R2', 'n1', 'n2', 10)));
    expect(s.ok).toBe(true);
    for (const v of s.nodeVoltages.values()) expect(v).toBe(0);
  });

  it('ideale Quelle kurzgeschlossen: Event short-circuit mit sehr großem Strom, kein Absturz', () => {
    const s = solveDC(circuit(V('U1', 'n1', G, 9), W('W1', 'n1', G), R('R1', 'n1', G, 10)));
    const e = s.events.find((x) => x.type === 'short-circuit');
    expect(e).toEqual({ type: 'short-circuit', sourceId: 'U1', current: s.branchCurrents.get('U1') });
    expectClose(s.branchCurrents.get('U1'), 9 / R_ON + 0.9, 1e-6);
    expectEnergyBalance(s);
  });

  it('Kurzschluss über Schalter und Quelle mit Innenwiderstand', () => {
    const s = solveDC(circuit(V('U1', 'n1', G, 9, 0.5), S('S1', 'n1', G, true)));
    expect(s.events.some((e) => e.type === 'short-circuit')).toBe(true);
    expectClose(s.branchCurrents.get('U1'), 9 / (0.5 + R_ON));
  });

  it('Quelle mit 0 V kurzgeschlossen: kein Kurzschluss-Event', () => {
    const s = solveDC(circuit(V('U1', 'n1', G, 0), W('W1', 'n1', G)));
    expect(s.events).toEqual([]);
  });

  it('Quelle mit sich selbst verbunden (pos = neg)', () => {
    const s = solveDC(circuit(V('U1', 'n1', 'n1', 5), R('R1', 'n1', G, 10)));
    expect(s.events.some((e) => e.type === 'short-circuit' && e.sourceId === 'U1')).toBe(true);
    expectClose(s.branchCurrents.get('U1'), 5 / R_ON);
    expect(s.power.get('U1')).toBe(0);
    expectEnergyBalance(s);
  });

  it('parallele ideale Quellen: singular, ok false, trotzdem Zahlen', () => {
    const s = solveDC(circuit(V('U1', 'n1', G, 9), V('U2', 'n1', G, 5), R('R1', 'n1', G, 10)));
    expect(s.ok).toBe(false);
    expect(s.events.some((e) => e.type === 'singular')).toBe(true);
    expect(Number.isFinite(s.nodeVoltages.get('n1'))).toBe(true);
  });

  it('numerisch unlösbar (unendlicher Leitwert): singular, alles NaN', () => {
    const s = solveDC(circuit(V('U1', 'n1', G, 9), R('R1', 'n1', G, 1e-320)));
    expect(s.ok).toBe(false);
    expect(s.events).toEqual([{ type: 'singular', detail: expect.any(String) as string }]);
    expect(Number.isNaN(s.nodeVoltages.get('n1'))).toBe(true);
    expect(Number.isNaN(s.branchCurrents.get('U1'))).toBe(true);
    expect(Number.isNaN(s.power.get('R1'))).toBe(true);
  });

  it('Knoten ohne Pfad zur Masse: floating-node, NaN, Rest wird gelöst', () => {
    const s = solveDC(
      circuit(V('U1', 'n1', G, 9), R('R1', 'n1', G, 470), R('R5', 'n5', 'n6', 100), R('R6', 'n6', 'n7', 100)),
    );
    expect(s.ok).toBe(true);
    for (const n of ['n5', 'n6', 'n7']) {
      expect(Number.isNaN(s.nodeVoltages.get(n))).toBe(true);
      expect(s.events).toContainEqual({ type: 'floating-node', node: n });
    }
    expectClose(s.branchCurrents.get('R1'), 9 / 470);
    expect(s.branchCurrents.get('R5')).toBe(0);
  });

  it('Insel mit eigener Quelle: Ströme stimmen, Potentiale NaN', () => {
    const s = solveDC(circuit(R('R0', 'x', G, 1), V('U1', 'a', 'b', 6), R('R1', 'a', 'b', 3)));
    expect(Number.isNaN(s.nodeVoltages.get('a'))).toBe(true);
    expectClose(s.branchCurrents.get('R1'), 2);
    expectClose(s.power.get('U1'), -12);
    expectEnergyBalance(s);
  });

  it('Stromquelle in offenen Knoten: floating-node, Leistung NaN', () => {
    const s = solveDC(circuit(I('I1', G, 'n1', 0.001)));
    expect(s.events).toContainEqual({ type: 'floating-node', node: 'n1' });
    expect(Number.isNaN(s.power.get('I1'))).toBe(true);
    expectClose(s.branchCurrents.get('I1'), 0.001);
  });

  it('ungültige Werte führen nicht zum Absturz', () => {
    const s = solveDC(
      circuit(
        V('U1', 'n1', G, 10),
        R('R0', 'n1', 'n2', 0), // wie Draht
        R('Rneg', 'n2', G, -5), // offen
        R('Rnan', 'n2', G, NaN), // offen
        V('Unan', 'n3', G, NaN), // offen
        I('Iinf', G, 'n2', Infinity), // offen
        V('Uneg', 'n4', G, 3, -1), // Ri < 0 → ideal
        R('R4', 'n4', G, 3),
        R('R2', 'n2', G, 100),
      ),
    );
    expectClose(s.branchCurrents.get('R2'), 10 / (100 + R_ON));
    expect(s.branchCurrents.get('Rneg')).toBe(0);
    expect(s.branchCurrents.get('Unan')).toBe(0);
    expect(s.branchCurrents.get('Iinf')).toBe(0);
    expectClose(s.branchCurrents.get('Uneg'), 1);
    expectEnergyBalance(s);
  });

  it('mutiert die Eingabe nie', () => {
    const c: Circuit = circuit(
      V('U1', 'n1', G, 9),
      F('F1', 'n1', 'n2', 0.01),
      R('R1', 'n2', G, 10),
      M('M1', 'n1', G, 'OHM', 200),
      M('M2', 'n1', G, 'A_DC_mA', 0.2),
    );
    const before = JSON.stringify(c);
    const deepFreeze = (o: object): void => {
      Object.freeze(o);
      Object.values(o).forEach((v) => typeof v === 'object' && v !== null && deepFreeze(v as object));
    };
    deepFreeze(c);
    expect(() => solveDC(c)).not.toThrow();
    expect(JSON.stringify(c)).toBe(before);
  });
});

describe('solveDC – Sicherungen', () => {
  it('Sicherung hält unterhalb des Nennstroms', () => {
    const s = solveDC(circuit(V('U1', 'n1', G, 10), F('F1', 'n1', 'n2', 0.2), R('R1', 'n2', G, 100)));
    expect(s.events).toEqual([]);
    expectClose(s.branchCurrents.get('F1'), 0.1, 1e-6);
  });

  it('Sicherung brennt: Event mit Strom, zweiter Durchlauf mit offener Sicherung', () => {
    const s = solveDC(
      circuit(V('U1', 'n1', G, 10), F('F1', 'n1', 'n2', 0.05), R('R1', 'n2', G, 100), R('R2', 'n1', G, 1000)),
    );
    expect(s.events).toHaveLength(1);
    const e = s.events[0]!;
    expect(e.type).toBe('fuse-blown');
    if (e.type === 'fuse-blown') {
      expect(e.fuseId).toBe('F1');
      expectClose(e.current, 0.1, 1e-6);
    }
    expect(s.branchCurrents.get('F1')).toBe(0);
    expect(s.branchCurrents.get('R1')).toBe(0);
    expectClose(s.branchCurrents.get('U1'), 0.01);
    expectEnergyBalance(s);
  });

  it('Sicherung im Kurzschluss brennt, danach kein Kurzschluss mehr', () => {
    const s = solveDC(circuit(V('U1', 'n1', G, 9), F('F1', 'n1', G, 1), R('R1', 'n1', G, 9)));
    expect(s.events.map((e) => e.type)).toEqual(['fuse-blown']);
    expectClose(s.branchCurrents.get('U1'), 1);
  });

  it('genau der Nennstrom löst nicht aus (Rundungsfehler)', () => {
    // 4,2 V an 10 Ω + 10 Ω + 1 Ω (Shunt-ähnlich): rechnerisch genau 0,2 A
    for (const [u, r] of [
      [4.2, [10, 10, 1]],
      [4.6, [12, 10, 1]],
      [0.6, [1, 1, 1]],
    ] as const) {
      const s = solveDC(
        circuit(
          V('U1', 'n1', G, u),
          F('F1', 'n1', 'n2', 0.2),
          R('R1', 'n2', 'n3', r[0]),
          R('R2', 'n3', 'n4', r[1]),
          R('R3', 'n4', G, r[2]),
        ),
      );
      expect(s.events).toEqual([]);
      expectClose(s.branchCurrents.get('F1'), 0.2, 1e-6);
    }
  });

  it('bereits durchgebrannte Sicherung ist offen, ohne neues Event', () => {
    const s = solveDC(circuit(V('U1', 'n1', G, 10), F('F1', 'n1', 'n2', 1, true), R('R1', 'n2', G, 100)));
    expect(s.events.filter((e) => e.type === 'fuse-blown')).toEqual([]);
    expect(s.branchCurrents.get('F1')).toBe(0);
  });

  it('Folgeauslösung: nach der ersten Sicherung steigt der Strom in der zweiten', () => {
    const s = solveDC(
      circuit(
        V('U1', 'n1', G, 10, 1),
        F('F1', 'n1', 'a', 2),
        R('RA', 'a', G, 2),
        F('F2', 'n1', 'b', 1.6),
        R('RB', 'b', G, 4),
      ),
    );
    const blown = s.events
      .filter((e) => e.type === 'fuse-blown')
      .map((e) => e.type === 'fuse-blown' && e.fuseId);
    expect(blown).toEqual(['F1', 'F2']);
    expect(s.branchCurrents.get('U1')).toBeCloseTo(0, 9);
  });
});

describe('solveDC – Messgeräte in der Schaltung', () => {
  it('Voltmeter belastet mit 10 MΩ', () => {
    const s = solveDC(
      circuit(
        V('U1', 'n1', G, 10),
        R('R1', 'n1', 'n2', 1e6),
        R('R2', 'n2', G, 1e6),
        M('M1', 'n2', G, 'V_DC', 20),
      ),
    );
    const Rp = parallelResistance([1e6, 10e6]);
    expectClose(s.nodeVoltages.get('n2'), voltageDivider(10, 1e6, Rp));
    expectClose(s.branchCurrents.get('M1'), s.nodeVoltages.get('n2')! / 10e6);
    expect(s.power.get('M1')).toBeGreaterThan(0);
    expectEnergyBalance(s);
  });

  it('Messgerät aus oder ohne Leitung: offen', () => {
    const s = solveDC(
      circuit(
        V('U1', 'n1', G, 10),
        R('R1', 'n1', G, 10),
        M('M1', 'n1', G, 'off', 20),
        M('M2', null, G, 'V_DC', 20),
      ),
    );
    expect(s.branchCurrents.get('M1')).toBe(0);
    expect(s.branchCurrents.get('M2')).toBe(0);
  });

  it('Amperemeter parallel zur Quelle: interne Sicherung brennt, ammeter-parallel', () => {
    const s = solveDC(circuit(V('U1', 'n1', G, 9), M('M1', 'n1', G, 'A_DC_mA', 0.2)));
    expect(s.events).toContainEqual({ type: 'fuse-blown', fuseId: 'M1:fuse', current: 9 });
    expect(s.events).toContainEqual({ type: 'ammeter-parallel', meterId: 'M1', current: 9 });
    expect(s.branchCurrents.get('M1')).toBe(0);
  });

  it('Ohmmeter ohne Gegenstück: Prüfquelle wird begrenzt', () => {
    const r = solveCore(circuit(M('M1', 'a', G, 'OHM', 2000)));
    expect(r.clamped.has('M1')).toBe(true);
    expect(r.phi[r.nodeIndex.get('a')!]).toBeCloseTo(3, 9);
  });

  it('Ohmmeter an Quelle: Spannung über der Leerlaufgrenze → begrenzt', () => {
    const r = solveCore(circuit(V('U1', 'n1', G, 9, 1), R('R', 'n1', G, 100), M('M1', 'n1', G, 'OHM', 200)));
    expect(r.clamped.has('M1')).toBe(true);
  });

  it('Ohmmeter an Widerstand: Prüfstrom fließt, Leistung der Prüfquelle', () => {
    const s = solveDC(circuit(R('R1', 'n1', G, 1000), M('M1', 'n1', G, 'OHM', 2000)));
    expectClose(s.nodeVoltages.get('n1'), 1);
    expectClose(s.branchCurrents.get('M1'), -0.001);
    expectClose(s.power.get('M1'), -0.001);
    expectEnergyBalance(s);
  });
});

describe('solveDC – Energieerhaltung bei Zufallsschaltungen', () => {
  it('Σ P = 0 für 50 zufällige Netze', () => {
    let seed = 42;
    const rnd = (): number => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let t = 0; t < 50; t++) {
      const nodes = [G, 'a', 'b', 'c', 'd', 'e'];
      const pick = (): string => nodes[Math.floor(rnd() * nodes.length)]!;
      const comps = [V('U', 'a', G, 1 + rnd() * 20, rnd() < 0.5 ? rnd() * 10 : undefined)];
      // Rückgrat, damit alles verbunden ist
      for (let k = 1; k < nodes.length - 1; k++)
        comps.push(R(`B${k}`, nodes[k]!, nodes[k + 1]!, 10 + rnd() * 1e4));
      for (let k = 0; k < 8; k++) {
        const a = pick();
        let b = pick();
        if (a === b) b = a === G ? 'e' : G;
        comps.push(rnd() < 0.8 ? R(`R${k}`, a, b, 10 + rnd() * 1e4) : I(`I${k}`, a, b, rnd() * 0.01));
      }
      expectEnergyBalance(solveDC(circuit(...comps)));
    }
  });
});
