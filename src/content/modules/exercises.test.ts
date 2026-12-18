/**
 * Alle Aufgabenvorlagen: 50 Seeds je Vorlage erzeugen gültige Aufgaben.
 * Sollwerte kommen aus solveDC; hier werden sie zusätzlich mit der analytischen Formel verglichen.
 */
import { describe, expect, it } from 'vitest';
import { CONTENT } from '../index';
import { checkAnswer, displayFactor } from '../exercise/check';
import { eSeriesValues } from '../exercise/rng';
import { fmt, I_MAX, P_MAX, solveExercise, SUPPLY_VOLTAGES } from '../exercise/helpers';
import type { Exercise, ExerciseTemplate } from '../types';

const SEEDS = Array.from({ length: 50 }, (_, k) => k * 7919 + 1);
const E12_RANGE = eSeriesValues('E12', 10, 100e3);

const sum = (xs: number[]): number => xs.reduce((a, b) => a + b, 0);
const givenValue = (ex: Exercise, symbol: string): number => {
  const g = ex.given.find((x) => x.symbol === symbol);
  if (!g) throw new Error(`Gegeben ${symbol} fehlt in ${ex.id}`);
  return g.value;
};

/** Farbringe aus dem Aufgabentext (4 Ringe, CEI EN 60062), unabhängig vom Generator */
const COLORS = ['schwarz', 'braun', 'rot', 'orange', 'gelb', 'grün', 'blau', 'violett', 'grau', 'weiß'];
const givenOrBands = (ex: Exercise): number => {
  const [a, b, mult] = /\*\*([^*]+)\*\*/.exec(ex.prompt)![1]!.split(' – ');
  return (10 * COLORS.indexOf(a!) + COLORS.indexOf(b!)) * 10 ** COLORS.indexOf(mult!);
};

/** Analytische Sollwerte je Vorlage (in der Reihenfolge der Lücken) */
const ANALYTIC: Record<string, (ex: Exercise) => number[]> = {
  'ohm-strom': ({ circuit: c }) => [c!.U / c!.R[0]!],
  'ohm-spannung': (ex) => [givenValue(ex, 'R') * givenValue(ex, 'I')],
  'ohm-widerstand': ({ circuit: c }) => [c!.R[0]!],
  'ohm-leistung': ({ circuit: c }) => [c!.U / c!.R[0]!, c!.U ** 2 / c!.R[0]!],
  'ohm-belastbarkeit': ({ circuit: c }) => [Math.sqrt(P_MAX * c!.R[0]!), Math.sqrt(P_MAX / c!.R[0]!)],
  'ohm-kennlinie': (ex) => [ex.circuit!.R[0]!, givenValue(ex, 'U_2') / ex.circuit!.R[0]!],
  'series-ersatzwiderstand': ({ circuit: c }) => [sum(c!.R)],
  'series-strom': ({ circuit: c }) => [1, 2, 3, 4].map(() => c!.U / sum(c!.R)),
  'series-teilspannungen': ({ circuit: c }) => c!.R.map((r) => (c!.U * r) / sum(c!.R)),
  'series-spannungsteiler': ({ circuit: c }) => [(c!.U * c!.R[1]!) / sum(c!.R), c!.U / sum(c!.R)],
  'series-unbekannter-widerstand': ({ circuit: c }) => [c!.U / sum(c!.R), c!.R[2]!],
  'series-leistung': ({ circuit: c }) => {
    const I = c!.U / sum(c!.R);
    return [...c!.R.map((r) => I * I * r), c!.U * I];
  },
  'parallel-teilstroeme': ({ circuit: c }) => c!.R.map((r) => c!.U / r),
  'parallel-knotenregel': ({ circuit: c }) => [...c!.R.map((r) => c!.U / r), sum(c!.R.map((r) => c!.U / r))],
  'parallel-ersatzwiderstand': ({ circuit: c }) => [1 / sum(c!.R.map((r) => 1 / r))],
  'parallel-stromteiler': (ex) => {
    const I = givenValue(ex, 'I');
    const [R1, R2] = ex.circuit!.R as [number, number];
    return [(I * R2) / (R1 + R2), (I * R1) / (R1 + R2)];
  },
  'parallel-unbekannter-zweig': ({ circuit: c }) => [c!.U / c!.R[1]!, c!.R[1]!],
  'mixed-ersatz-a': ({ circuit: c }) => {
    const [R1, R2, R3] = c!.R as [number, number, number];
    return [(R2 * R3) / (R2 + R3), R1 + (R2 * R3) / (R2 + R3)];
  },
  'mixed-ersatz-b': ({ circuit: c }) => {
    const [R1, R2, R3] = c!.R as [number, number, number];
    return [R1 + R2, ((R1 + R2) * R3) / (R1 + R2 + R3)];
  },
  'mixed-strom': ({ circuit: c }) => {
    const [R1, R2, R3] = c!.R as [number, number, number];
    const I = c!.U / (R1 + (R2 * R3) / (R2 + R3));
    return [I, R1 * I, c!.U - R1 * I];
  },
  'mixed-teilstroeme': ({ circuit: c }) => {
    const [R1, R2, R3] = c!.R as [number, number, number];
    const I = c!.U / (R1 + (R2 * R3) / (R2 + R3));
    const U23 = c!.U - R1 * I;
    return [I, U23 / R2, U23 / R3];
  },
  'mixed-vier': ({ circuit: c }) => {
    const [R1, R2, R3, R4] = c!.R as [number, number, number, number];
    const R12 = (R1 * R2) / (R1 + R2);
    const Rg = R12 + (R3 * R4) / (R3 + R4);
    return [Rg, c!.U / Rg, (R12 * c!.U) / Rg];
  },
  'meter-bereich': (ex) => [[0.2, 2, 20, 200, 600].find((r) => givenValue(ex, 'U') <= r * 0.9995)!],
  'meter-aufloesung': (ex) => [ex.given[0]!.value / 2000],
  'meter-belastung': (ex) => {
    const U = givenValue(ex, 'U');
    const R = givenValue(ex, 'R_1');
    const Rp = 1 / (1 / R + 1 / 10e6);
    return [U / 2, (U * Rp) / (R + Rp)];
  },
  'breadboard-farbcode': (ex) => [givenOrBands(ex)],
  'breadboard-toleranz': (ex) => [givenOrBands(ex) * 0.95, givenOrBands(ex) * 1.05],
  'breadboard-strom': ({ circuit: c }) => [c!.U / sum(c!.R)],
  'led-vorwiderstand': (ex) => [
    (givenValue(ex, 'U') - givenValue(ex, 'U_\\text{F}')) / givenValue(ex, 'I_\\text{F}'),
  ],
  'led-strom': (ex) => [
    (givenValue(ex, 'U') - givenValue(ex, 'U_\\text{F}')) / givenValue(ex, 'R_\\text{V}'),
  ],
  'led-normwert': (ex) => {
    const UR = givenValue(ex, 'U') - givenValue(ex, 'U_\\text{F}');
    const R = UR / givenValue(ex, 'I_\\text{F}');
    const RN = E12_RANGE.find((r) => r >= R)!;
    return [R, RN, UR / RN];
  },
  'led-leistung': (ex) => {
    const UF = givenValue(ex, 'U_\\text{F}');
    const UR = givenValue(ex, 'U') - UF;
    const I = UR / givenValue(ex, 'R_\\text{V}');
    return [I, UR * I, UF * I];
  },
  'led-reihe': (ex) => {
    const UR = givenValue(ex, 'U') - 2 * givenValue(ex, 'U_\\text{F}');
    return [UR, UR / givenValue(ex, 'I_\\text{F}')];
  },
  'capacitor-tau': (ex) => {
    const t = givenValue(ex, 'R') * givenValue(ex, 'C');
    return [t, 5 * t];
  },
  'capacitor-ladestrom': (ex) => {
    const i0 = givenValue(ex, 'U') / givenValue(ex, 'R');
    return [i0, i0 * Math.exp(-1)];
  },
  'capacitor-spannung': (ex) => {
    const tau = givenValue(ex, 'R') * givenValue(ex, 'C');
    return [tau, givenValue(ex, 'U') * (1 - Math.exp(-givenValue(ex, 't') / tau))];
  },
  'capacitor-entladen': (ex) => {
    const tau = givenValue(ex, 'R') * givenValue(ex, 'C');
    const u = givenValue(ex, 'U_0') * Math.exp(-givenValue(ex, 't') / tau);
    return [u, u / givenValue(ex, 'R')];
  },
  'capacitor-parallel': (ex) => {
    const C = givenValue(ex, 'C_1') + givenValue(ex, 'C_2');
    return [C, C * givenValue(ex, 'R')];
  },
  'supercap-laden': (ex) => [
    givenValue(ex, 'R_\\text{V}') * givenValue(ex, 'C'),
    givenValue(ex, 'U') / givenValue(ex, 'R_\\text{V}'),
  ],
  'supercap-uc': (ex) => {
    const tau = givenValue(ex, 'R_\\text{V}') * givenValue(ex, 'C');
    const u = givenValue(ex, 'U') * (1 - Math.exp(-givenValue(ex, 't') / tau));
    return [u, (givenValue(ex, 'U') - u) / givenValue(ex, 'R_\\text{V}')];
  },
  'supercap-tau-messung': (ex) => {
    const tau = -givenValue(ex, 't') / Math.log(givenValue(ex, 'U_\\text{C}') / givenValue(ex, 'U_0'));
    return [tau, tau / givenValue(ex, 'R_\\text{E}')];
  },
  'supercap-energie': (ex) => [
    0.5 * givenValue(ex, 'C') * givenValue(ex, 'U') ** 2,
    givenValue(ex, 'C') * givenValue(ex, 'U'),
  ],
  'supercap-xc': (ex) => {
    const X = 1 / (2 * Math.PI * givenValue(ex, 'f') * givenValue(ex, 'C'));
    return [X, givenValue(ex, 'U') / X];
  },
  'supercap-ac-reihe': (ex) => {
    const Cg = 1 / (1 / givenValue(ex, 'C_1') + 1 / givenValue(ex, 'C_2'));
    const X = 1 / (2 * Math.PI * givenValue(ex, 'f') * Cg);
    return [Cg, givenValue(ex, 'U') / Math.hypot(givenValue(ex, 'R_\\text{M}'), X)];
  },
  'supercap-oszi': (ex) => {
    const tau = givenValue(ex, 'R') * givenValue(ex, 'C');
    return [tau, givenValue(ex, 'U') * (1 - Math.exp(-givenValue(ex, 't') / tau))];
  },
  'transformer-spannung': (ex) => [(givenValue(ex, 'U_1') * givenValue(ex, 'N_2')) / givenValue(ex, 'N_1')],
  'transformer-strom': (ex) => {
    const P = givenValue(ex, 'U_2') * givenValue(ex, 'I_2');
    return [P, P / givenValue(ex, 'U_1')];
  },
  'transformer-last': (ex) => {
    const n = givenValue(ex, 'N_2') / givenValue(ex, 'N_1');
    const U2 = givenValue(ex, 'U_1') * n;
    const I2 = U2 / givenValue(ex, 'R_\\text{L}');
    return [U2, I2, I2 * n];
  },
  'transformer-typenschild': (ex) => [
    givenValue(ex, 'S') / givenValue(ex, 'U_1'),
    givenValue(ex, 'S') / givenValue(ex, 'U_2'),
  ],
  'transformer-wirkungsgrad': (ex) => {
    const P2 = givenValue(ex, 'U_2') ** 2 / givenValue(ex, 'R_\\text{L}');
    return [P2, givenValue(ex, 'P_1') - P2];
  },
  'resonance-f0': (ex) => {
    const f0 = 1 / (2 * Math.PI * Math.sqrt(givenValue(ex, 'L') * givenValue(ex, 'C')));
    return [f0, 1 / f0];
  },
  'resonance-abstimmen': (ex) => [1 / ((2 * Math.PI * givenValue(ex, 'f_0')) ** 2 * givenValue(ex, 'L'))],
  'resonance-reihe': (ex) => {
    const L = givenValue(ex, 'L');
    const C = givenValue(ex, 'C');
    const I = givenValue(ex, 'U') / givenValue(ex, 'R');
    return [1 / (2 * Math.PI * Math.sqrt(L * C)), I, I * Math.sqrt(L / C)];
  },
  'resonance-energie': (ex) => {
    const W = 0.5 * givenValue(ex, 'C') * givenValue(ex, 'U_0') ** 2;
    return [W, Math.sqrt((2 * W) / givenValue(ex, 'L'))];
  },
  'resonance-grenzfall': (ex) => [
    1 / (2 * Math.PI * Math.sqrt(givenValue(ex, 'L') * givenValue(ex, 'C'))),
    2 * Math.sqrt(givenValue(ex, 'L') / givenValue(ex, 'C')),
  ],
  'supercap-ueberbrueckung': (ex) => [
    (givenValue(ex, 'C') * givenValue(ex, '\\Delta U')) / givenValue(ex, 'I'),
    2.5 / givenValue(ex, 'R_\\text{ESR}'),
  ],
  'inductor-tau': (ex) => {
    const t = givenValue(ex, 'L') / givenValue(ex, 'R');
    return [t, 5 * t];
  },
  'inductor-strom': (ex) => {
    const I = givenValue(ex, 'U') / givenValue(ex, 'R');
    const tau = givenValue(ex, 'L') / givenValue(ex, 'R');
    return [I, I * (1 - Math.exp(-givenValue(ex, 't') / tau))];
  },
  'inductor-spannung': (ex) => {
    const tau = givenValue(ex, 'L') / givenValue(ex, 'R');
    return [givenValue(ex, 'U'), givenValue(ex, 'U') * Math.exp(-givenValue(ex, 't') / tau)];
  },
  'inductor-induktion': (ex) => [
    (givenValue(ex, 'L') * givenValue(ex, '\\Delta i')) / givenValue(ex, '\\Delta t'),
  ],
  'inductor-spitze': (ex) => {
    const Rg = givenValue(ex, 'R') + givenValue(ex, 'R_\\text{E}');
    return [(givenValue(ex, 'U') / givenValue(ex, 'R')) * Rg, givenValue(ex, 'L') / Rg];
  },
  'capacitor-reihe': (ex) => {
    const [C1, C2] = [givenValue(ex, 'C_1'), givenValue(ex, 'C_2')];
    const C = 1 / (1 / C1 + 1 / C2);
    return [C, (C * givenValue(ex, 'U')) / C1];
  },
  'magnetfeld-durchflutung': (ex) => {
    const th = givenValue(ex, 'N') * givenValue(ex, 'I');
    return [th, th / givenValue(ex, 'l')];
  },
  'magnetfeld-luftspule': (ex) => {
    const H = (givenValue(ex, 'N') * givenValue(ex, 'I')) / givenValue(ex, 'l');
    return [H, 1.257e-6 * H];
  },
  'magnetfeld-kraft': (ex) => {
    const F = givenValue(ex, 'B') * givenValue(ex, 'I') * givenValue(ex, 'l');
    return [F, 2 * F];
  },
  'magnetfeld-bewegung': (ex) => {
    const u = givenValue(ex, 'B') * givenValue(ex, 'l') * givenValue(ex, 'v');
    return [u, u * givenValue(ex, 'z')];
  },
  'magnetfeld-induktionsgesetz': (ex) => {
    const u = (givenValue(ex, 'N') * givenValue(ex, '\\Delta\\Phi')) / givenValue(ex, '\\Delta t');
    return [u, 2 * u];
  },
  'parallel-leistung': ({ circuit: c }) => [
    ...c!.R.map((r) => c!.U ** 2 / r),
    sum(c!.R.map((r) => c!.U ** 2 / r)),
  ],
};

/** Was rechnet ein Schüler mit den angezeigten (gerundeten) Messwerten? Muss innerhalb der Toleranz liegen. */
const STUDENT_PATH: Record<string, (ex: Exercise) => number[]> = {
  'ohm-widerstand': (ex) => [givenValue(ex, 'U') / givenValue(ex, 'I')],
  'ohm-kennlinie': (ex) => {
    const R = givenValue(ex, 'U_1') / givenValue(ex, 'I_1');
    return [R, givenValue(ex, 'U_2') / R];
  },
  'series-unbekannter-widerstand': (ex) => {
    const I = (givenValue(ex, 'U') - givenValue(ex, 'U_3')) / (givenValue(ex, 'R_1') + givenValue(ex, 'R_2'));
    return [I, givenValue(ex, 'U_3') / I];
  },
  'parallel-unbekannter-zweig': (ex) => {
    const I2 = givenValue(ex, 'I') - givenValue(ex, 'U') / givenValue(ex, 'R_1');
    return [I2, givenValue(ex, 'U') / I2];
  },
};

/** Vorlagen, deren Spannung berechnet (nicht aus 4,5/9/12/24 V gewählt) wird */
const COMPUTED_U = new Set(['ohm-spannung', 'ohm-belastbarkeit', 'parallel-stromteiler']);
/** Vorlagen ohne Schaltung */
const NO_CIRCUIT = new Set([
  'meter-bereich',
  'meter-aufloesung',
  'meter-belastung',
  'breadboard-farbcode',
  'breadboard-toleranz',
  'led-vorwiderstand',
  'led-strom',
  'led-normwert',
  'led-leistung',
  'led-reihe',
  'capacitor-tau',
  'capacitor-ladestrom',
  'capacitor-spannung',
  'capacitor-entladen',
  'capacitor-parallel',
  'capacitor-reihe',
  'inductor-tau',
  'inductor-strom',
  'inductor-spannung',
  'inductor-induktion',
  'inductor-spitze',
  'supercap-laden',
  'supercap-uc',
  'supercap-tau-messung',
  'supercap-energie',
  'supercap-ueberbrueckung',
  'supercap-xc',
  'supercap-ac-reihe',
  'supercap-oszi',
  'transformer-spannung',
  'transformer-strom',
  'transformer-last',
  'transformer-typenschild',
  'transformer-wirkungsgrad',
  'resonance-f0',
  'resonance-abstimmen',
  'resonance-reihe',
  'resonance-energie',
  'resonance-grenzfall',
  'magnetfeld-durchflutung',
  'magnetfeld-luftspule',
  'magnetfeld-kraft',
  'magnetfeld-bewegung',
  'magnetfeld-induktionsgesetz',
]);

const templates: ExerciseTemplate[] = Object.values(CONTENT).flatMap((m) => m.exercises);

describe('Vorlagenbestand', () => {
  it.each(['ohm', 'series', 'parallel'])('Modul %s hat mindestens 5 Vorlagen mit allen Stufen 1–3', (id) => {
    const ex = CONTENT[id]!.exercises;
    expect(ex.length).toBeGreaterThanOrEqual(5);
    expect(new Set(ex.map((t) => t.level))).toEqual(new Set([1, 2, 3]));
    for (const t of ex) expect(t.moduleId).toBe(id);
  });
  it('Vorlagen-IDs sind eindeutig und haben eine analytische Gegenprobe', () => {
    const ids = templates.map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(ANALYTIC[id], id).toBeTypeOf('function');
  });
  it('Multimeter hat Aufgaben in allen Stufen 1–3', () => {
    const ex = CONTENT.meter!.exercises;
    expect(new Set(ex.map((t) => t.level))).toEqual(new Set([1, 2, 3]));
    for (const t of ex) expect(t.moduleId).toBe('meter');
  });
});

describe.each(templates.map((t) => [t.id, t] as const))('Vorlage %s', (id, tpl) => {
  it('ist deterministisch und ändert sich mit dem Seed', () => {
    const a = tpl.generate(17);
    const b = tpl.generate(17);
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
    const prompts = new Set(SEEDS.map((s) => tpl.generate(s).prompt));
    expect(prompts.size).toBeGreaterThan(5);
  });

  it('funktioniert auch losgelöst vom Objekt (kein this)', () => {
    const gen = tpl.generate;
    expect(gen(3).id).toBe(`${id}-3`);
  });

  it('erzeugt für 50 Seeds gültige, physikalisch plausible Aufgaben', () => {
    for (const seed of SEEDS) {
      const ex = tpl.generate(seed);
      const where = `${id} Seed ${seed}`;
      expect(ex.id, where).toBe(`${id}-${seed}`);
      expect(ex.seed).toBe(seed);
      expect(ex.prompt.length, where).toBeGreaterThan(20);
      expect(ex.gaps.length, where).toBeGreaterThan(0);
      expect(ex.hints.length, where).toBeGreaterThanOrEqual(2);
      expect(ex.solution.length, where).toBeGreaterThanOrEqual(2);
      expect(new Set(ex.gaps.map((g) => g.id)).size).toBe(ex.gaps.length);

      // Messtechnik-Aufgaben haben keine Schülerschaltung (Messbereiche, Belastungsfehler)
      const c = ex.circuit;
      expect(c !== undefined, where).toBe(!NO_CIRCUIT.has(id));
      if (c) {
        // Schaltung: E12-Widerstände 10 Ω … 100 kΩ, Spannung aus der Liste
        for (const r of c.R) expect(E12_RANGE, `${where}: R = ${r}`).toContain(r);
        if (COMPUTED_U.has(id)) {
          expect(c.U, where).toBeGreaterThan(0.5);
          expect(c.U, where).toBeLessThanOrEqual(24);
        } else {
          expect(SUPPLY_VOLTAGES, where).toContain(c.U);
        }

        // Grenzen der Schülerschaltung, unabhängig nachgerechnet
        const s = solveExercise(c);
        expect(Math.abs(s.Itotal), where).toBeLessThanOrEqual(I_MAX);
        c.R.forEach((_, k) => {
          expect(s.P(k + 1), `${where}: P${k + 1}`).toBeLessThanOrEqual(P_MAX * (1 + 1e-9));
          expect(Math.abs(s.I(k + 1)), where).toBeLessThanOrEqual(I_MAX);
        });
      }

      // Transformator: Netz- und Typenschildwerte (Kleinspannung ≤ 50 V, bis 250 VA), keine Schülerschaltung
      const trafo = id.startsWith('transformer-');
      for (const g of ex.gaps) {
        expect(Number.isFinite(g.expected), where).toBe(true);
        expect(g.expected, `${where}: ${g.id}`).toBeGreaterThan(0);
        // Ausnahme: Verlustleistung als kleine Differenz, Toleranz auf 1 % der Eingangsleistung bezogen
        if (g.id === 'Pv') expect(g.tolerance).toBeGreaterThanOrEqual(0.02);
        else expect(g.tolerance).toBe(0.02);
        if (trafo) {
          if (g.unit === 'A') expect(g.expected, where).toBeLessThanOrEqual(15);
          if (g.unit === 'V') expect(g.expected, where).toBeLessThanOrEqual(50);
          if (g.unit === 'W') expect(g.expected, where).toBeLessThanOrEqual(250);
        }
        // Ausnahme: Kurzschlussstrom des Superkondensators (Rechnung, keine Schülerschaltung)
        if (g.unit === 'A' && g.id !== 'Ik' && g.id !== 'theta' && !trafo)
          expect(g.expected, where).toBeLessThanOrEqual(I_MAX);
        if (g.unit === 'Ω') {
          expect(g.expected, where).toBeGreaterThanOrEqual(1);
          expect(g.expected, where).toBeLessThanOrEqual(100e3);
        }
        // Messbereiche gehen bis 600 V; Schülerschaltungen bleiben bei Kleinspannung
        if (g.unit === 'V' && !trafo) expect(g.expected, where).toBeLessThanOrEqual((c ? 24 : 600) + 1e-9);
        if (g.unit === 'W' && !g.id.startsWith('Pges') && !trafo) {
          expect(g.expected, where).toBeLessThanOrEqual(P_MAX * (1 + 1e-9));
        }
        // Anzeigeeinheit passt und lässt sinnvolle Zahlen zu (0,1 … 9999)
        const f = displayFactor(g.unit, g.displayUnit);
        const shown = g.expected / f;
        expect(shown, `${where}: ${g.id} in ${g.displayUnit ?? g.unit}`).toBeGreaterThanOrEqual(0.1);
        expect(shown, where).toBeLessThan(10000);
        // Antworten im Format der Anzeige werden als richtig erkannt
        expect(checkAnswer(g, String(shown).replace('.', ',')).status, where).toBe('correct');
        expect(checkAnswer(g, fmt(g.expected, g.unit)).status, where).toBe('correct');
      }
    }
  });

  it('Sollwerte (solveDC) stimmen mit der analytischen Formel überein (< 0,1 %)', () => {
    for (const seed of SEEDS) {
      const ex = tpl.generate(seed);
      const analytic = ANALYTIC[id]!(ex);
      expect(analytic.length).toBe(ex.gaps.length);
      ex.gaps.forEach((g, k) => {
        const a = analytic[k]!;
        expect(
          Math.abs(g.expected - a) / a,
          `${id} Seed ${seed} ${g.id}: ${g.expected} vs ${a}`,
        ).toBeLessThan(1e-3);
      });
    }
  });
});

describe.each(Object.keys(STUDENT_PATH))('Rechenweg %s', (id) => {
  it('mit gerundeten Messwerten liegt das Ergebnis sicher in der Toleranz (< 1 %)', () => {
    const tpl = templates.find((t) => t.id === id)!;
    for (const seed of SEEDS) {
      const ex = tpl.generate(seed);
      const student = STUDENT_PATH[id]!(ex);
      ex.gaps.forEach((g, k) => {
        const v = student[k]!;
        expect(Math.abs(v - g.expected) / g.expected, `${id} Seed ${seed} ${g.id}`).toBeLessThan(0.01);
      });
    }
  });
});

describe('Referenzaufgabe Reihenschaltung', () => {
  const tpl = CONTENT.series!.exercises.find((t) => t.id === 'series-strom')!;
  it('9-V-Batterie, vier Widerstände, Lücken I, I₂, I₃, I₄', () => {
    for (const seed of SEEDS.slice(0, 10)) {
      const ex = tpl.generate(seed);
      expect(ex.circuit?.kind).toBe('series');
      expect(ex.circuit?.U).toBe(9);
      expect(ex.circuit?.R.length).toBe(4);
      expect(ex.prompt).toMatch(/^Strom in der Reihenschaltung/);
      expect(ex.gaps.map((g) => g.label)).toEqual(['I', 'I_2', 'I_3', 'I_4']);
      const I = ex.gaps[0]!.expected;
      for (const g of ex.gaps) {
        expect(Math.abs(g.expected - I) / I).toBeLessThan(1e-9);
        expect(g.displayUnit).toBe('mA');
      }
      expect(ex.solution.at(-1)).toMatch(/Erkenntnis.*überall gleich/);
    }
  });
});

describe('LED: Normwert', () => {
  const tpl = CONTENT.led!.exercises.find((t) => t.id === 'led-normwert')!;
  it('der berechnete Vorwiderstand ist nie selbst ein E12-Wert (z. B. grün an 4,5 V = 120 Ω)', () => {
    for (let seed = 1; seed <= 500; seed++) {
      const ex = tpl.generate(seed);
      const [rv, rn, i] = ex.gaps.map((g) => g.expected) as [number, number, number];
      expect(rn, `Seed ${seed}`).toBeGreaterThan(rv * (1 + 1e-6));
      expect(i, `Seed ${seed}`).toBeLessThan(0.02);
    }
  });
});
