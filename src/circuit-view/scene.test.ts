import { describe, expect, it } from 'vitest';
import {
  MIXED_COUNT,
  mixedNetwork,
  networkResistance,
  readMeter,
  reduceNetwork,
  solveDC,
  solveTransient,
  validateCircuit,
} from '../engine';
import {
  GRID,
  nodeOfPoint,
  ledScene,
  mixedScene,
  rcScene,
  rlScene,
  ohmScene,
  parallelScene,
  meterBenchScene,
  seriesScene,
  terminalNodes,
  terminalPoints,
  wirePoints,
  type Scene,
} from './scene';

function close(actual: number | undefined, expected: number, tol = 1e-6) {
  expect(actual).toBeTypeOf('number');
  expect(Math.abs((actual! - expected) / expected), `Ist ${actual}, Soll ${expected}`).toBeLessThan(tol);
}

/** Struktur, die jede Szene erfüllen muss */
function checkScene(scene: Scene) {
  const { circuit, schematic } = scene;
  expect(validateCircuit(circuit).ok).toBe(true);

  const onGrid = (v: number) => expect(v % GRID, `${v} liegt nicht im 8-pt-Raster`).toBe(0);
  for (const p of Object.values(schematic.nodes)) {
    onGrid(p.x);
    onGrid(p.y);
  }

  for (const c of circuit.components) {
    const placement = schematic.parts[c.id];
    expect(placement, `Platzierung für ${c.id}`).toBeDefined();
    // Jeder Anschluss liegt auf einem Lagepunkt seines elektrischen Knotens
    const pts = terminalPoints(placement!);
    terminalNodes(c).forEach((node, k) => {
      const hit = Object.entries(schematic.nodes).find(
        ([id, p]) => p.x === pts[k]!.x && p.y === pts[k]!.y && nodeOfPoint(id) === node,
      );
      expect(hit, `${c.id} Anschluss ${k} auf Knoten ${node}`).toBeDefined();
    });
  }

  for (const w of schematic.wires) {
    expect(schematic.nodes[w.from], `Punkt ${w.from}`).toBeDefined();
    expect(schematic.nodes[w.to], `Punkt ${w.to}`).toBeDefined();
    // Ein Leiterzug verbindet nur Punkte desselben Knotens
    expect(nodeOfPoint(w.from)).toBe(nodeOfPoint(w.to));
    const pts = wirePoints(schematic, w);
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1]!;
      const b = pts[i]!;
      expect(a.x === b.x || a.y === b.y, `orthogonal: ${w.from} → ${w.to}`).toBe(true);
      onGrid(b.x);
      onGrid(b.y);
    }
  }

  // Jeder Bauteilanschluss ist mit mindestens einem Leiterzug verbunden
  const used = new Set(schematic.wires.flatMap((w) => [w.from, w.to]));
  for (const id of Object.keys(schematic.nodes)) {
    if (id.includes('#')) expect(used.has(id), `Punkt ${id} verbunden`).toBe(true);
  }
}

/** Strom im Leiterzug aus `carries` muss für Bauteile in Reihe zum Zweigstrom passen (Knotenregel) */
function checkWireCurrents(scene: Scene) {
  const sol = solveDC(scene.circuit);
  const src = sol.branchCurrents.get('U1')!;
  for (const w of scene.schematic.wires) {
    const I = (w.carries ?? []).reduce((s, t) => s + t.sign * sol.branchCurrents.get(t.id)!, 0);
    expect(Number.isFinite(I)).toBe(true);
    // Leiterzüge an der Quelle führen den Quellenstrom
    if (w.from.endsWith('#U1') || w.to.endsWith('#U1')) close(I, src);
  }
}

describe('ohmScene', () => {
  it('erzeugt Quelle + Widerstand und rechnet I = U/R', () => {
    const s = ohmScene({ U: 9, R: 470 });
    checkScene(s);
    checkWireCurrents(s);
    expect(s.circuit.components.map((c) => c.id)).toEqual(['U1', 'R1']);
    const sol = solveDC(s.circuit);
    close(sol.branchCurrents.get('R1'), 9 / 470);
    close(sol.nodeVoltages.get('1'), 9);
  });
});

describe('seriesScene', () => {
  it('Lehrbuchbeispiel: 9 V, 100/220/330/470 Ω → 8,0357 mA', () => {
    const s = seriesScene({ U: 9, R: [100, 220, 330, 470] });
    checkScene(s);
    checkWireCurrents(s);
    const sol = solveDC(s.circuit);
    for (const id of ['R1', 'R2', 'R3', 'R4']) close(sol.branchCurrents.get(id), 9 / 1120);
    close(sol.branchCurrents.get('R1'), 0.0080357, 1e-4);
    // Maschenregel: Teilspannungen ergeben U
    const sum = ['1', '2', '3', '4'].reduce((acc, n, i) => {
      const next = i === 3 ? 0 : sol.nodeVoltages.get(String(i + 2))!;
      return acc + (sol.nodeVoltages.get(n)! - next);
    }, 0);
    close(sum, 9);
  });

  it('Fritzing-Aufgabe: Amperemeter an jeder Stelle zeigt denselben Strom (mit Shunt 7,96 mA)', () => {
    const R = [100, 220, 330, 470];
    const readings = [0, 1, 2, 3].map((at) => {
      const s = seriesScene({ U: 9, R, ammeter: { at, range: 0.02 } });
      checkScene(s);
      checkWireCurrents(s);
      expect(validateCircuit(s.circuit).ok).toBe(true);
      return readMeter(s.circuit, 'A1');
    });
    for (const r of readings) {
      // 20-mA-Bereich: Shunt 10 Ω → I = 9 V / 1130 Ω = 7,9646 mA (ohne Messgerät 8,0357 mA)
      expect(r.display).toBe('7.96');
      expect(r.unit).toBe('mA');
      close(r.value, 9 / 1130, 1e-3);
    }
  });

  it.each([2, 3, 5, 6])('setzt das Amperemeter bei %i Widerständen an jede Stelle', (n) => {
    const R = Array.from({ length: n }, (_, i) => 100 * (i + 1));
    const total = R.reduce((a, b) => a + b, 0);
    for (let at = 0; at < n; at++) {
      const s = seriesScene({ U: 12, R, ammeter: { at } });
      checkScene(s);
      checkWireCurrents(s);
      // 200-mA-Bereich: Shunt 1 Ω
      close(readMeter(s.circuit, 'A1').value, 12 / (total + 1), 1e-3);
      // Messgerät liegt im Raster und nicht auf einem Widerstand
      const m = s.schematic.parts['A1']!;
      expect(m.at.x % GRID).toBe(0);
      expect(m.at.y % GRID).toBe(0);
      for (const r of R.map((_, i) => s.schematic.parts[`R${i + 1}`]!)) {
        expect(Math.hypot(r.at.x - m.at.x, r.at.y - m.at.y)).toBeGreaterThanOrEqual(GRID * 12);
      }
    }
  });

  it('beschriftet die Messstellen mit I, I₂, I₃, I₄', () => {
    const s = seriesScene({ U: 9, R: [100, 220, 330, 470], measureLabels: true });
    const symbols = s.schematic.wires.map((w) => w.currentSymbol).filter(Boolean);
    expect(symbols).toEqual(['I', 'I₂', 'I₃', 'I₄']);
  });

  it('bricht mit maxPerRow früher um (kleine Abbildung in Übungen)', () => {
    const s = seriesScene({ U: 9, R: [100, 220, 330, 470], maxPerRow: 2 });
    checkScene(s);
    checkWireCurrents(s);
    const ys = new Set(['R1', 'R2', 'R3', 'R4'].map((id) => s.schematic.parts[id]!.at.y));
    expect(ys.size).toBe(2);
  });

  it('lehnt eine Messstelle außerhalb der Schaltung ab', () => {
    expect(() => seriesScene({ U: 9, R: [100, 220], ammeter: { at: 2 } })).toThrow(RangeError);
  });

  it.each([2, 3, 4, 5, 6])('baut %i Widerstände als Rechteckmasche', (n) => {
    const R = Array.from({ length: n }, (_, i) => 100 * (i + 1));
    const s = seriesScene({ U: 12, R });
    checkScene(s);
    checkWireCurrents(s);
    expect(s.circuit.components.map((c) => c.id)).toEqual(['U1', ...R.map((_, i) => `R${i + 1}`)]);
    const sol = solveDC(s.circuit);
    const I = 12 / R.reduce((a, b) => a + b, 0);
    close(sol.branchCurrents.get(`R${n}`), I);
    close(sol.branchCurrents.get('U1'), I);
  });

  it('legt bei 5–6 Widerständen eine zweite Reihe an', () => {
    const ys = (n: number) =>
      new Set(
        Object.entries(seriesScene({ U: 9, R: Array(n).fill(100) }).schematic.parts)
          .filter(([id]) => id.startsWith('R'))
          .map(([, p]) => p.at.y),
      ).size;
    expect(ys(4)).toBe(1);
    expect(ys(5)).toBe(2);
    expect(ys(6)).toBe(2);
  });

  it('lehnt weniger als 2 oder mehr als 6 Widerstände ab', () => {
    expect(() => seriesScene({ U: 9, R: [100] })).toThrow(RangeError);
    expect(() => seriesScene({ U: 9, R: Array(7).fill(100) })).toThrow(RangeError);
  });
});

describe('parallelScene', () => {
  it.each([2, 3, 4, 5, 6])('baut %i Zweige mit Knotenregel', (n) => {
    const R = Array.from({ length: n }, (_, i) => 100 * (i + 1));
    const s = parallelScene({ U: 9, R });
    checkScene(s);
    checkWireCurrents(s);
    const sol = solveDC(s.circuit);
    R.forEach((r, i) => close(sol.branchCurrents.get(`R${i + 1}`), 9 / r));
    const total = R.reduce((a, r) => a + 9 / r, 0);
    close(sol.branchCurrents.get('U1'), total);
  });

  it('hat Abzweige mit drei Leiterzügen (Knotenpunkte)', () => {
    const s = parallelScene({ U: 9, R: [100, 220, 470] });
    const degree = new Map<string, number>();
    for (const w of s.schematic.wires) {
      for (const p of [w.from, w.to]) degree.set(p, (degree.get(p) ?? 0) + 1);
    }
    const junctions = [...degree.values()].filter((d) => d >= 3).length;
    expect(junctions).toBe(4); // je 2 oben und unten
  });

  it.each([2, 3, 4, 5, 6])('Amperemeter an jeder Messstelle bei %i Zweigen (Shunt berücksichtigt)', (n) => {
    const R = [100, 220, 330, 470, 680, 1000].slice(0, n);
    const shunt = 10; // 20-mA-Bereich
    const rp = 1 / R.reduce((a, r) => a + 1 / r, 0);
    for (let at = 0; at <= n; at++) {
      const s = parallelScene({ U: 9, R, ammeter: { at, range: 0.02 } });
      checkScene(s);
      checkWireCurrents(s);
      // Gesamtstrom: Shunt in Reihe zum Ersatzwiderstand; Zweig k: Shunt in Reihe zu R(k)
      const expected = at === 0 ? 9 / (rp + shunt) : 9 / (R[at - 1]! + shunt);
      const reading = readMeter(s.circuit, 'A1');
      if (!reading.overload) close(reading.value, expected);
      const sol = solveDC(s.circuit);
      R.forEach((r, i) => {
        if (at !== 0 && i !== at - 1) close(sol.branchCurrents.get(`R${i + 1}`), 9 / r);
      });
    }
  });

  it('Messgerät sitzt im Raster zwischen Knoten und Widerstand bzw. in der Hauptleitung', () => {
    const R = [100, 220, 470];
    const total = parallelScene({ U: 9, R, ammeter: { at: 0 } });
    expect(total.schematic.parts.A1).toMatchObject({ rotation: 0 });
    expect(total.title).toBe('Parallelschaltung mit 3 Widerständen, Amperemeter in der Hauptleitung');
    const branch = parallelScene({ U: 9, R, ammeter: { at: 2 } });
    expect(branch.schematic.parts.A1).toMatchObject({ rotation: 90 });
    expect(branch.schematic.parts.A1!.at.x).toBe(branch.schematic.parts.R2!.at.x);
    expect(branch.title).toBe('Parallelschaltung mit 3 Widerständen, Amperemeter im Zweig von R₂');
  });

  it('ungültige Messstelle', () => {
    expect(() => parallelScene({ U: 9, R: [100, 220], ammeter: { at: 3 } })).toThrow(RangeError);
    expect(() => parallelScene({ U: 9, R: [100, 220], ammeter: { at: -1 } })).toThrow(RangeError);
  });

  it('Hauptleitung führt die Summe der Zweigströme', () => {
    const s = parallelScene({ U: 9, R: [100, 220, 470] });
    const main = s.schematic.wires.find((w) => w.currentSymbol === 'I')!;
    expect(main.carries?.map((t) => t.id)).toEqual(['R1', 'R2', 'R3']);
  });
});

describe('meterBenchScene (Messplatz)', () => {
  const base = { U: 9, R1: 1000, R2: 2200, sourceOn: true, bridge: true };
  type M = Parameters<typeof meterBenchScene>[0]['meter'];
  const read = (meter: M, over: Partial<typeof base> = {}) =>
    readMeter(meterBenchScene({ ...base, ...over, meter }).circuit, 'M1');

  it('Netzliste gültig, Messpunkte liegen auf ihren Knoten und im Raster', () => {
    const s = meterBenchScene({ ...base, meter: { plus: null, com: null, mode: 'off', range: 20 } });
    expect(validateCircuit(s.circuit).ok).toBe(true);
    for (const p of s.probePoints) {
      expect(p.at.x % GRID).toBe(0);
      expect(p.at.y % GRID).toBe(0);
      const hit = Object.entries(s.schematic.nodes).find(([, q]) => q.x === p.at.x && q.y === p.at.y);
      expect(hit && nodeOfPoint(hit[0])).toBe(p.node);
    }
    checkWireCurrents(s);
  });

  it('Voltmeter parallel zu R1: U₁ = 9 V · 1 kΩ / 3,2 kΩ (Belastung durch 10 MΩ vernachlässigbar)', () => {
    const r = read({ plus: 'A', com: 'B', mode: 'V_DC', range: 20 });
    close(r.value, (9 * 1000) / 3200, 1e-3);
    expect(r.display).toBe('2.81');
  });

  it('vertauschte Leitungen: Minus vor dem Wert', () => {
    expect(read({ plus: 'B', com: 'A', mode: 'V_DC', range: 20 }).display).toBe('-2.81');
  });

  it('zu kleiner Bereich: OL; zu großer Bereich: weniger Stellen', () => {
    expect(read({ plus: 'A', com: 'D', mode: 'V_DC', range: 2 }).display).toBe('OL');
    expect(read({ plus: 'A', com: 'D', mode: 'V_DC', range: 200 }).display).toBe('9.0');
  });

  it('Amperemeter in der Lücke (Brücke gezogen): I = 9 V / (3,2 kΩ + 10 Ω)', () => {
    const r = read({ plus: 'B', com: 'C', mode: 'A_DC_mA', range: 0.02 }, { bridge: false });
    close(r.value, 9 / 3210);
    expect(r.events).toEqual([]);
  });

  it('Amperemeter parallel zur Quelle: Sicherung brennt', () => {
    const r = read({ plus: 'A', com: 'D', mode: 'A_DC_mA', range: 0.2 });
    expect(r.events.map((e) => e.type)).toContain('fuse-blown');
    expect(r.events.map((e) => e.type)).toContain('ammeter-parallel');
  });

  it('Voltmeter in Reihe (in der Lücke): fast die ganze Quellenspannung, kaum Strom', () => {
    const r = read({ plus: 'B', com: 'C', mode: 'V_DC', range: 20 }, { bridge: false });
    close(r.value, (9 * 10e6) / (10e6 + 3200), 1e-6);
  });

  it('Ohmmeter unter Spannung: Err; spannungsfrei: R1', () => {
    const on = read({ plus: 'A', com: 'B', mode: 'OHM', range: 2000 });
    expect(on.display).toBe('Err');
    expect(on.events.map((e) => e.type)).toContain('ohm-under-voltage');
    const off = read({ plus: 'A', com: 'B', mode: 'OHM', range: 2000 }, { sourceOn: false });
    close(off.value, 1000, 1e-6);
    // R2 spannungsfrei bei gesteckter Brücke: kein Parallelpfad, weil S1 offen ist
    close(read({ plus: 'C', com: 'D', mode: 'OHM', range: 20e3 }, { sourceOn: false }).value, 2200, 1e-6);
  });

  it('nicht angeschlossene Messspitze: Spannung 0, Ohmmeter OL', () => {
    expect(read({ plus: 'A', com: null, mode: 'V_DC', range: 20 }).value).toBe(0);
    expect(read({ plus: null, com: 'D', mode: 'OHM', range: 2000 }).display).toBe('OL');
  });
});

describe('ledScene', () => {
  it('rot, 9 V, 360 Ω: Strom durch R1 und D1 gleich, etwa 20 mA', () => {
    const s = ledScene({ U: 9, R: 360, color: 'red' });
    checkScene(s);
    checkWireCurrents(s);
    expect(s.circuit.components.map((c) => c.id)).toEqual(['U1', 'R1', 'D1']);
    const sol = solveDC(s.circuit);
    const i = sol.branchCurrents.get('D1')!;
    close(sol.branchCurrents.get('R1'), i);
    expect(i).toBeGreaterThan(0.019);
    expect(i).toBeLessThan(0.021);
  });

  it('verkehrt herum eingebaut: Anode unten, praktisch kein Strom', () => {
    const s = ledScene({ U: 9, R: 360, color: 'green', reversed: true });
    checkScene(s);
    checkWireCurrents(s);
    expect(s.schematic.parts['D1']!.rotation).toBe(270);
    const led = s.circuit.components.find((c) => c.id === 'D1')!;
    expect(led.kind === 'led' && led.a).toBe('0');
    expect(Math.abs(solveDC(s.circuit).branchCurrents.get('R1')!)).toBeLessThan(1e-6);
  });

  it('durchgebrannt: Kreis offen', () => {
    const s = ledScene({ U: 9, R: 360, color: 'blue', burnt: true });
    checkScene(s);
    expect(Math.abs(solveDC(s.circuit).branchCurrents.get('R1') ?? 0)).toBeLessThan(1e-9);
  });
});

describe('rcScene', () => {
  it.each([
    ['single', [100e-6]],
    ['parallel', [22e-6, 47e-6]],
    ['series', [10e-6, 40e-6]],
  ] as const)('%s: gültige Szene in beiden Schalterstellungen', (arrangement, C) => {
    for (const mode of ['charge', 'discharge'] as const) {
      const s = rcScene({ U: 9, R: 1000, C, arrangement, mode, u0: C.map(() => 4) });
      // Ströme im Gleichstromfall sind 0 (Kondensatoren offen); die Knotenregel prüft der Zeitverlauf unten
      checkScene(s);
      const sw = s.circuit.components.filter((c) => c.kind === 'switch');
      // Umschalter: genau ein Schalter geschlossen
      expect(sw.filter((c) => c.kind === 'switch' && c.closed)).toHaveLength(1);
    }
  });

  it('Leiterzüge führen im Zeitverlauf passende Ströme (Knotenregel am Umschaltpunkt)', () => {
    const s = rcScene({ U: 9, R: 1000, C: [22e-6, 47e-6], arrangement: 'parallel', mode: 'charge' });
    const r = solveTransient(s.circuit, { tEnd: 0.1, steps: 200 });
    const k = 50;
    const I = (id: string) => r.branchCurrents.get(id)![k]!;
    close(I('R1'), I('C1') + I('C2'));
    close(I('S1'), I('R1'));
    close(I('U1'), I('S1'));
  });

  it('falsche Anzahl Kapazitäten wirft', () => {
    expect(() => rcScene({ U: 9, R: 1000, C: [1e-6], arrangement: 'series', mode: 'charge' })).toThrow(
      RangeError,
    );
  });
});

describe('rcScene: Entladen (Review 1.2)', () => {
  it('Entladestrom negativ (aus dem Kondensator), i(0) = −U₀/R, keine Quelle beteiligt', () => {
    const U0 = 8.93936;
    const s = rcScene({ U: 9, R: 10e3, C: [100e-6], arrangement: 'single', mode: 'discharge', u0: [U0] });
    const r = solveTransient(s.circuit, { tEnd: 5, steps: 400 });
    const i = r.branchCurrents.get('R1')!;
    expect(i[0]).toBeCloseTo(-U0 / 10e3, 9);
    expect(r.branchCurrents.get('U1')![0]).toBeCloseTo(0, 12);
    for (let k = 0; k < r.t.length; k++) {
      const ref = (-U0 / 10e3) * Math.exp(-r.t[k]!);
      expect(Math.abs(i[k]! - ref) / (U0 / 10e3)).toBeLessThan(1e-3);
    }
  });

  it('Reihe 22 µF + 47 µF: nach dem Laden u_C1 : u_C2 = 47 : 22', () => {
    const s = rcScene({ U: 9, R: 10e3, C: [22e-6, 47e-6], arrangement: 'series', mode: 'charge' });
    const r = solveTransient(s.circuit, { tEnd: 5 * 10e3 * ((22e-6 * 47e-6) / 69e-6), steps: 400 });
    const n = r.t.length - 1;
    const c = r.nodeVoltages.get('c')![n]!;
    const m = r.nodeVoltages.get('m')![n]!;
    expect((c - m) / m).toBeCloseTo(47 / 22, 4);
  });
});

describe('rlScene', () => {
  it('Zählpfeil i auf dem langen unteren Leiter der Spule, Beschriftung darunter (überdeckt R1 nicht)', () => {
    const s = rlScene({ U: 12, R: 100, L: 1, RE: 1000, mode: 'on' });
    const withI = s.schematic.wires.filter((w) => w.currentSymbol === 'i');
    expect(withI).toHaveLength(1);
    expect(withI[0]!.carries!.map((c) => c.id)).toEqual(['L1']);
    expect(withI[0]!.currentLabelSide).toBe('below');
  });

  it('gültige Szene in beiden Schalterstellungen, Umschalter', () => {
    for (const mode of ['on', 'off'] as const) {
      const s = rlScene({ U: 12, R: 100, L: 1, RE: 1000, mode, i0: 0.05 });
      checkScene(s);
      const closed = s.circuit.components.filter((c) => c.kind === 'switch' && c.closed);
      expect(closed).toHaveLength(1);
    }
  });

  it('Einschalten: Knotenregel am Umschaltpunkt, nach 5 τ 99,3 % von U/R', () => {
    const s = rlScene({ U: 12, R: 100, L: 1, RE: 1000, mode: 'on' });
    const r = solveTransient(s.circuit, { tEnd: 0.05, steps: 400 });
    const I = (id: string, k: number) => r.branchCurrents.get(id)![k]!;
    close(I('R1', 80), I('L1', 80));
    close(I('S1', 80), I('R1', 80));
    close(I('U1', 80), I('S1', 80));
    expect(I('L1', 400) / 0.12).toBeCloseTo(1 - Math.exp(-5), 3);
  });

  it('Ausschalten: Strom fließt über R und R_E weiter, Spitze u_L(0) = −i0·(R + R_E)', () => {
    const s = rlScene({ U: 12, R: 100, L: 1, RE: 1000, mode: 'off', i0: 0.12 });
    const r = solveTransient(s.circuit, { tEnd: 5 / 1100, steps: 400 });
    expect(r.nodeVoltages.get('a')![0]).toBeCloseTo(-0.12 * 1100, 3);
    // derselbe Strom in R1 und (rückwärts) in R_E; die Quelle ist abgetrennt
    close(r.branchCurrents.get('R1')![10]!, -r.branchCurrents.get('RE')![10]!);
    expect(r.branchCurrents.get('U1')![10]).toBeCloseTo(0, 12);
    // Spannung am offenen Schalter S1: U + i0·R_E
    const u1 = r.nodeVoltages.get('1')![0]! - r.nodeVoltages.get('k')![0]!;
    expect(u1).toBeCloseTo(12 + 0.12 * 1000, 3);
  });
});

describe('mixedScene', () => {
  const tops = ['r1-r23', 'r12-r3', 'r12-r34'] as const;
  for (const t of tops) {
    it(`${t}: gültige Szene in jedem Schritt, Gesamtstrom bleibt gleich`, () => {
      const R = [100, 220, 330, 470].slice(0, MIXED_COUNT[t]);
      const net = mixedNetwork(t, R);
      const nets = [net, ...reduceNetwork(net).map((s) => s.network)];
      const I = 12 / networkResistance(net);
      for (const n of nets) {
        const s = mixedScene({ U: 12, network: n });
        checkScene(s);
        const sol = solveDC(s.circuit);
        expect(Math.abs(sol.branchCurrents.get('U1')!)).toBeCloseTo(I, 9);
        expect(s.schematic.wires.filter((w) => w.currentSymbol === 'I')).toHaveLength(1);
      }
    });
  }

  it('Ersatzwiderstände: Name R₂₃ bzw. R_ges, Teilspannung U₂₃ bzw. U', () => {
    const net = mixedNetwork('r1-r23', [100, 220, 330]);
    const [s1, s2] = reduceNetwork(net);
    const a = mixedScene({ U: 12, network: s1!.network });
    expect(a.schematic.parts.R23).toMatchObject({ label: 'R_23', voltageSymbol: 'U_23' });
    expect(a.schematic.parts.R1).toMatchObject({ voltageSymbol: 'U₁' });
    const b = mixedScene({ U: 12, network: s2!.network });
    expect(b.schematic.parts.Rges).toMatchObject({ label: 'R_ges', voltageSymbol: 'U' });
  });
});
