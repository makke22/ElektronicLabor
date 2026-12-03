import { describe, expect, it } from 'vitest';
import { solveDC, validateCircuit } from '../engine';
import {
  GRID,
  nodeOfPoint,
  ohmScene,
  parallelScene,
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

  it('Hauptleitung führt die Summe der Zweigströme', () => {
    const s = parallelScene({ U: 9, R: [100, 220, 470] });
    const main = s.schematic.wires.find((w) => w.currentSymbol === 'I')!;
    expect(main.carries?.map((t) => t.id)).toEqual(['R1', 'R2', 'R3']);
  });
});
