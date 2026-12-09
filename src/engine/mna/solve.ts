/**
 * DC-Arbeitspunkt mit modifizierter Knotenpotentialanalyse (MNA), ADR 0002.
 *
 * Ablauf:
 * 1. Bauteile werden in einfache Elemente übersetzt (Leitwert, ideale Spannungsquelle,
 *    Quelle mit Innenwiderstand als Ersatzstromquelle, Stromquelle).
 * 2. Zusammenhangskomponenten („Inseln“) des Graphen werden bestimmt. Die Insel mit der
 *    Masse wird normal gelöst; jede andere Insel bekommt einen eigenen Bezugsknoten,
 *    damit die Matrix regulär bleibt. Ihre Potentiale werden nach außen als NaN gemeldet.
 * 3. Matrix aufbauen (Stempel), LU-Zerlegung, Lösung.
 * 4. Nichtlineare Bauteile (LED): Newton-Raphson. Jede LED wird am aktuellen Arbeitspunkt durch
 *    Leitwert + Ersatzquelle ersetzt, Schritte 1–3 wiederholen sich bis zur Konvergenz
 *    (mit Spannungsbegrenzung je Schritt, docs/PLAN.md § 4).
 * 5. Sicherungen und LEDs prüfen: brennt eine durch, wird mit offenem Bauteil erneut gerechnet.
 *
 * Kondensatoren sind im Gleichstrom-Arbeitspunkt offen. Für die Zeitrechnung (transient/) setzt
 * `solveCore` sie über `companions` als Begleitmodell ein: Leitwert g mit Ersatzspannung U,
 * i = g · (u − U) (Trapezregel bzw. Euler rückwärts).
 * Spulen sind im Gleichstrom-Arbeitspunkt ein Kurzschluss (wie ein Draht); in der Zeitrechnung
 * ebenfalls ein Begleitmodell (kleiner Leitwert mit Ersatzstrom, ausgedrückt als g und U).
 */
import { expandTransformers } from '../model/transformer';
import type { Circuit, Component, ComponentId, NodeId, SimEvent, Solution } from '../model/types';
import { GROUND } from '../model/types';
import { luFactor, luSolve } from './lu';
import { UnionFind } from './unionFind';
import {
  VOLTMETER_R,
  ammeterSpec,
  meterFuseId,
  ohmOpenVoltage,
  ohmTestCurrent,
  resolveRange,
} from '../meter/spec';
import { LED_I_MAX, LED_UF, ledConductance, ledCurrent, limitLedStep } from '../led/spec';

/** Newton-Raphson: höchstens so viele Schritte, Abbruch bei |ΔU| unter der Toleranz */
const NEWTON_MAX_ITER = 200;
const NEWTON_TOL_V = 1e-9;

/** Widerstand von Draht, geschlossenem Schalter und intakter Sicherung (docs/engine-api.md) */
export const R_ON = 1e-6;

type Element =
  /** Leitwert g zwischen a und b; `ron` = idealer Leiter (Draht, Schalter, Sicherung) */
  | { t: 'G'; a: number; b: number; g: number; ron: boolean }
  /** Ideale Spannungsquelle φa − φb = U mit zusätzlicher Stromunbekannten */
  | { t: 'V'; a: number; b: number; U: number }
  /** Spannungsquelle U mit Innenwiderstand 1/g als Ersatzstromquelle */
  | { t: 'N'; a: number; b: number; g: number; U: number }
  /** Stromquelle: im Element fließt I von a nach b */
  | { t: 'I'; a: number; b: number; I: number };

/** Zustand über mehrere Durchläufe: neu durchgebrannte Sicherungen, begrenzte Ohm-Prüfquellen */
interface CoreState {
  blown: Set<ComponentId>;
  clamped: Set<ComponentId>;
  /** in der Rechnung durchgebrannte LEDs */
  burnt: Set<ComponentId>;
  /** Arbeitspunkt (Spannung Anode − Katode) je LED für die Linearisierung */
  ledU: Map<ComponentId, number>;
  /** Begleitmodelle der Kondensatoren und Spulen (nur in der Zeitrechnung) */
  companions: ReadonlyMap<ComponentId, Companion>;
}

/** Begleitmodell eines Speicherbauteils für einen Zeitschritt: i = g · (u − U) */
export interface Companion {
  g: number;
  U: number;
}

interface PassResult {
  /** lokale Potentiale je Knotenindex (Bezugsknoten der Insel = 0) */
  phi: Float64Array;
  /** Inselnummer je Knotenindex */
  island: Int32Array;
  /** Strom im Element von a nach b je Bauteil (Index wie c.components); NaN = nicht berechnet */
  iab: Float64Array;
  /** Knotenindizes je Bauteil (−1 = nicht gestempelt) */
  ta: Int32Array;
  tb: Int32Array;
  /** Ideale Leiter-Zusammenhang für die Kurzschlusserkennung */
  ronSets: UnionFind;
  /** Bauteile, deren ideale Quelle wegen einer Quellenmasche ersetzt wurde */
  loopSources: ComponentId[];
  /** Ohmmeter, deren Prüfspitzen außerhalb des Messgeräts nicht verbunden sind */
  needClamp: ComponentId[];
  numericOk: boolean;
}

/** Ergebnis für interne Nutzer (solveDC, readMeter) */
export interface CoreResult {
  nodes: NodeId[];
  nodeIndex: Map<NodeId, number>;
  /** lokale Potentiale (auch in Inseln ohne Masse, dort gegen einen eigenen Bezugsknoten) */
  phi: Float64Array;
  island: Int32Array;
  groundIsland: number;
  /** Bauteilströme nach Vorzeichenkonvention und Leistungen, Index wie c.components */
  current: Float64Array;
  power: Float64Array;
  events: SimEvent[];
  ok: boolean;
  blown: ReadonlySet<ComponentId>;
  clamped: ReadonlySet<ComponentId>;
  burnt: ReadonlySet<ComponentId>;
}

function terminals(comp: Component): [NodeId | null, NodeId | null] {
  switch (comp.kind) {
    case 'vsource':
      return [comp.pos, comp.neg];
    case 'isource':
      return [comp.from, comp.to];
    case 'meter':
      return [comp.plus, comp.com];
    case 'transformer':
      // wird vorher durch expandTransformers ersetzt
      return [comp.p1, comp.p2];
    default:
      return [comp.a, comp.b];
  }
}

/** Übersetzt ein Bauteil in ein Element (oder null = offen / nicht gestempelt). */
/** Innenwiderstand des Amperemeters: eigener Wert (0 = ideal, intern R_ON) oder nach Bereich */
function ammeterShunt(comp: Extract<Component, { kind: 'meter' }>): number {
  if (comp.shunt !== undefined) return Math.max(comp.shunt, R_ON);
  return ammeterSpec(comp.mode as 'A_DC_mA' | 'A_DC_10A', comp.range).shunt;
}

function toElement(comp: Component, a: number, b: number, state: CoreState): Element | null {
  switch (comp.kind) {
    case 'resistor': {
      const R = comp.R;
      if (R === 0) return { t: 'G', a, b, g: 1 / R_ON, ron: true };
      if (!(R > 0) || !Number.isFinite(R)) return null;
      return { t: 'G', a, b, g: 1 / R, ron: false };
    }
    case 'wire':
      return comp.removed ? null : { t: 'G', a, b, g: 1 / R_ON, ron: true };
    case 'switch':
      return comp.closed ? { t: 'G', a, b, g: 1 / R_ON, ron: true } : null;
    case 'fuse':
      return comp.blown || state.blown.has(comp.id) ? null : { t: 'G', a, b, g: 1 / R_ON, ron: true };
    case 'vsource': {
      if (!Number.isFinite(comp.U)) return null;
      const Ri = comp.Ri ?? 0;
      if (Ri > 0 && Number.isFinite(Ri)) return { t: 'N', a, b, g: 1 / Ri, U: comp.U };
      // Quelle mit sich selbst kurzgeschlossen: wie mit einem Draht (R_ON) überbrückt
      if (a === b) return { t: 'N', a, b, g: 1 / R_ON, U: comp.U };
      return { t: 'V', a, b, U: comp.U };
    }
    case 'isource':
      return Number.isFinite(comp.I) ? { t: 'I', a, b, I: comp.I } : null;
    case 'capacitor': {
      // Gleichstrom: offen. Zeitrechnung: Leitwert mit Ersatzspannung aus dem letzten Schritt.
      const k = state.companions.get(comp.id);
      return k ? { t: 'N', a, b, g: k.g, U: k.U } : null;
    }
    case 'inductor': {
      // Gleichstrom: Kurzschluss. Zeitrechnung: Begleitmodell aus dem letzten Schritt.
      const k = state.companions.get(comp.id);
      return k ? { t: 'N', a, b, g: k.g, U: k.U } : { t: 'G', a, b, g: 1 / R_ON, ron: true };
    }
    case 'transformer':
      return null;
    case 'led': {
      if (comp.burnt || state.burnt.has(comp.id) || !(comp.color in LED_UF)) return null;
      // Linearisierung am Arbeitspunkt u0: I ≈ g·(u − u0) + I(u0) = g·(u − U) mit U = u0 − I(u0)/g
      const u0 = state.ledU.get(comp.id) ?? 0;
      const g = ledConductance(comp.color, u0, comp.uf);
      return { t: 'N', a, b, g, U: u0 - ledCurrent(comp.color, u0, comp.uf) / g };
    }
    case 'meter': {
      switch (comp.mode) {
        case 'V_DC':
          return { t: 'G', a, b, g: 1 / VOLTMETER_R, ron: false };
        case 'A_DC_mA':
        case 'A_DC_10A':
          return state.blown.has(meterFuseId(comp.id))
            ? null
            : { t: 'G', a, b, g: 1 / ammeterShunt(comp), ron: false };
        case 'OHM': {
          const range = resolveRange('OHM', comp.range);
          const It = ohmTestCurrent(range);
          if (state.clamped.has(comp.id)) {
            // Begrenzte Prüfquelle: Leerlaufspannung U0, Kurzschlussstrom It
            const U0 = ohmOpenVoltage(range);
            return { t: 'N', a, b, g: It / U0, U: U0 };
          }
          // Prüfstrom fließt aus plus heraus: im Gerät von plus nach com also −It
          return { t: 'I', a, b, I: -It };
        }
        default:
          return null;
      }
    }
  }
}

function runPass(c: Circuit, nodeIndex: Map<NodeId, number>, nNodes: number, state: CoreState): PassResult {
  const comps = c.components;
  const m = comps.length;
  const ta = new Int32Array(m).fill(-1);
  const tb = new Int32Array(m).fill(-1);
  const els: (Element | null)[] = new Array<Element | null>(m).fill(null);

  for (let i = 0; i < m; i++) {
    const comp = comps[i]!;
    const [na, nb] = terminals(comp);
    if (na === null || nb === null) continue;
    const a = nodeIndex.get(na)!;
    const b = nodeIndex.get(nb)!;
    const el = toElement(comp, a, b, state);
    if (el === null) continue;
    ta[i] = a;
    tb[i] = b;
    els[i] = el;
  }

  // Ideale Spannungsquellen, die eine Masche nur aus idealen Quellen schließen, machen die
  // Matrix singulär. Sie werden durch eine Quelle mit R_ON ersetzt und als `singular` gemeldet.
  const vSets = new UnionFind(nNodes);
  const loopSources: ComponentId[] = [];
  for (let i = 0; i < m; i++) {
    const el = els[i];
    if (el?.t !== 'V') continue;
    if (!vSets.union(el.a, el.b)) {
      els[i] = { t: 'N', a: el.a, b: el.b, g: 1 / R_ON, U: el.U };
      loopSources.push(comps[i]!.id);
    }
  }

  // Inseln: Stromquellen leiten im Gleichstromfall nicht und verbinden daher keine Knoten.
  const islands = new UnionFind(nNodes);
  const ronSets = new UnionFind(nNodes);
  for (const el of els) {
    if (el === null || el.t === 'I') continue;
    islands.union(el.a, el.b);
    if (el.t === 'G' && el.ron) ronSets.union(el.a, el.b);
  }
  const island = new Int32Array(nNodes);
  for (let i = 0; i < nNodes; i++) island[i] = islands.find(i);

  // Ohmmeter ohne äußere Verbindung zwischen den Prüfspitzen: Prüfquelle sofort begrenzen
  const needClamp: ComponentId[] = [];
  for (let i = 0; i < m; i++) {
    const el = els[i];
    if (el?.t === 'I' && comps[i]!.kind === 'meter' && island[el.a] !== island[el.b]) {
      needClamp.push(comps[i]!.id);
    }
  }

  // Unbekannte: Potentiale aller Knoten außer dem Bezugsknoten je Insel (Masse = Knoten 0),
  // danach je ideale Spannungsquelle ein Strom.
  const unknown = new Int32Array(nNodes);
  const seen = new Set<number>();
  let n = 0;
  for (let i = 0; i < nNodes; i++) {
    const r = island[i]!;
    if (seen.has(r)) unknown[i] = n++;
    else {
      seen.add(r);
      unknown[i] = -1;
    }
  }
  const vRow = new Int32Array(m).fill(-1);
  for (let i = 0; i < m; i++) if (els[i]?.t === 'V') vRow[i] = n++;

  const A = new Float64Array(n * n);
  const z = new Float64Array(n);
  const stampG = (a: number, b: number, g: number): void => {
    const ia = unknown[a]!;
    const ib = unknown[b]!;
    if (ia >= 0) A[ia * n + ia] = A[ia * n + ia]! + g;
    if (ib >= 0) A[ib * n + ib] = A[ib * n + ib]! + g;
    if (ia >= 0 && ib >= 0) {
      A[ia * n + ib] = A[ia * n + ib]! - g;
      A[ib * n + ia] = A[ib * n + ia]! - g;
    }
  };
  // Strom J fließt von außen in Knoten b hinein und aus Knoten a heraus
  const stampI = (a: number, b: number, J: number): void => {
    const ia = unknown[a]!;
    const ib = unknown[b]!;
    if (ia >= 0) z[ia] = z[ia]! - J;
    if (ib >= 0) z[ib] = z[ib]! + J;
  };

  for (let i = 0; i < m; i++) {
    const el = els[i];
    if (!el) continue;
    switch (el.t) {
      case 'G':
        stampG(el.a, el.b, el.g);
        break;
      case 'N':
        stampG(el.a, el.b, el.g);
        // Ersatzstromquelle U·g treibt im Element von b nach a
        stampI(el.b, el.a, el.U * el.g);
        break;
      case 'I':
        stampI(el.a, el.b, el.I);
        break;
      case 'V': {
        const r = vRow[i]!;
        const ia = unknown[el.a]!;
        const ib = unknown[el.b]!;
        if (ia >= 0) {
          A[ia * n + r] = A[ia * n + r]! + 1;
          A[r * n + ia] = A[r * n + ia]! + 1;
        }
        if (ib >= 0) {
          A[ib * n + r] = A[ib * n + r]! - 1;
          A[r * n + ib] = A[r * n + ib]! - 1;
        }
        z[r] = el.U;
        break;
      }
    }
  }

  let x: Float64Array = new Float64Array(n);
  let numericOk = true;
  if (n > 0) {
    const f = luFactor(A, n);
    if (f.singular) numericOk = false;
    else {
      x = luSolve(f, z);
      numericOk = x.every((v) => Number.isFinite(v));
    }
  }

  const phi = new Float64Array(nNodes);
  for (let i = 0; i < nNodes; i++) {
    const u = unknown[i]!;
    phi[i] = numericOk ? (u >= 0 ? x[u]! : 0) : NaN;
  }

  const iab = new Float64Array(m);
  for (let i = 0; i < m; i++) {
    const el = els[i];
    if (!el) continue;
    if (!numericOk) {
      iab[i] = NaN;
      continue;
    }
    const u = phi[el.a]! - phi[el.b]!;
    switch (el.t) {
      case 'G':
        iab[i] = el.g * u;
        break;
      case 'N':
        iab[i] = el.g * (u - el.U);
        break;
      case 'I':
        iab[i] = el.I;
        break;
      case 'V':
        iab[i] = x[vRow[i]!]!;
        break;
    }
  }
  return { phi, island, iab, ta, tb, ronSets, loopSources, needClamp, numericOk };
}

/**
 * Sicherung löst erst über dem Nennstrom aus. Relative Toleranz wie bei `isOverload`: Genau der
 * Nennstrom (bis auf Rundungsfehler der Gleitkommarechnung) brennt sie nicht durch.
 */
function exceeds(current: number, rated: number): boolean {
  return Math.abs(current) > rated * (1 + 1e-9);
}

/** Interner Löser: liefert zusätzlich lokale Potentiale und Inseln (für readMeter). */
export function solveCore(
  c: Circuit,
  companions: ReadonlyMap<ComponentId, Companion> = new Map(),
): CoreResult {
  const nodes: NodeId[] = [GROUND];
  const nodeIndex = new Map<NodeId, number>([[GROUND, 0]]);
  for (const comp of c.components) {
    for (const t of terminals(comp)) {
      if (t !== null && !nodeIndex.has(t)) {
        nodeIndex.set(t, nodes.length);
        nodes.push(t);
      }
    }
  }
  const nNodes = nodes.length;
  const comps = c.components;
  const state: CoreState = {
    blown: new Set(),
    clamped: new Set(),
    burnt: new Set(),
    ledU: new Map(),
    companions,
  };
  const events: SimEvent[] = [];
  const leds: number[] = [];
  comps.forEach((comp, i) => {
    if (comp.kind === 'led') leds.push(i);
  });
  let converged = true;

  /** Ein linearer Durchlauf, bei LEDs als Newton-Iteration bis zur Konvergenz */
  const solvePass = (): PassResult => {
    converged = true;
    let p = runPass(c, nodeIndex, nNodes, state);
    if (leds.length === 0) return p;
    for (let k = 0; k < NEWTON_MAX_ITER; k++) {
      if (!p.numericOk || p.needClamp.length > 0) return p;
      let maxStep = 0;
      for (const i of leds) {
        const comp = comps[i]!;
        if (comp.kind !== 'led' || p.ta[i]! < 0) continue;
        const uOld = state.ledU.get(comp.id) ?? 0;
        const raw = p.phi[p.ta[i]!]! - p.phi[p.tb[i]!]!;
        // LED zwischen zwei Inseln (offener Kreis): kein Arbeitspunkt, bleibt bei 0
        const uNew =
          p.island[p.ta[i]!] === p.island[p.tb[i]!] ? limitLedStep(comp.color, raw, uOld, comp.uf) : 0;
        maxStep = Math.max(maxStep, Math.abs(uNew - uOld));
        state.ledU.set(comp.id, uNew);
      }
      if (maxStep < NEWTON_TOL_V) {
        // Ströme der LEDs aus der Kennlinie am konvergierten Arbeitspunkt
        for (const i of leds) {
          const comp = comps[i]!;
          if (comp.kind === 'led' && p.ta[i]! >= 0) {
            p.iab[i] = ledCurrent(comp.color, state.ledU.get(comp.id) ?? 0, comp.uf);
          }
        }
        return p;
      }
      p = runPass(c, nodeIndex, nNodes, state);
    }
    converged = false;
    return p;
  };

  let pass: PassResult;
  // Jeder Durchlauf ohne Abbruch fügt mindestens eine Sicherung, LED oder Begrenzung hinzu,
  // die Schleife endet also spätestens nach 2·(Bauteile)+1 Durchläufen.
  for (;;) {
    pass = solvePass();
    if (pass.needClamp.length > 0) {
      for (const id of pass.needClamp) state.clamped.add(id);
      continue;
    }
    if (!pass.numericOk) break;
    let changed = false;
    for (let i = 0; i < comps.length; i++) {
      const comp = comps[i]!;
      if (pass.ta[i]! < 0) continue;
      const I = pass.iab[i]!;
      if (comp.kind === 'led') {
        if (exceeds(I, LED_I_MAX)) {
          state.burnt.add(comp.id);
          state.ledU.delete(comp.id);
          events.push({ type: 'led-burnt', ledId: comp.id, current: I });
          changed = true;
        }
      } else if (comp.kind === 'fuse') {
        if (exceeds(I, comp.Irated)) {
          state.blown.add(comp.id);
          events.push({ type: 'fuse-blown', fuseId: comp.id, current: I });
          changed = true;
        }
      } else if (comp.kind === 'meter') {
        if (comp.mode === 'A_DC_mA' || comp.mode === 'A_DC_10A') {
          const fuse = comp.fuse === null ? Infinity : (comp.fuse ?? ammeterSpec(comp.mode, comp.range).fuse);
          if (exceeds(I, fuse)) {
            state.blown.add(meterFuseId(comp.id));
            events.push({ type: 'fuse-blown', fuseId: meterFuseId(comp.id), current: I });
            events.push({ type: 'ammeter-parallel', meterId: comp.id, current: I });
            changed = true;
          }
        } else if (comp.mode === 'OHM' && !state.clamped.has(comp.id)) {
          const range = resolveRange('OHM', comp.range);
          const u = pass.phi[pass.ta[i]!]! - pass.phi[pass.tb[i]!]!;
          if (Math.abs(u) > ohmOpenVoltage(range)) {
            state.clamped.add(comp.id);
            changed = true;
          }
        }
      }
    }
    if (!changed) break;
  }

  const current = new Float64Array(comps.length);
  const power = new Float64Array(comps.length);
  for (let i = 0; i < comps.length; i++) {
    const a = pass.ta[i]!;
    if (a < 0) continue;
    const b = pass.tb[i]!;
    const iab = pass.iab[i]!;
    // „+ 0“ macht aus −0 eine normale 0
    current[i] = (comps[i]!.kind === 'vsource' ? -iab : iab) + 0;
    // Stromquelle zwischen zwei Inseln: Spannung unbestimmt
    power[i] = pass.island[a] === pass.island[b] ? (pass.phi[a]! - pass.phi[b]!) * iab + 0 : NaN;
  }

  let ok = pass.numericOk && converged;
  if (!converged) {
    events.push({ type: 'no-convergence', detail: 'Newton-Verfahren für die LED ist nicht konvergiert.' });
  }
  if (!pass.numericOk) {
    events.push({ type: 'singular', detail: 'Das Gleichungssystem ist nicht lösbar.' });
    current.fill(NaN);
    power.fill(NaN);
  } else {
    if (pass.loopSources.length > 0) {
      ok = false;
      events.push({
        type: 'singular',
        detail: `Masche aus idealen Spannungsquellen: ${pass.loopSources.join(', ')}`,
      });
    }
    // Kurzschluss: Quellenanschlüsse über ideale Leiter verbunden (oder direkt identisch)
    for (let i = 0; i < comps.length; i++) {
      const comp = comps[i]!;
      if (comp.kind !== 'vsource' || pass.ta[i]! < 0 || comp.U === 0) continue;
      if (pass.ronSets.find(pass.ta[i]!) === pass.ronSets.find(pass.tb[i]!)) {
        events.push({ type: 'short-circuit', sourceId: comp.id, current: current[i]! });
      }
    }
  }

  const groundIsland = pass.island[0]!;
  for (let i = 1; i < nNodes; i++) {
    if (pass.island[i] !== groundIsland) events.push({ type: 'floating-node', node: nodes[i]! });
  }

  return {
    nodes,
    nodeIndex,
    phi: pass.phi,
    island: pass.island,
    groundIsland,
    current,
    power,
    events,
    ok,
    blown: state.blown,
    clamped: state.clamped,
    burnt: state.burnt,
  };
}

/**
 * DC-Arbeitspunkt der Schaltung. Mutiert die Eingabe nie und wirft keine Ausnahmen;
 * Sonderfälle stehen in `events`.
 */
export function solveDC(circuit: Circuit): Solution {
  const c = expandTransformers(circuit);
  const r = solveCore(c);
  const nodeVoltages = new Map<NodeId, number>();
  r.nodes.forEach((node, i) => {
    nodeVoltages.set(node, r.island[i] === r.groundIsland ? r.phi[i]! : NaN);
  });
  const branchCurrents = new Map<ComponentId, number>();
  const power = new Map<ComponentId, number>();
  c.components.forEach((comp, i) => {
    branchCurrents.set(comp.id, r.current[i]!);
    power.set(comp.id, r.power[i]!);
  });
  return { nodeVoltages, branchCurrents, power, events: r.events, ok: r.ok };
}
