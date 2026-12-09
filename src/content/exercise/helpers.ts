/** Bausteine für Aufgabenvorlagen: Schaltung aufbauen, mit der Engine lösen, Werte als KaTeX formatieren. */
import { formatQuantity, GROUND, mixedNetwork, networkComponents, solveDC } from '../../engine';
import type { Circuit, Component, Solution } from '../../engine';
import type { BaseUnit, ExerciseCircuit, Gap, GivenValue } from '../types';
import { DEFAULT_TOLERANCE } from './check';

/** Spannungen der Schülerschaltungen (Flachbatterie, 9-V-Block, Netzgerät) */
export const SUPPLY_VOLTAGES: readonly number[] = [4.5, 9, 12, 24];
/** Widerstandsbereich der Aufgaben */
export const R_MIN = 10;
export const R_MAX = 100e3;
/** Belastbarkeit der Schüler-Widerstände */
export const P_MAX = 0.25;
/** Höchststrom in Schülerschaltungen */
export const I_MAX = 1;

/**
 * Netzliste zu einer Aufgabenschaltung.
 * Quelle `U1` zwischen `n1` und Masse. Widerstände heißen `R1`, `R2`, …
 * - ohm/parallel: alle Ri zwischen `n1` und Masse
 * - series: R1 n1→n2, R2 n2→n3, …, Rn → Masse
 * - mixed: Netz aus `mixedNetwork(topology, R)` zwischen `n1` und Masse, innere Knoten `k1`, `k2`, …
 * Mit `currentSource` speist statt der Spannungsquelle eine Stromquelle `I1` den Knoten n1.
 */
export function buildCircuit(spec: ExerciseCircuit, currentSource?: number): Circuit {
  const components: Component[] = [];
  if (currentSource !== undefined) {
    components.push({ kind: 'isource', id: 'I1', from: GROUND, to: 'n1', I: currentSource });
  } else {
    components.push({ kind: 'vsource', id: 'U1', pos: 'n1', neg: GROUND, U: spec.U });
  }
  if (spec.kind === 'mixed') {
    components.push(...networkComponents(mixedNetwork(spec.topology ?? 'r1-r23', spec.R), 'n1', GROUND, 'k'));
    return { id: 'exercise-mixed', components };
  }
  spec.R.forEach((r, k) => {
    const id = `R${k + 1}`;
    if (spec.kind === 'series') {
      const b = k === spec.R.length - 1 ? GROUND : `n${k + 2}`;
      components.push({ kind: 'resistor', id, a: `n${k + 1}`, b, R: r });
    } else {
      components.push({ kind: 'resistor', id, a: 'n1', b: GROUND, R: r });
    }
  });
  return { id: `exercise-${spec.kind}`, components };
}

/** Gelöste Aufgabenschaltung mit bequemen Zugriffen (alles aus `solveDC`) */
export interface Solved {
  solution: Solution;
  /** Strom durch Ri (i ab 1) */
  I(i: number): number;
  /** Spannung an Ri (i ab 1) */
  U(i: number): number;
  /** Leistung in Ri (i ab 1) */
  P(i: number): number;
  /** Gesamtstrom aus der Quelle */
  Itotal: number;
  /** Klemmenspannung an n1 */
  Utotal: number;
  /** Ersatzwiderstand = U / I der Quelle */
  Rtotal: number;
  /** Gesamtleistung aller Widerstände */
  Ptotal: number;
}

export function solveExercise(spec: ExerciseCircuit, currentSource?: number): Solved {
  const c = buildCircuit(spec, currentSource);
  const s = solveDC(c);
  if (!s.ok) throw new Error('Aufgabenschaltung nicht lösbar');
  const node = (n: string): number => (n === GROUND ? 0 : (s.nodeVoltages.get(n) ?? NaN));
  const res = (i: number) => {
    const r = c.components.find((x) => x.id === `R${i}`);
    if (r === undefined || r.kind !== 'resistor') throw new Error(`R${i} fehlt`);
    return r;
  };
  const I = (i: number): number => s.branchCurrents.get(`R${i}`) ?? NaN;
  const U = (i: number): number => {
    const r = res(i);
    return node(r.a) - node(r.b);
  };
  const P = (i: number): number => s.power.get(`R${i}`) ?? NaN;
  const Itotal = currentSource !== undefined ? currentSource : (s.branchCurrents.get('U1') ?? NaN);
  const Utotal = node('n1');
  let Ptotal = 0;
  for (let i = 1; i <= spec.R.length; i++) Ptotal += P(i);
  return { solution: s, I, U, P, Itotal, Utotal, Rtotal: Utotal / Itotal, Ptotal };
}

/** true, wenn kein Widerstand mehr als P_MAX umsetzt und der Strom ≤ I_MAX bleibt */
export function withinStudentLimits(s: Solved, count: number): boolean {
  if (!(Math.abs(s.Itotal) <= I_MAX)) return false;
  for (let i = 1; i <= count; i++) {
    if (!(s.P(i) <= P_MAX * (1 + 1e-9)) || !(Math.abs(s.I(i)) <= I_MAX)) return false;
  }
  return true;
}

/** Wert auf 4 signifikante Stellen (Multimeter-Anzeige mit bis zu 1999 Digits) */
export function round4(value: number): number {
  return Number(value.toPrecision(4));
}

/** Wert auf 3 signifikante Stellen (so wie er angezeigt bzw. „gemessen“ wird) */
export function round3(value: number): number {
  return Number(value.toPrecision(3));
}

const TEX_UNIT: Readonly<Record<string, string>> = { Ω: '\\Omega', µ: '\\mu ' };

/**
 * Größe als KaTeX, deutsch formatiert: tex(4700, 'Ω') === '4{,}7\\,\\mathrm{k\\Omega}'
 */
export function tex(value: number, unit: string, digits = 3): string {
  // ohne Einheit kein Präfix: 0,145 bleibt 0,145 (nicht „145 m“, das wäre Meter)
  if (unit === '') return String(Number(value.toPrecision(digits))).replace('.', '{,}');
  const s = formatQuantity(value, unit, { digits });
  const [num = '', u = ''] = s.split(' ');
  const n = num.replace(',', '{,}');
  if (u === '') return n;
  const texUnit = [...u].map((ch) => TEX_UNIT[ch] ?? ch).join('');
  return `${n}\\,\\mathrm{${texUnit}}`;
}

/** Größe als Fließtext („4,7 kΩ“) */
export function fmt(value: number, unit: string, digits = 3): string {
  return formatQuantity(value, unit, { digits });
}

/** Passende Anzeigeeinheit für eine Lücke: 0,0191 A → 'mA', 4700 Ω → 'kΩ', 9 V → 'V' */
export function displayUnitFor(value: number, unit: BaseUnit): string {
  const s = formatQuantity(value, unit);
  return s.split(' ')[1] ?? unit;
}

export function gap(id: string, label: string, unit: BaseUnit, expected: number, displayUnit?: string): Gap {
  const du = displayUnit ?? displayUnitFor(expected, unit);
  const g: Gap = { id, label, unit, expected, tolerance: DEFAULT_TOLERANCE };
  if (du !== unit) g.displayUnit = du;
  return g;
}

export function given(symbol: string, value: number, unit: BaseUnit | '', digits?: number): GivenValue {
  return digits === undefined ? { symbol, value, unit } : { symbol, value, unit, digits };
}

/** KaTeX-Index: idx('R', 2) === 'R_2' */
export const idx = (sym: string, i: number | string): string =>
  `${sym}_${typeof i === 'number' ? i : `\\text{${i}}`}`;

/** Unicode-Index für Fließtext: sub(2) === '₂' */
export function sub(i: number): string {
  return String(i)
    .split('')
    .map((d) => '₀₁₂₃₄₅₆₇₈₉'[Number(d)] ?? d)
    .join('');
}
