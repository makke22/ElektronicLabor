/**
 * Review Phase 4 (physics-reviewer): Zahlen im Screenshot phase4-schematic-light.png,
 * Zählpfeilrichtungen und Farbcode nach CEI EN 60062 (eigene Referenzwerte).
 */
import { describe, expect, it } from 'vitest';
import { formatQuantity, solveDC } from '../../engine';
import { colorBands, normSeries, parallelScene, seriesScene, terminalNodes } from '..';

/** Format mit schmalem Leerzeichen (U+202F) vor der Einheit */
const fq = (x: number, u: string) => formatQuantity(x, u).replace('\u202f', ' ');

const v = (s: ReturnType<typeof solveDC>, n: string) => (n === '0' ? 0 : s.nodeVoltages.get(n)!);

describe('Schaltplan-Screenshot: Reihenschaltung 9 V, 100/220/330/470 Ω', () => {
  const scene = seriesScene({ U: 9, R: [100, 220, 330, 470] });
  const s = solveDC(scene.circuit);
  const I = 9 / 1120; // 8,0357 mA

  it('Strom und Teilspannungen wie im Bild', () => {
    expect(s.ok).toBe(true);
    for (const id of ['R1', 'R2', 'R3', 'R4']) expect(s.branchCurrents.get(id)!).toBeCloseTo(I, 9);
    expect(fq(I, 'A')).toBe('8,04 mA');
    const shown = ['804 mV', '1,77 V', '2,65 V', '3,78 V'];
    [100, 220, 330, 470].forEach((r, k) => {
      const c = scene.circuit.components.find((x) => x.id === `R${k + 1}`)!;
      const [a, b] = terminalNodes(c);
      const U = v(s, a!) - v(s, b!);
      expect(U).toBeCloseTo(r * I, 9);
      // Verbraucherzählpfeil: Spannung von Anschluss 1 nach 2 positiv, Strom a→b positiv
      expect(U).toBeGreaterThan(0);
      expect(fq(U, 'V')).toBe(shown[k]);
    });
  });

  it('Quelle: Pluspol oben, Erzeugerzählpfeil (Quelle gibt Leistung ab)', () => {
    const src = scene.circuit.components.find((x) => x.kind === 'vsource')!;
    const [pos, neg] = terminalNodes(src);
    expect(v(s, pos!) - v(s, neg!)).toBeCloseTo(9, 9);
    expect(scene.schematic.parts['U1']!.rotation).toBe(90); // erster Anschluss (Plus) oben
    expect(s.power.get('U1')!).toBeCloseTo(-9 * I, 9);
    const pR = ['R1', 'R2', 'R3', 'R4'].reduce((x, id) => x + s.power.get(id)!, 0);
    expect(pR).toBeCloseTo(9 * I, 9);
  });
});

describe('Schaltplan-Screenshot: Parallelschaltung 9 V, 100/220/470 Ω', () => {
  const scene = parallelScene({ U: 9, R: [100, 220, 470] });
  const s = solveDC(scene.circuit);

  it('Teilströme und Gesamtstrom wie im Bild', () => {
    const I = [9 / 100, 9 / 220, 9 / 470];
    const shown = ['90 mA', '40,9 mA', '19,1 mA'];
    I.forEach((x, k) => {
      expect(s.branchCurrents.get(`R${k + 1}`)!).toBeCloseTo(x, 9);
      expect(fq(x, 'A')).toBe(shown[k]);
    });
    const Itot = I.reduce((a, b) => a + b, 0);
    expect(Itot).toBeCloseTo(0.150058, 6);
    expect(fq(Itot, 'A')).toBe('150 mA');
  });

  it('Befund: Demo überschreitet 0,25 W an R₁ und R₂', () => {
    expect(9 ** 2 / 100).toBeCloseTo(0.81, 9);
    expect(9 ** 2 / 220).toBeGreaterThan(0.25);
    expect(s.power.get('R1')!).toBeCloseTo(0.81, 9);
  });

  it('Knotenpunkte nur an Abzweigen (≥ 3 Leiter), nicht an Ecken', () => {
    const count = new Map<string, number>();
    const L = scene.schematic;
    const key = (p: { x: number; y: number }) => `${p.x},${p.y}`;
    for (const w of L.wires) {
      for (const n of [w.from, w.to]) count.set(key(L.nodes[n]!), (count.get(key(L.nodes[n]!)) ?? 0) + 1);
    }
    const dots = [...count.entries()].filter(([, n]) => n >= 3).map(([k]) => k);
    // 3 Zweige → Abzweige bei R1 und R2, oben und unten = 4 Punkte; am letzten Zweig nur Ecken
    expect(dots).toHaveLength(4);
  });
});

describe('Farbcode nach CEI EN 60062 (eigene Referenz)', () => {
  const names = (R: number, o?: Parameters<typeof colorBands>[1]) => colorBands(R, o).map((b) => b.name);

  it('4 Ringe, ±5 % Gold', () => {
    expect(names(470)).toEqual(['gelb', 'violett', 'braun', 'gold']);
    expect(names(10)).toEqual(['braun', 'schwarz', 'schwarz', 'gold']);
    expect(names(100)).toEqual(['braun', 'schwarz', 'braun', 'gold']);
    expect(names(1000)).toEqual(['braun', 'schwarz', 'rot', 'gold']);
    expect(names(4700)).toEqual(['gelb', 'violett', 'rot', 'gold']);
    expect(names(22e3)).toEqual(['rot', 'rot', 'orange', 'gold']);
    expect(names(100e3)).toEqual(['braun', 'schwarz', 'gelb', 'gold']);
    expect(names(1e6)).toEqual(['braun', 'schwarz', 'grün', 'gold']);
    expect(names(330)).toEqual(['orange', 'orange', 'braun', 'gold']);
    expect(names(680)).toEqual(['blau', 'grau', 'braun', 'gold']);
    expect(names(820)).toEqual(['grau', 'rot', 'braun', 'gold']);
  });

  it('Multiplikator Gold (×0,1) und Silber (×0,01) für < 10 Ω', () => {
    expect(names(4.7)).toEqual(['gelb', 'violett', 'gold', 'gold']);
    expect(names(1)).toEqual(['braun', 'schwarz', 'gold', 'gold']);
    expect(names(2.2)).toEqual(['rot', 'rot', 'gold', 'gold']);
    expect(names(0.47)).toEqual(['gelb', 'violett', 'silber', 'gold']);
    expect(colorBands(4.7)[2]!.role).toBe('multiplier');
  });

  it('5 Ringe, ±1 % Braun', () => {
    expect(names(470, { bands: 5 })).toEqual(['gelb', 'violett', 'schwarz', 'schwarz', 'braun']);
    expect(names(10e3, { bands: 5 })).toEqual(['braun', 'schwarz', 'schwarz', 'rot', 'braun']);
    expect(names(4.7, { bands: 5 })).toEqual(['gelb', 'violett', 'schwarz', 'silber', 'braun']);
    expect(names(10, { bands: 5 })).toEqual(['braun', 'schwarz', 'schwarz', 'gold', 'braun']);
    expect(names(1, { bands: 5 })).toEqual(['braun', 'schwarz', 'schwarz', 'silber', 'braun']);
  });

  it('Toleranzfarben', () => {
    const tol = (t: 0.1 | 0.25 | 0.5 | 1 | 2 | 5 | 10) => names(1000, { bands: 5, tolerance: t }).at(-1);
    expect(tol(1)).toBe('braun');
    expect(tol(2)).toBe('rot');
    expect(tol(0.5)).toBe('grün');
    expect(tol(0.25)).toBe('blau');
    expect(tol(0.1)).toBe('violett');
    expect(tol(5)).toBe('gold');
    expect(tol(10)).toBe('silber');
  });

  it('E24-Werte erlaubt, Nicht-Normwerte abgelehnt (CEI EN 60063)', () => {
    expect(normSeries(4700)).toBe('E12');
    expect(normSeries(5100)).toBe('E24');
    expect(names(5100)).toEqual(['grün', 'braun', 'rot', 'gold']);
    expect(normSeries(4800)).toBeNull();
    expect(() => colorBands(4800)).toThrow(RangeError);
  });
});
