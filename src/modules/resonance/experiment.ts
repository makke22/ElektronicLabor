/**
 * Versuch Schwingkreis.
 * Freie Schwingung: exakte Lösung `rlcFree` (Tests in engine/analytic/rlc.test.ts zeigen, dass
 * solveTransient dasselbe liefert; der Kriechfall wäre für die Zeitrechnung sehr steif).
 * Resonanzkurven: `solveAC` an der Netzliste der Szene, Frequenz für Frequenz.
 */
import { lcScene, resonanceScene, type ResonanceKind, type SwingMode } from '../../circuit-view';
import type { Scene } from '../../circuit-view';
import {
  cabs,
  criticalResistance,
  dampingOf,
  resonanceFrequency,
  rlcFree,
  solveAC,
  type Damping,
  type Solution,
} from '../../engine';

/** Induktivitäten in H und Kapazitäten in F zur Auswahl */
export const L_CHOICES: readonly number[] = [0.1, 0.22, 0.47, 1];
export const C_CHOICES: readonly number[] = [1e-6, 2.2e-6, 4.7e-6, 10e-6, 22e-6, 47e-6, 100e-6];
/** Dämpfungswiderstände in Ω (0 = ohne Widerstand) */
export const R_CHOICES: readonly number[] = [0, 10, 22, 47, 100, 220, 470, 1000];
/** Parallelwiderstände R_p in Ω für den Parallelschwingkreis, nach steigender Dämpfung (0 = kein R_p) */
export const RP_CHOICES: readonly number[] = [0, 10000, 4700, 2200, 1000, 470, 220];

/** Stützstellen der freien Schwingung: 4 Perioden mit je 100 Punkten */
export const PERIODS = 4;
export const PER_PERIOD = 100;
export const STEPS = PERIODS * PER_PERIOD;

/** Art der freien Schwingung als Text */
export const DAMPING_TEXT: Readonly<Record<Damping, string>> = {
  undamped: 'ungedämpft (ohne Widerstand)',
  underdamped: 'gedämpfte Schwingung',
  critical: 'aperiodischer Grenzfall',
  overdamped: 'Kriechfall: keine Schwingung',
};

export interface FreeParams {
  U0: number;
  R: number;
  L: number;
  C: number;
}

export interface FreeRun {
  f0: number;
  /** Periodendauer der ungedämpften Schwingung T₀ = 1/f₀ */
  T0: number;
  damping: Damping;
  /** Widerstand des aperiodischen Grenzfalls */
  Rc: number;
  t: number[];
  uC: number[];
  i: number[];
  /** Energie im Kondensator, in der Spule und schon im Widerstand in Wärme umgesetzt (J) */
  WC: number[];
  WL: number[];
  WR: number[];
  /** Anfangsenergie ½·C·U0² */
  W0: number;
}

const clean = (v: number, eps: number) => (Math.abs(v) < eps ? 0 : v);

export function freeRun({ U0, R, L, C }: FreeParams): FreeRun {
  const f0 = resonanceFrequency(L, C);
  const T0 = 1 / f0;
  const W0 = 0.5 * C * U0 * U0;
  const t: number[] = [];
  const uC: number[] = [];
  const i: number[] = [];
  const WC: number[] = [];
  const WL: number[] = [];
  const WR: number[] = [];
  const iEps = 1e-9;
  for (let k = 0; k <= STEPS; k++) {
    const tk = (k / PER_PERIOD) * T0;
    const s = rlcFree(U0, R, L, C, tk);
    const u = clean(s.uC, 1e-9);
    const ik = clean(s.i, iEps);
    const wc = 0.5 * C * u * u;
    const wl = 0.5 * L * ik * ik;
    t.push(tk);
    uC.push(u);
    i.push(ik);
    WC.push(wc);
    WL.push(wl);
    // was fehlt, ist im Widerstand zu Wärme geworden (ohne R: 0)
    WR.push(R === 0 ? 0 : Math.max(0, W0 - wc - wl));
  }
  return { f0, T0, damping: dampingOf(R, L, C), Rc: criticalResistance(L, C), t, uC, i, WC, WL, WR, W0 };
}

export const freeScene = (p: FreeParams, mode: SwingMode): Scene =>
  lcScene({ U0: p.U0, R: p.R, L: p.L, C: p.C, mode });

/** Momentaufnahme für den Schaltplan (Laden: Ruhezustand bei U0; Schwingen: Zeitpunkt k) */
export function freeSnapshot(p: FreeParams, mode: SwingMode, run: FreeRun, k: number): Solution {
  const nodeVoltages = new Map<string, number>();
  const branchCurrents = new Map<string, number>();
  const u = mode === 'charge' ? p.U0 : run.uC[k]!;
  const i = mode === 'charge' ? 0 : run.i[k]!;
  nodeVoltages.set('0', 0);
  nodeVoltages.set('1', p.U0);
  nodeVoltages.set('k', u);
  nodeVoltages.set('r', mode === 'charge' ? 0 : u);
  if (p.R > 0) nodeVoltages.set('b', mode === 'charge' ? 0 : u - p.R * i);
  branchCurrents.set('U1', 0);
  branchCurrents.set('S1', 0);
  // Strom in die Plusplatte ist der Ladestrom; beim Entladen fließt i heraus
  branchCurrents.set('C1', -i);
  branchCurrents.set('S2', i);
  if (p.R > 0) branchCurrents.set('R1', i);
  branchCurrents.set('L1', i);
  return { nodeVoltages, branchCurrents, power: new Map(), events: [], ok: true };
}

/* ───────────── Resonanzkurven ───────────── */

/** Funktionsgenerator: 1 V Effektivwert, 50 Ω Innenwiderstand; Vorwiderstand des Parallelkreises */
export const GEN = { U: 1, Ri: 50, RV: 1000 } as const;

/** Frequenzpunkte 0,2 f₀ … 3 f₀ in Schritten von 0,01 f₀; f₀ liegt bei Index F0_INDEX */
export const F_POINTS = 280;
export const F0_INDEX = 80;
export const fAt = (f0: number, k: number) => f0 * (0.2 + k / 100);

export interface ResonanceParams {
  kind: ResonanceKind;
  /** Reihe: Widerstand im Kreis; parallel: R_p parallel zu L und C (0 = keiner) */
  R: number;
  L: number;
  C: number;
}

export interface ResonancePoint {
  f: number;
  /** Generatorstrom (Effektivwert) */
  I: number;
  /** Reihe: Spannungen an L und C; parallel: Spannung am Kreis (U_L = U_C = U_p) */
  UL: number;
  UC: number;
}

export interface ResonanceRun {
  f0: number;
  /** Güte des belasteten Kreises: Reihe √(L/C)/(Ri + R), parallel (R_p ∥ (Ri + RV))·√(C/L) */
  Q: number;
  points: ResonancePoint[];
}

export const resonanceSceneOf = (p: ResonanceParams, f: number): Scene =>
  resonanceScene({ kind: p.kind, U: GEN.U, Ri: GEN.Ri, f, R: p.R, L: p.L, C: p.C, RV: GEN.RV });

export function resonanceRun(p: ResonanceParams): ResonanceRun {
  const f0 = resonanceFrequency(p.L, p.C);
  const scene = resonanceSceneOf(p, f0);
  const points: ResonancePoint[] = [];
  const series = p.kind === 'series';
  const nL = series ? (p.R > 0 ? '2' : '1') : 'p';
  for (let k = 0; k <= F_POINTS; k++) {
    const f = fAt(f0, k);
    const s = solveAC(scene.circuit, f);
    const v = (n: string) => s.nodeVoltages.get(n) ?? { re: 0, im: 0 };
    const Iraw = cabs(s.branchCurrents.get(series ? 'L1' : 'RV') ?? { re: 0, im: 0 });
    // ideal sperrender Parallelkreis bei f₀: Rundungsrest (≈ pA) als 0 zeigen
    const I = Iraw < 1e-9 ? 0 : Iraw;
    if (series) {
      const v3 = v('3');
      const vL = v(nL);
      points.push({ f, I, UL: cabs({ re: vL.re - v3.re, im: vL.im - v3.im }), UC: cabs(v3) });
    } else {
      const up = cabs(v('p'));
      points.push({ f, I, UL: up, UC: up });
    }
  }
  const Q = series
    ? Math.sqrt(p.L / p.C) / (GEN.Ri + p.R)
    : (p.R > 0 ? (p.R * (GEN.Ri + GEN.RV)) / (p.R + GEN.Ri + GEN.RV) : GEN.Ri + GEN.RV) *
      Math.sqrt(p.C / p.L);
  return { f0, Q, points };
}
