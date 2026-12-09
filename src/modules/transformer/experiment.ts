/** Versuch Transformator: Messwerte aus der Netzliste (Wechselstrom: solveAC, Gleichstrom: solveDC). */
import { transformerScene, type TransformerSceneParams } from '../../circuit-view';
import { carg, cabs, csub, cmul, cx, LAB_TRANSFORMER, solveAC, solveDC, type Complex } from '../../engine';
import type { Scene } from '../../circuit-view';

export type TrafoParams = TransformerSceneParams;

export interface TrafoReading {
  /** Effektivwerte bzw. Gleichwerte */
  U1: number;
  I1: number;
  U2: number;
  I2: number;
  /** Wirkleistung primär und sekundär in W */
  P1: number;
  P2: number;
  /** Phasenverschiebung von u₂ gegen u₁ in rad (Wechselstrom) */
  phase: number;
  /** ideale Wicklung an Gleichspannung: Kurzschluss der Quelle */
  short: boolean;
}

/** Lastwiderstände zur Auswahl in Ω (E12), null = Leerlauf */
export const LOADS: readonly (number | null)[] = [null, 10, 22, 47, 100, 470];

export const sceneOf = (p: TrafoParams): Scene => transformerScene(p);

const conj = (z: Complex) => cx(z.re, -z.im);

export function readTrafo(p: TrafoParams, scene: Scene = sceneOf(p)): TrafoReading {
  if (p.ac) {
    const s = solveAC(scene.circuit, LAB_TRANSFORMER.f);
    const v = (n: string) => s.nodeVoltages.get(n) ?? cx(0);
    const u1 = csub(v('a'), v('0'));
    const u2 = csub(v('b'), v('r'));
    const i1 = s.branchCurrents.get('A1') ?? cx(0);
    const i2 = s.branchCurrents.get('A2') ?? cx(0);
    const U2 = cabs(u2);
    return {
      U1: cabs(u1),
      I1: cabs(i1),
      U2,
      I2: cabs(i2),
      P1: cmul(u1, conj(i1)).re,
      P2: cmul(u2, conj(i2)).re,
      phase: U2 > 1e-9 ? carg(u2) - carg(u1) : 0,
      short: false,
    };
  }
  const s = solveDC(scene.circuit);
  const v = (n: string) => s.nodeVoltages.get(n) ?? 0;
  const I1 = s.branchCurrents.get('A1') ?? 0;
  // ideale Wicklung (Draht) hinter idealem Amperemeter: Strom nur durch R_ON begrenzt
  const short = s.events.some((e) => e.type === 'short-circuit') || Math.abs(I1) > 1e3;
  const U1 = v('a') - v('0');
  const U2 = Number.isFinite(v('b') - v('r')) ? v('b') - v('r') : 0;
  const I2 = s.branchCurrents.get('A2') ?? 0;
  return { U1, I1, U2, I2, P1: U1 * I1, P2: U2 * I2, phase: 0, short };
}

/** Volt je Teil (1-2-5), sodass die Spitze höchstens 3,5 Teile hoch ist */
export const VOLTS_PER_DIV: readonly number[] = [0.5, 1, 2, 5, 10, 20];
export function autoVoltsPerDiv(peak: number): number {
  return VOLTS_PER_DIV.find((v) => peak / v <= 3.5) ?? VOLTS_PER_DIV[VOLTS_PER_DIV.length - 1]!;
}
