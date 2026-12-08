/**
 * Rechenkern des Wechselstrom-Teils (Stufe 3a, Abb. 4 und 5) ohne React: Szene bauen, Zeiger
 * rechnen und die Anzeigen der Messgeräte (Effektivwerte) liefern.
 */
import { acScene, type AcScene } from '../../circuit-view';
import { AMMETER_SHUNT_REAL, cabs, csub, solveAC } from '../../engine';

/** Koffer-Kondensatoren C₁, C₂, C₃ (Aufdruck) */
export const KOFFER_C: readonly number[] = [0.22e-6, 0.47e-6, 1.0e-6];
/** Messwiderstand R_M in Abb. 4 */
export const R_M = 1000;
/** Innenwiderstand des Funktionsgenerators (realistisch) */
export const GEN_RI = 50;
/** Toleranz der Koffer-Kondensatoren (realistisch) */
export const C_TOLERANCE = 0.1;

export interface AcParams {
  fig: 'ac-series' | 'ac-parallel';
  /** Effektivwert der Leerlaufspannung in V */
  U: number;
  f: number;
  /** tatsächliche Kapazitäten in F */
  C: readonly number[];
  realistic: boolean;
}

/** Messpunkt-Paare in Abb. 4 (Plus-Messspitze zuerst) */
export const SERIES_PAIRS = ['A–B', 'B–C', 'C–D', 'D–E', 'B–E', 'A–E'] as const;
export type SeriesPair = (typeof SERIES_PAIRS)[number];

export interface AcReading {
  /** Abb. 4: Spannung je Messpunkt-Paar in V */
  pairs: Readonly<Record<SeriesPair, number>>;
  /** Abb. 5: Ströme I₁, I₂, I₃ und I_ges in A, Spannung U_C in V */
  i: readonly number[];
  iTotal: number;
  uC: number;
  /** Klemmenspannung des Generators in V */
  terminal: number;
}

export function acSceneOf(p: AcParams): AcScene {
  return acScene({
    fig: p.fig,
    U: p.U,
    Ri: p.realistic ? GEN_RI : 0,
    C: p.C,
    Cnom: KOFFER_C,
    shunt: p.realistic ? AMMETER_SHUNT_REAL : 0,
    R: R_M,
  });
}

/** Messpunkt → Knoten: E ist Masse */
const node = (p: string) => (p === 'E' ? '0' : p);

export function acRead(p: AcParams, scene: AcScene = acSceneOf(p)): AcReading {
  const s = solveAC(scene.circuit, p.f);
  const v = (n: string) => s.nodeVoltages.get(n) ?? { re: 0, im: 0 };
  const u = (a: string, b: string) => cabs(csub(v(a), v(b)));
  const cur = (id: string) => cabs(s.branchCurrents.get(id) ?? { re: 0, im: 0 });
  if (p.fig === 'ac-series') {
    const pairs = Object.fromEntries(
      SERIES_PAIRS.map((pair) => [pair, u(node(pair[0]!), node(pair[2]!))]),
    ) as Record<SeriesPair, number>;
    return { pairs, i: [], iTotal: cur('RM'), uC: pairs['B–E'], terminal: pairs['A–E'] };
  }
  const empty = Object.fromEntries(SERIES_PAIRS.map((pair) => [pair, NaN])) as Record<SeriesPair, number>;
  return {
    pairs: empty,
    i: [cur('I1'), cur('I2'), cur('I3')],
    iTotal: cur('Iges'),
    uC: u('1', '0'),
    terminal: u('g', '0'),
  };
}

/** Frequenzen des Funktionsgenerators: 1-2-5-Folge von 10 Hz bis 5 MHz */
export const FREQUENCIES: readonly number[] = (() => {
  const out: number[] = [];
  for (let d = 10; d <= 1e6; d *= 10) for (const m of [1, 2, 5]) out.push(m * d);
  return out;
})();

/** zufällige Abweichung je Koffer-Kondensator im Rahmen der Toleranz (fest für die Sitzung) */
export const randomKofferCaps = () => KOFFER_C.map((c) => c * (1 + (Math.random() * 2 - 1) * C_TOLERANCE));
