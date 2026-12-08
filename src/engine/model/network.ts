/**
 * Reihen-Parallel-Netze aus Widerständen als Baum (Modul „Gemischte Schaltungen“).
 * Aus dem Baum entstehen die Netzliste (`networkComponents`) und die Schritte der Vereinfachung
 * (`reduceNetwork`). Gerechnet wird weiter mit `solveDC`; `networkResistance` ist die Formel dazu.
 */
import type { Component, ComponentId, NodeId } from './types';

export type Network =
  | { kind: 'R'; id: ComponentId; R: number }
  | { kind: 'series'; parts: readonly Network[] }
  | { kind: 'parallel'; parts: readonly Network[] };

/** Ersatzwiderstand des Netzes: Reihe R₁ + R₂ + …, parallel 1/R = 1/R₁ + 1/R₂ + … */
export function networkResistance(n: Network): number {
  if (n.kind === 'R') return n.R;
  const rs = n.parts.map(networkResistance);
  if (n.kind === 'series') return rs.reduce((a, b) => a + b, 0);
  if (rs.some((r) => r === 0)) return 0;
  return 1 / rs.reduce((a, r) => a + 1 / r, 0);
}

/** Widerstände des Netzes von links nach rechts bzw. oben nach unten */
export function networkLeaves(n: Network): Extract<Network, { kind: 'R' }>[] {
  return n.kind === 'R' ? [n] : n.parts.flatMap(networkLeaves);
}

/**
 * Widerstände des Netzes als Netzliste zwischen den Knoten `a` und `b`. Jeder Widerstand zeigt von
 * links (a) nach rechts (b); innere Knoten heißen `${prefix}1`, `${prefix}2` …
 */
export function networkComponents(n: Network, a: NodeId, b: NodeId, prefix = 'm'): Component[] {
  let k = 0;
  const fresh = () => `${prefix}${++k}`;
  const walk = (x: Network, na: NodeId, nb: NodeId): Component[] => {
    if (x.kind === 'R') return [{ kind: 'resistor', id: x.id, a: na, b: nb, R: x.R }];
    if (x.kind === 'parallel') return x.parts.flatMap((p) => walk(p, na, nb));
    const out: Component[] = [];
    let from = na;
    x.parts.forEach((p, i) => {
      const to = i === x.parts.length - 1 ? nb : fresh();
      out.push(...walk(p, from, to));
      from = to;
    });
    return out;
  };
  return walk(n, a, b);
}

export interface ReductionStep {
  /** Netz nach dem Schritt */
  network: Network;
  /** zusammengefasste Gruppe (alle Teile sind einzelne Widerstände) */
  group: Extract<Network, { kind: 'series' | 'parallel' }>;
  /** der neue Ersatzwiderstand */
  merged: Extract<Network, { kind: 'R' }>;
}

/** Name des Ersatzwiderstands: R2 + R3 → „R23“, das ganze Netz → „Rges“ */
function mergedId(parts: readonly Network[], root: boolean): ComponentId {
  if (root) return 'Rges';
  return `R${networkLeaves({ kind: 'series', parts })
    .map((l) => l.id.replace(/^R/, ''))
    .join('')}`;
}

/**
 * Ein Schritt der Vereinfachung: Die erste innerste Gruppe (alle Teile sind einzelne Widerstände,
 * von links/oben gesucht) wird durch ihren Ersatzwiderstand ersetzt. `null`, wenn nur noch ein
 * Widerstand übrig ist.
 */
export function reduceOnce(n: Network): ReductionStep | null {
  let step: Omit<ReductionStep, 'network'> | null = null;
  const walk = (x: Network, root: boolean): Network => {
    if (x.kind === 'R' || step) return x;
    if (x.parts.every((p) => p.kind === 'R')) {
      const merged = { kind: 'R', id: mergedId(x.parts, root), R: networkResistance(x) } as const;
      step = { group: x, merged };
      return merged;
    }
    const parts = x.parts.map((p) => walk(p, false));
    return { ...x, parts };
  };
  const network = walk(n, true);
  return step ? { ...(step as Omit<ReductionStep, 'network'>), network } : null;
}

/** alle Schritte bis zum Gesamtwiderstand R_ges */
export function reduceNetwork(n: Network): ReductionStep[] {
  const steps: ReductionStep[] = [];
  let cur: ReductionStep | null = reduceOnce(n);
  while (cur) {
    steps.push(cur);
    cur = reduceOnce(cur.network);
  }
  return steps;
}

/** Gemischte Grundschaltungen des Moduls */
export type MixedTopology = 'r1-r23' | 'r12-r3' | 'r12-r34';

/** Anzahl der Widerstände je Grundschaltung */
export const MIXED_COUNT: Readonly<Record<MixedTopology, number>> = {
  'r1-r23': 3,
  'r12-r3': 3,
  'r12-r34': 4,
};

/**
 * Grundschaltung als Netz:
 * - `r1-r23`: R₁ in Reihe mit (R₂ ∥ R₃)
 * - `r12-r3`: (R₁ + R₂) ∥ R₃
 * - `r12-r34`: (R₁ ∥ R₂) + (R₃ ∥ R₄)
 */
export function mixedNetwork(t: MixedTopology, R: readonly number[]): Network {
  const r = (i: number): Network => ({ kind: 'R', id: `R${i + 1}`, R: R[i] ?? NaN });
  switch (t) {
    case 'r1-r23':
      return { kind: 'series', parts: [r(0), { kind: 'parallel', parts: [r(1), r(2)] }] };
    case 'r12-r3':
      return { kind: 'parallel', parts: [{ kind: 'series', parts: [r(0), r(1)] }, r(2)] };
    case 'r12-r34':
      return {
        kind: 'series',
        parts: [
          { kind: 'parallel', parts: [r(0), r(1)] },
          { kind: 'parallel', parts: [r(2), r(3)] },
        ],
      };
  }
}
