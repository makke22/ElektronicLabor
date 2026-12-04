/**
 * Zeitverlauf (Transientenrechnung) für Schaltungen mit Kondensatoren, docs/PLAN.md § 4.
 *
 * Jeder Kondensator wird je Zeitschritt h durch ein Begleitmodell ersetzt (Leitwert g mit
 * Ersatzspannung U, i = g · (u − U)), dann löst die MNA aus mna/solve wie im Gleichstromfall:
 *
 * - t = 0: Der Kondensator hält seine Anfangsspannung u0 (sehr großer Leitwert, Ersatzspannung u0).
 *   So entsteht der Sprung des Stroms im Einschaltaugenblick, z. B. i(0) = U/R beim Laden.
 * - die ersten zwei Schritte Euler rückwärts: g = C/h, U = u_n (dämpft Schwingen nach dem Sprung)
 * - danach Trapezregel: g = 2C/h, U = u_n + i_n/g (Genauigkeit 2. Ordnung)
 *
 * Sicherungen und LEDs werden in jedem Schritt wie im Gleichstromfall geprüft; ein Durchbrennen
 * gilt nur für diesen Schritt (die Module der Zeitrechnung enthalten keine solchen Bauteile).
 */
import type { Circuit, ComponentId, NodeId, SimEvent } from '../model/types';
import { solveCore, type Companion } from '../mna/solve';

export interface TransientOptions {
  /** Endzeit in s (> 0) */
  tEnd: number;
  /** Anzahl der Zeitschritte (Standard 2000) */
  steps?: number;
}

export interface TransientResult {
  /** Zeitpunkte in s, Länge steps + 1, beginnend bei 0 */
  t: Float64Array;
  /** Knotenpotentiale gegen Masse je Zeitpunkt (Knoten ohne Verbindung zur Masse: NaN) */
  nodeVoltages: Map<NodeId, Float64Array>;
  /** Bauteilströme je Zeitpunkt, Vorzeichen wie bei solveDC (Kondensator: von a nach b) */
  branchCurrents: Map<ComponentId, Float64Array>;
  /** Ereignisse aller Schritte, jede Art einmal je Bauteil */
  events: SimEvent[];
  ok: boolean;
}

/** Faktor für den Leitwert bei t = 0 gegenüber C/h: hält u0 auf etwa 1 ppm genau, ohne singulär zu werden */
const HOLD_FACTOR = 1e6;
/** Schritte mit Euler rückwärts nach dem Start */
const EULER_STEPS = 2;

function eventKey(e: SimEvent): string {
  switch (e.type) {
    case 'short-circuit':
      return `${e.type}:${e.sourceId}`;
    case 'fuse-blown':
      return `${e.type}:${e.fuseId}`;
    case 'floating-node':
      return `${e.type}:${e.node}`;
    case 'led-burnt':
      return `${e.type}:${e.ledId}`;
    case 'meter-overload':
    case 'ohm-under-voltage':
    case 'ammeter-parallel':
      return `${e.type}:${e.meterId}`;
    default:
      return e.type;
  }
}

/**
 * Zeitverlauf von t = 0 bis tEnd mit festem Zeitschritt. Mutiert die Eingabe nicht und wirft
 * keine Ausnahmen (ungültige Optionen ergeben `ok: false` und leere Reihen).
 */
export function solveTransient(c: Circuit, { tEnd, steps = 2000 }: TransientOptions): TransientResult {
  const nodeVoltages = new Map<NodeId, Float64Array>();
  const branchCurrents = new Map<ComponentId, Float64Array>();
  const events: SimEvent[] = [];
  if (!(tEnd > 0) || !Number.isFinite(tEnd) || !Number.isInteger(steps) || steps < 1) {
    return { t: new Float64Array(0), nodeVoltages, branchCurrents, events, ok: false };
  }
  const h = tEnd / steps;
  const n = steps + 1;
  const t = new Float64Array(n);
  for (let k = 0; k < n; k++) t[k] = k * h;

  const caps = c.components.filter((x) => x.kind === 'capacitor');
  // Zustand je Kondensator: Spannung und Strom am Ende des letzten Schritts
  const u = new Map<ComponentId, number>();
  const i = new Map<ComponentId, number>();
  for (const cap of caps) {
    u.set(cap.id, cap.u0 ?? 0);
    i.set(cap.id, 0);
  }

  const seen = new Set<string>();
  let ok = true;
  for (let k = 0; k < n; k++) {
    const companions = new Map<ComponentId, Companion>();
    for (const cap of caps) {
      const un = u.get(cap.id)!;
      if (k === 0) companions.set(cap.id, { g: (cap.C / h) * HOLD_FACTOR, U: un });
      else if (k <= EULER_STEPS) companions.set(cap.id, { g: cap.C / h, U: un });
      else {
        const g = (2 * cap.C) / h;
        companions.set(cap.id, { g, U: un + i.get(cap.id)! / g });
      }
    }
    const r = solveCore(c, companions);
    ok &&= r.ok;
    for (const e of r.events) {
      const key = eventKey(e);
      if (!seen.has(key)) {
        seen.add(key);
        events.push(e);
      }
    }
    r.nodes.forEach((node, j) => {
      let arr = nodeVoltages.get(node);
      if (!arr) nodeVoltages.set(node, (arr = new Float64Array(n)));
      arr[k] = r.island[j] === r.groundIsland ? r.phi[j]! : NaN;
    });
    c.components.forEach((comp, j) => {
      let arr = branchCurrents.get(comp.id);
      if (!arr) branchCurrents.set(comp.id, (arr = new Float64Array(n)));
      arr[k] = r.current[j]!;
    });
    for (const cap of caps) {
      const j = r.nodeIndex;
      const a = j.get(cap.a)!;
      const b = j.get(cap.b)!;
      // Bei t = 0 gilt genau u0; danach die berechnete Spannung
      if (k > 0) u.set(cap.id, r.phi[a]! - r.phi[b]!);
      i.set(cap.id, branchCurrents.get(cap.id)![k]!);
    }
  }
  return { t, nodeVoltages, branchCurrents, events, ok };
}
