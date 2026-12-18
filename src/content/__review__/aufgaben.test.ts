/**
 * Review Phase 4 (physics-reviewer): Lösungen aller Aufgabenvorlagen unabhängig nachgerechnet.
 * Nur öffentliche API (`src/content/index.ts`), eigene Formeln statt Engine.
 */
import { describe, expect, it } from 'vitest';
import { CONTENT, checkAnswer, findTemplate } from '..';
import type { Exercise, ExerciseTemplate } from '..';

const SEEDS = [1, 42, 2026];
const templates: ExerciseTemplate[] = Object.values(CONTENT).flatMap((m) => m.exercises);

const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
const par = (R: number[]) => 1 / sum(R.map((r) => 1 / r));
const g = (ex: Exercise, sym: string): number => {
  const v = ex.given.find((x) => x.symbol === sym)?.value;
  if (v === undefined) throw new Error(`${ex.id}: ${sym} fehlt`);
  return v;
};
const gapVal = (ex: Exercise, id: string): number => {
  const v = ex.gaps.find((x) => x.id === id)?.expected;
  if (v === undefined) throw new Error(`${ex.id}: Lücke ${id} fehlt`);
  return v;
};
const rel = (a: number, b: number) => Math.abs(a - b) / Math.abs(b);

/**
 * Sollwerte aus den Angaben, so wie ein Schüler rechnet (exakt, ohne Zwischenrundung).
 * Rückgabe: Lücken-ID → Wert in SI.
 */
function studentSolution(ex: Exercise, tplId: string): Record<string, number> {
  const Rs = ex.given.filter((x) => /^R_\d$/.test(x.symbol)).map((x) => x.value);
  switch (tplId) {
    case 'ohm-strom':
      return { I: g(ex, 'U') / g(ex, 'R') };
    case 'ohm-spannung':
      return { U: g(ex, 'R') * g(ex, 'I') };
    case 'ohm-widerstand':
      return { R: g(ex, 'U') / g(ex, 'I') };
    case 'ohm-leistung': {
      const I = g(ex, 'U') / g(ex, 'R');
      return { I, P: g(ex, 'U') * I };
    }
    case 'ohm-belastbarkeit': {
      const U = Math.sqrt(g(ex, 'P_\\text{max}') * g(ex, 'R'));
      return { Umax: U, Imax: Math.sqrt(g(ex, 'P_\\text{max}') / g(ex, 'R')) };
    }
    case 'ohm-kennlinie': {
      const R = g(ex, 'U_1') / g(ex, 'I_1');
      return { R, I2: g(ex, 'U_2') / R };
    }
    case 'series-ersatzwiderstand':
      return { Rges: sum(Rs) };
    case 'series-strom': {
      const I = g(ex, 'U') / sum(Rs);
      return { I, I2: I, I3: I, I4: I };
    }
    case 'series-teilspannungen': {
      const I = g(ex, 'U') / sum(Rs);
      return Object.fromEntries(Rs.map((r, k) => [`U${k + 1}`, r * I]));
    }
    case 'series-spannungsteiler': {
      const [R1 = 0, R2 = 0] = Rs;
      return { U2: (g(ex, 'U') * R2) / (R1 + R2), I: g(ex, 'U') / (R1 + R2) };
    }
    case 'series-unbekannter-widerstand': {
      const I = (g(ex, 'U') - g(ex, 'U_3')) / (g(ex, 'R_1') + g(ex, 'R_2'));
      return { I, R3: g(ex, 'U_3') / I };
    }
    case 'series-leistung': {
      const I = g(ex, 'U') / sum(Rs);
      const P = Rs.map((r) => I * I * r);
      return { P1: P[0]!, P2: P[1]!, P3: P[2]!, Pges: g(ex, 'U') * I };
    }
    case 'parallel-teilstroeme':
      return Object.fromEntries(Rs.map((r, k) => [`I${k + 1}`, g(ex, 'U') / r]));
    case 'parallel-knotenregel': {
      const I = Rs.map((r) => g(ex, 'U') / r);
      return { ...Object.fromEntries(I.map((x, k) => [`I${k + 1}`, x])), I: sum(I) };
    }
    case 'parallel-ersatzwiderstand':
      return { Rges: par(Rs) };
    case 'parallel-stromteiler': {
      const [R1 = 0, R2 = 0] = Rs;
      const I = g(ex, 'I');
      return { I1: (I * R2) / (R1 + R2), I2: (I * R1) / (R1 + R2) };
    }
    case 'parallel-unbekannter-zweig': {
      const I2 = g(ex, 'I') - g(ex, 'U') / g(ex, 'R_1');
      return { I2, R2: g(ex, 'U') / I2 };
    }
    case 'parallel-leistung': {
      const P = Rs.map((r) => g(ex, 'U') ** 2 / r);
      return { P1: P[0]!, P2: P[1]!, Pges: sum(P) };
    }
    case 'meter-bereich': {
      // kleinster Bereich, in dem 1999 Digits den Wert noch fassen
      const U = g(ex, 'U');
      return { range: [0.2, 2, 20, 200, 600].find((r) => U <= r * 0.9995) ?? 600 };
    }
    case 'meter-aufloesung':
      return { step: ex.given[0]!.value / 2000 };
    case 'meter-belastung': {
      const U = g(ex, 'U');
      const R2p = par([g(ex, 'R_2'), g(ex, 'R_\\text{i}')]);
      return { U2: U / 2, U2m: (U * R2p) / (g(ex, 'R_1') + R2p) };
    }
    case 'breadboard-farbcode':
      return { R: fromBands(ex.prompt)[0]! };
    case 'breadboard-toleranz': {
      const R = fromBands(ex.prompt)[0]!;
      return { Rmin: R * 0.95, Rmax: R * 1.05 };
    }
    case 'breadboard-strom': {
      const U = Number(/mit ([\d,]+)\sV/.exec(ex.prompt)![1]!.replace(',', '.'));
      return { I: U / sum(fromBands(ex.prompt)) };
    }
    case 'led-vorwiderstand':
      return { RV: (g(ex, 'U') - g(ex, 'U_\\text{F}')) / g(ex, 'I_\\text{F}') };
    case 'led-strom':
      return { I: (g(ex, 'U') - g(ex, 'U_\\text{F}')) / g(ex, 'R_\\text{V}') };
    case 'led-normwert': {
      const UR = g(ex, 'U') - g(ex, 'U_\\text{F}');
      const RV = UR / g(ex, 'I_\\text{F}');
      // nächstgrößerer E12-Wert, unabhängig vom Generator
      const dec = 10 ** Math.floor(Math.log10(RV));
      const E12 = [10, 12, 15, 18, 22, 27, 33, 39, 47, 56, 68, 82, 100];
      const RN = (E12.find((e) => (e / 10) * dec >= RV - 1e-9)! / 10) * dec;
      return { RV, RN, I: UR / RN };
    }
    case 'led-leistung': {
      const UF = g(ex, 'U_\\text{F}');
      const UR = g(ex, 'U') - UF;
      const I = UR / g(ex, 'R_\\text{V}');
      return { I, PR: UR * I, PLED: UF * I };
    }
    case 'led-reihe': {
      const UR = g(ex, 'U') - 2 * g(ex, 'U_\\text{F}');
      return { UR, RV: UR / g(ex, 'I_\\text{F}') };
    }
    case 'capacitor-tau': {
      const t = g(ex, 'R') * g(ex, 'C');
      return { tau: t, t5: 5 * t };
    }
    case 'capacitor-ladestrom': {
      const i0 = g(ex, 'U') / g(ex, 'R');
      return { i0, i1: i0 / Math.E };
    }
    case 'capacitor-spannung': {
      const tau = g(ex, 'R') * g(ex, 'C');
      return { tau, uc: g(ex, 'U') * (1 - Math.exp(-g(ex, 't') / tau)) };
    }
    case 'capacitor-entladen': {
      const uc = g(ex, 'U_0') * Math.exp(-g(ex, 't') / (g(ex, 'R') * g(ex, 'C')));
      return { uc, i: uc / g(ex, 'R') };
    }
    case 'capacitor-parallel': {
      const Cg = g(ex, 'C_1') + g(ex, 'C_2');
      return { Cg, tau: g(ex, 'R') * Cg };
    }
    case 'capacitor-reihe': {
      const Cg = (g(ex, 'C_1') * g(ex, 'C_2')) / (g(ex, 'C_1') + g(ex, 'C_2'));
      return { Cg, U1: (Cg * g(ex, 'U')) / g(ex, 'C_1') };
    }
    case 'mixed-ersatz-a': {
      const R23 = par([g(ex, 'R_2'), g(ex, 'R_3')]);
      return { R23, Rges: g(ex, 'R_1') + R23 };
    }
    case 'mixed-ersatz-b': {
      const R12 = g(ex, 'R_1') + g(ex, 'R_2');
      return { R12, Rges: par([R12, g(ex, 'R_3')]) };
    }
    case 'mixed-strom':
    case 'mixed-teilstroeme': {
      const I = g(ex, 'U') / (g(ex, 'R_1') + par([g(ex, 'R_2'), g(ex, 'R_3')]));
      const U23 = par([g(ex, 'R_2'), g(ex, 'R_3')]) * I;
      return tplId === 'mixed-strom'
        ? { I, U1: g(ex, 'R_1') * I, U23 }
        : { I, I2: U23 / g(ex, 'R_2'), I3: U23 / g(ex, 'R_3') };
    }
    case 'mixed-vier': {
      const R12 = par([g(ex, 'R_1'), g(ex, 'R_2')]);
      const Rges = R12 + par([g(ex, 'R_3'), g(ex, 'R_4')]);
      const I = g(ex, 'U') / Rges;
      return { Rges, I, U12: R12 * I };
    }
    case 'inductor-tau': {
      const tau = g(ex, 'L') / g(ex, 'R');
      return { tau, t5: 5 * tau };
    }
    case 'inductor-strom': {
      const I = g(ex, 'U') / g(ex, 'R');
      return { I, i: I * (1 - Math.exp((-g(ex, 't') * g(ex, 'R')) / g(ex, 'L'))) };
    }
    case 'inductor-spannung':
      return { u0: g(ex, 'U'), uL: g(ex, 'U') * Math.exp((-g(ex, 't') * g(ex, 'R')) / g(ex, 'L')) };
    case 'inductor-induktion':
      return { u: (g(ex, 'L') * g(ex, '\\Delta i')) / g(ex, '\\Delta t') };
    case 'inductor-spitze': {
      const Rg = g(ex, 'R') + g(ex, 'R_\\text{E}');
      return { peak: (g(ex, 'U') / g(ex, 'R')) * Rg, tau: g(ex, 'L') / Rg };
    }
    case 'supercap-laden':
      return { tau: g(ex, 'R_\\text{V}') * g(ex, 'C'), I0: g(ex, 'U') / g(ex, 'R_\\text{V}') };
    case 'supercap-uc': {
      const u = g(ex, 'U') * (1 - Math.exp(-g(ex, 't') / (g(ex, 'R_\\text{V}') * g(ex, 'C'))));
      return { uc: u, i: (g(ex, 'U') - u) / g(ex, 'R_\\text{V}') };
    }
    case 'supercap-tau-messung': {
      const tau = -g(ex, 't') / Math.log(g(ex, 'U_\\text{C}') / g(ex, 'U_0'));
      return { tau, C: tau / g(ex, 'R_\\text{E}') };
    }
    case 'supercap-energie':
      return { E: 0.5 * g(ex, 'C') * g(ex, 'U') ** 2, Q: g(ex, 'C') * g(ex, 'U') };
    case 'supercap-xc': {
      const X = 1 / (2 * Math.PI * g(ex, 'f') * g(ex, 'C'));
      return { X, I: g(ex, 'U') / X };
    }
    case 'supercap-ac-reihe': {
      const Cg = 1 / (1 / g(ex, 'C_1') + 1 / g(ex, 'C_2'));
      const X = 1 / (2 * Math.PI * g(ex, 'f') * Cg);
      return { Cg, I: g(ex, 'U') / Math.hypot(g(ex, 'R_\\text{M}'), X) };
    }
    case 'supercap-oszi': {
      const tau = g(ex, 'R') * g(ex, 'C');
      return { tau, u: g(ex, 'U') * (1 - Math.exp(-g(ex, 't') / tau)) };
    }
    case 'transformer-spannung':
      return { U2: g(ex, 'U_1') / (g(ex, 'N_1') / g(ex, 'N_2')) };
    case 'transformer-strom': {
      const P = g(ex, 'U_2') * g(ex, 'I_2');
      return { P, I1: P / g(ex, 'U_1') };
    }
    case 'transformer-last': {
      const u = g(ex, 'N_1') / g(ex, 'N_2');
      const U2 = g(ex, 'U_1') / u;
      const I2 = U2 / g(ex, 'R_\\text{L}');
      return { U2, I2, I1: I2 / u };
    }
    case 'transformer-typenschild':
      return { I1: g(ex, 'S') / g(ex, 'U_1'), I2: g(ex, 'S') / g(ex, 'U_2') };
    case 'transformer-wirkungsgrad': {
      const P2 = g(ex, 'U_2') ** 2 / g(ex, 'R_\\text{L}');
      return { P2, Pv: g(ex, 'P_1') - P2 };
    }
    // Schwingkreis: eigener Weg über ω₀ = 1/√(LC) und X_C
    case 'resonance-f0': {
      const w0 = 1 / Math.sqrt(g(ex, 'L') * g(ex, 'C'));
      return { f0: w0 / (2 * Math.PI), T0: (2 * Math.PI) / w0 };
    }
    case 'resonance-abstimmen':
      return { C: 1 / (4 * Math.PI ** 2 * g(ex, 'f_0') ** 2 * g(ex, 'L')) };
    case 'resonance-reihe': {
      const f0 = 1 / (2 * Math.PI * Math.sqrt(g(ex, 'L') * g(ex, 'C')));
      const I = g(ex, 'U') / g(ex, 'R');
      return { f0, I, UC: I / (2 * Math.PI * f0 * g(ex, 'C')) };
    }
    case 'resonance-energie':
      return {
        W: (g(ex, 'C') * g(ex, 'U_0') ** 2) / 2,
        imax: g(ex, 'U_0') * Math.sqrt(g(ex, 'C') / g(ex, 'L')),
      };
    case 'resonance-grenzfall':
      return {
        f0: 1 / (2 * Math.PI * Math.sqrt(g(ex, 'L') * g(ex, 'C'))),
        Rc: Math.sqrt((4 * g(ex, 'L')) / g(ex, 'C')),
      };
    case 'supercap-ueberbrueckung':
      return { t: (g(ex, 'C') * g(ex, '\\Delta U')) / g(ex, 'I'), Ik: 2.5 / g(ex, 'R_\\text{ESR}') };
    // Magnetfeld: eigener Weg über Θ, H und die Grundformeln
    case 'magnetfeld-durchflutung':
      return { theta: g(ex, 'I') * g(ex, 'N'), H: (g(ex, 'I') * g(ex, 'N')) / g(ex, 'l') };
    case 'magnetfeld-luftspule': {
      const H = (g(ex, 'I') * g(ex, 'N')) / g(ex, 'l');
      return { H, B: 4e-7 * Math.PI * H };
    }
    case 'magnetfeld-kraft':
      return { F: g(ex, 'B') * g(ex, 'I') * g(ex, 'l'), F2: 2 * g(ex, 'B') * g(ex, 'I') * g(ex, 'l') };
    case 'magnetfeld-bewegung':
      return {
        u1: g(ex, 'B') * g(ex, 'l') * g(ex, 'v'),
        uz: g(ex, 'B') * g(ex, 'l') * g(ex, 'v') * g(ex, 'z'),
      };
    case 'magnetfeld-induktionsgesetz': {
      const u = (g(ex, 'N') * g(ex, '\\Delta\\Phi')) / g(ex, '\\Delta t');
      return { u, u2: 2 * u };
    }
    default:
      throw new Error(`Vorlage ${tplId} hat keine Referenzlösung`);
  }
}

/** Farbringe aus dem Aufgabentext lesen, wie es ein Schüler tut (4 Ringe, CEI EN 60062) */
const COLORS = ['schwarz', 'braun', 'rot', 'orange', 'gelb', 'grün', 'blau', 'violett', 'grau', 'weiß'];
function fromBands(prompt: string): number[] {
  return [...prompt.matchAll(/\*\*([^*]+)\*\*/g)].map((m) => {
    const [a, b, mult] = m[1]!.split(' – ');
    const e = mult === 'gold' ? -1 : mult === 'silber' ? -2 : COLORS.indexOf(mult!);
    return (10 * COLORS.indexOf(a!) + COLORS.indexOf(b!)) * 10 ** e;
  });
}

describe('Aufgabenvorlagen: Lösungen nachgerechnet (3 Seeds je Vorlage)', () => {
  it('alle 68 Vorlagen haben eine Referenzlösung', () => {
    expect(templates.map((t) => t.id).sort()).toHaveLength(68);
  });

  for (const tpl of templates) {
    for (const seed of SEEDS) {
      it(`${tpl.id} seed ${seed}`, () => {
        const ex = tpl.generate(seed);
        expect(ex.id).toBe(`${tpl.id}-${seed}`);
        expect(findTemplate(tpl.id)).toBe(tpl);
        // Determinismus
        expect(tpl.generate(seed)).toEqual(ex);
        const ref = studentSolution(ex, tpl.id);
        expect(Object.keys(ref).sort()).toEqual(ex.gaps.map((x) => x.id).sort());
        for (const gp of ex.gaps) {
          // Ausnahme: Verlustleistung als kleine Differenz, Toleranz auf 1 % der Eingangsleistung bezogen
          if (gp.id === 'Pv') expect(gp.tolerance).toBeGreaterThanOrEqual(0.02);
          else expect(gp.tolerance).toBe(0.02);
          // aus gerundeten Messwerten (3–4 Stellen) höchstens 0,5 % Abweichung, sonst exakt
          expect(rel(ref[gp.id]!, gp.expected), `${ex.id}/${gp.id}`).toBeLessThan(5e-3);
          // Eingabe des Schülers in der Anzeigeeinheit mit 3 signifikanten Stellen → richtig
          const shown = Number(ref[gp.id]!.toPrecision(3));
          expect(
            checkAnswer(gp, String(shown).replace('.', ',') + ' ' + gp.unit).status,
            `${ex.id}/${gp.id}`,
          ).toBe('correct');
        }
      });
    }
  }
});

/** Leistung je Widerstand der gemischten Grundschaltungen, von Hand hergeleitet */
function mixedPower(t: string, U: number, R: number[]): number[] {
  const [R1, R2, R3, R4] = R as [number, number, number, number];
  if (t === 'r1-r23') {
    const I = U / (R1 + par([R2, R3]));
    const U23 = U - I * R1;
    return [I * I * R1, U23 ** 2 / R2, U23 ** 2 / R3];
  }
  if (t === 'r12-r3') {
    const I12 = U / (R1 + R2);
    return [I12 * I12 * R1, I12 * I12 * R2, U ** 2 / R3];
  }
  const R12 = par([R1, R2]);
  const I = U / (R12 + par([R3, R4]));
  const U12 = I * R12;
  const U34 = U - U12;
  return [U12 ** 2 / R1, U12 ** 2 / R2, U34 ** 2 / R3, U34 ** 2 / R4];
}

/** Farbcode-Aufgaben brauchen keine Schaltung */
const NO_CIRCUIT_BB = new Set(['breadboard-farbcode', 'breadboard-toleranz']);

describe('Aufgabenvorlagen: Plausibilität', () => {
  it('Schaltung passt zu den Angaben, Widerstände sind E12, ≤ 0,25 W je Widerstand', () => {
    const E12 = [10, 12, 15, 18, 22, 27, 33, 39, 47, 56, 68, 82];
    const isE12 = (r: number) => {
      const m = r / 10 ** Math.floor(Math.log10(r));
      return E12.some((e) => Math.abs(e / 10 - m) < 1e-9);
    };
    for (const tpl of templates) {
      for (let seed = 1; seed <= 60; seed++) {
        const ex = tpl.generate(seed);
        const c = ex.circuit;
        // Messtechnik-Aufgaben (Bereich, Auflösung, Belastungsfehler) und LED-Aufgaben kommen ohne Schaltung aus
        const noCircuit =
          tpl.moduleId === 'meter' ||
          tpl.moduleId === 'led' ||
          tpl.moduleId === 'capacitor' ||
          tpl.moduleId === 'inductor' ||
          tpl.moduleId === 'supercap' ||
          tpl.moduleId === 'transformer' ||
          tpl.moduleId === 'resonance' ||
          tpl.moduleId === 'magnetfeld' ||
          NO_CIRCUIT_BB.has(tpl.id);
        expect(c !== undefined, ex.id).toBe(!noCircuit);
        if (!c) continue;
        for (const r of c.R) expect(isE12(r), `${ex.id}: ${r}`).toBe(true);
        for (const gv of ex.given.filter((x) => /^R(_\d)?$/.test(x.symbol))) {
          const k = gv.symbol === 'R' ? 0 : Number(gv.symbol.slice(2)) - 1;
          expect(c.R[k], ex.id).toBe(gv.value);
        }
        // Leistung je Widerstand unabhängig berechnen
        const P =
          c.kind === 'mixed'
            ? mixedPower(c.topology!, c.U, c.R)
            : c.kind === 'series'
              ? c.R.map((r) => (c.U / sum(c.R)) ** 2 * r)
              : c.R.map((r) => c.U ** 2 / r);
        for (const p of P) expect(p, ex.id).toBeLessThanOrEqual(0.25 * (1 + 1e-9));
        expect(c.U, ex.id).toBeLessThanOrEqual(24 + 1e-9);
      }
    }
  });

  it('Schüler mit Zwischenrundung auf 3 Stellen bleibt in ±2 % (Seeds 1…300)', () => {
    const r3 = (x: number) => Number(x.toPrecision(3));
    let worst = { id: '', err: 0 };
    for (const id of ['parallel-unbekannter-zweig', 'series-unbekannter-widerstand', 'ohm-kennlinie']) {
      const tpl = findTemplate(id)!;
      for (let seed = 1; seed <= 300; seed++) {
        const ex = tpl.generate(seed);
        let out: Record<string, number>;
        if (id === 'parallel-unbekannter-zweig') {
          const I1 = r3(g(ex, 'U') / g(ex, 'R_1'));
          const I2 = r3(g(ex, 'I') - I1);
          out = { I2, R2: g(ex, 'U') / I2 };
        } else if (id === 'series-unbekannter-widerstand') {
          const I = r3((g(ex, 'U') - g(ex, 'U_3')) / (g(ex, 'R_1') + g(ex, 'R_2')));
          out = { I, R3: g(ex, 'U_3') / I };
        } else {
          const R = r3(g(ex, 'U_1') / g(ex, 'I_1'));
          out = { R, I2: g(ex, 'U_2') / R };
        }
        for (const [k, v] of Object.entries(out)) {
          const e = rel(v, gapVal(ex, k));
          if (e > worst.err) worst = { id: `${ex.id}/${k}`, err: e };
        }
      }
    }
    expect(worst.err, worst.id).toBeLessThan(0.02);
  });
});

describe('Review Phase 5 (Kondensator): Schülerweg mit den Tabellenwerten aus dem Hinweis', () => {
  // Hinweis der Übung „Entladen“: nach 1 τ 36,8 %, nach 2 τ 13,5 %, nach 3 τ 5,0 %
  const REST = { 1: 0.368, 2: 0.135, 3: 0.05 } as Record<number, number>;
  it('capacitor-entladen: 2000 Seeds liegen innerhalb ±2 %', () => {
    const tpl = findTemplate('capacitor-entladen')!;
    for (let seed = 1; seed <= 2000; seed++) {
      const ex = tpl.generate(seed);
      const n = Math.round(g(ex, 't') / (g(ex, 'R') * g(ex, 'C')));
      const uc = g(ex, 'U_0') * REST[n]!;
      expect(rel(uc, gapVal(ex, 'uc')), `Seed ${seed}`).toBeLessThan(0.02);
      expect(rel(uc / g(ex, 'R'), gapVal(ex, 'i')), `Seed ${seed}`).toBeLessThan(0.02);
    }
  });
});

describe('Review Phase 5 (Spule): Schülerweg mit den Tabellenwerten aus dem Hinweis', () => {
  // Hinweise: Strom nach 1/2/3 τ 63/86/95 %, Spannung 36,8/13,5/5,0 % von U
  const RISE = { 1: 0.63, 2: 0.86, 3: 0.95 } as Record<number, number>;
  const REST = { 1: 0.368, 2: 0.135, 3: 0.05 } as Record<number, number>;
  const nOf = (ex: ReturnType<NonNullable<ReturnType<typeof findTemplate>>['generate']>) =>
    Math.round((g(ex, 't') * g(ex, 'R')) / g(ex, 'L'));
  it('inductor-strom: 2000 Seeds liegen innerhalb ±2 %', () => {
    const tpl = findTemplate('inductor-strom')!;
    for (let seed = 1; seed <= 2000; seed++) {
      const ex = tpl.generate(seed);
      const i = (g(ex, 'U') / g(ex, 'R')) * RISE[nOf(ex)]!;
      expect(rel(i, gapVal(ex, 'i')), `Seed ${seed}`).toBeLessThan(0.02);
    }
  });
  it('inductor-spannung: 2000 Seeds liegen innerhalb ±2 %', () => {
    const tpl = findTemplate('inductor-spannung')!;
    for (let seed = 1; seed <= 2000; seed++) {
      const ex = tpl.generate(seed);
      const uL = g(ex, 'U') * REST[nOf(ex)]!;
      expect(rel(uL, gapVal(ex, 'uL')), `Seed ${seed}`).toBeLessThan(0.02);
    }
  });
});

describe('Review Phase 5 (Gemischt): Schülerweg mit dreistelliger Zwischenrundung', () => {
  const r3 = (x: number) => Number(x.toPrecision(3));
  const path = (ex: Exercise, id: string): Record<string, number> => {
    const R = (k: number) => g(ex, `R_${k}`);
    switch (id) {
      case 'mixed-ersatz-a': {
        const R23 = r3(par([R(2), R(3)]));
        return { R23, Rges: r3(R(1) + R23) };
      }
      case 'mixed-ersatz-b': {
        const R12 = r3(R(1) + R(2));
        return { R12, Rges: r3(par([R12, R(3)])) };
      }
      case 'mixed-strom':
      case 'mixed-teilstroeme': {
        const R23 = r3(par([R(2), R(3)]));
        const I = r3(g(ex, 'U') / r3(R(1) + R23));
        const U23 = r3(R23 * I);
        return id === 'mixed-strom'
          ? { I, U1: r3(R(1) * I), U23 }
          : { I, I2: r3(U23 / R(2)), I3: r3(U23 / R(3)) };
      }
      default: {
        const R12 = r3(par([R(1), R(2)]));
        const Rges = r3(R12 + r3(par([R(3), R(4)])));
        const I = r3(g(ex, 'U') / Rges);
        return { Rges, I, U12: r3(R12 * I) };
      }
    }
  };
  for (const id of ['mixed-ersatz-a', 'mixed-ersatz-b', 'mixed-strom', 'mixed-teilstroeme', 'mixed-vier']) {
    it(`${id}: 2000 Seeds liegen innerhalb ±2 %`, () => {
      const tpl = findTemplate(id)!;
      for (let seed = 1; seed <= 2000; seed++) {
        const ex = tpl.generate(seed);
        for (const [gid, v] of Object.entries(path(ex, id))) {
          expect(rel(v, gapVal(ex, gid)), `Seed ${seed}, ${gid}`).toBeLessThan(0.02);
        }
      }
    });
  }
});
