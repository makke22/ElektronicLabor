/**
 * Rechenkern des Versuchs „Der Superkondensator“ (ohne React): Abschnitte der Simulation,
 * Strombegrenzung des Netzgeräts, Fehlerfälle und Messwerte. Ein Abschnitt beginnt bei jeder
 * Änderung (Schalter, Netzgerät, Widerstand …) mit den aktuellen Spannungen der Superkondensatoren.
 */
import { supercapScene, type Scene, type SupercapSetup } from '../../circuit-view';
import { PSU_CURRENT_LIMIT, solveTransient, SUPERCAP, supercapShortCurrent } from '../../engine';

/** Rechenhorizont eines Abschnitts in s und Zeitschritt in s (τ ≥ 1100 s: Fehler weit unter 0,1 %) */
export const HORIZON = 4 * 3600;
export const STEP = 3;
const STEPS = HORIZON / STEP;

export interface ExperimentParams {
  setup: SupercapSetup;
  /** Netzgerät in V */
  U: number;
  /** Vorwiderstand bzw. Entladewiderstand in Ω, 0 = ohne */
  R: number;
  /** Kapazität je Superkondensator in F */
  C: readonly number[];
  realistic: boolean;
  reversed: boolean;
  /** Durchlassspannung der LED bei 20 mA */
  uf: number;
}

export interface Segment {
  /** Beginn in s Simulationszeit */
  t0: number;
  /** Spannung je Superkondensator zu Beginn */
  u0: readonly number[];
  /** Netzgerät ein bzw. Schalter S zu */
  on: boolean;
}

export interface Run {
  /** Spannung je Superkondensator (Plus gegen Minus) je Zeitschritt */
  uc: Float64Array[];
  /** Spannung am Voltmeter V1 (bei Reihe: über beide, 1–3) */
  uTotal: Float64Array;
  /** Betrag des gemessenen Stroms (Amperemeter, sonst Strom im Kreis) */
  i: Float64Array;
  /** Spannung am Widerstand */
  uR: Float64Array;
  /** Netzgerät in der Strombegrenzung (Konstantstrom) */
  limited: boolean;
  /** LED in diesem Abschnitt durchgebrannt */
  ledBurnt: boolean;
}

export type Fault =
  | { kind: 'polarity' }
  | { kind: 'short'; current: number }
  | { kind: 'burnt'; current: number }
  | { kind: 'damaged'; voltage: number };

export const capCount = (setup: SupercapSetup) => (setup === 'parallel' || setup === 'series' ? 2 : 1);
export const fromSupply = (setup: SupercapSetup) =>
  setup === 'charge' || setup === 'parallel' || setup === 'series';

export function sceneOf(p: ExperimentParams, seg: Segment, burnt = false): Scene {
  return supercapScene({
    setup: p.setup,
    U: p.U,
    R: p.R,
    C: p.C,
    u0: seg.u0,
    on: seg.on,
    realistic: p.realistic,
    reversed: p.reversed,
    uf: p.uf,
    burnt,
  });
}

/** Fehler, der schon beim Einschalten feststeht (ohne Rechnung) */
export function faultOnSwitch(p: ExperimentParams, seg: Segment): Fault | null {
  if (!seg.on) return null;
  if (p.reversed) return { kind: 'polarity' };
  if (!fromSupply(p.setup) && p.R === 0) {
    const current = supercapShortCurrent(seg.u0[0] ?? 0);
    return p.setup === 'led' ? { kind: 'burnt', current } : { kind: 'short', current };
  }
  return null;
}

/** Laden ohne Vorwiderstand: Das Netzgerät liefert 0,3 A, bis die Spannung erreicht ist */
function limitedRun(p: ExperimentParams, seg: Segment): Run {
  const n = capCount(p.setup);
  const uc = Array.from({ length: n }, () => new Float64Array(STEPS + 1));
  const uTotal = new Float64Array(STEPS + 1);
  const i = new Float64Array(STEPS + 1);
  const uR = new Float64Array(STEPS + 1);
  const series = p.setup === 'series';
  const Cpar = p.C.slice(0, n).reduce((a, b) => a + b, 0);
  let u = seg.u0.slice(0, n);
  for (let k = 0; k <= STEPS; k++) {
    const total = series ? u.reduce((a, b) => a + b, 0) : u[0]!;
    const charging = total < p.U - 1e-9;
    for (let j = 0; j < n; j++) uc[j]![k] = u[j]!;
    uTotal[k] = total;
    i[k] = charging ? PSU_CURRENT_LIMIT : 0;
    // nächster Schritt: Q = I · t; parallel teilen sich die Kondensatoren den Strom nach C
    if (charging) {
      u = u.map((x, j) => x + (PSU_CURRENT_LIMIT * STEP) / (series ? p.C[j]! : Cpar));
      const nextTotal = series ? u.reduce((a, b) => a + b, 0) : u[0]!;
      if (nextTotal > p.U) u = u.map((x) => (x * p.U) / nextTotal);
    }
  }
  return { uc, uTotal, i, uR, limited: true, ledBurnt: false };
}

/** Zeitverlauf eines Abschnitts (Startzeit des Abschnitts = 0) */
export function computeRun(p: ExperimentParams, seg: Segment): Run {
  const fault = faultOnSwitch(p, seg);
  const s = fault ? { ...seg, on: false } : seg;
  if (s.on && fromSupply(p.setup) && p.R === 0) return limitedRun(p, s);
  const scene = sceneOf(p, s);
  const r = solveTransient(scene.circuit, { tEnd: HORIZON, steps: STEPS });
  const zero = new Float64Array(STEPS + 1);
  const v = (n: string) => (n === '0' ? zero : (r.nodeVoltages.get(n) ?? zero));
  const series = p.setup === 'series';
  const c = v('c');
  const uc = series ? [c.map((x, k) => x - v('m')[k]!), v('m')] : capCount(p.setup) === 2 ? [c, c] : [c];
  const currentId = p.setup === 'led' ? 'D1' : fromSupply(p.setup) && p.setup !== 'charge' ? 'RV' : 'A1';
  const i = (r.branchCurrents.get(currentId) ?? zero).map(Math.abs);
  const [ra, rb] = fromSupply(p.setup) ? ['1', p.setup === 'charge' ? '2' : 'c'] : ['1', '2'];
  const uR = v(ra).map((x, k) => Math.abs(x - v(rb)[k]!));
  return {
    uc,
    uTotal: c,
    i,
    uR,
    limited: false,
    ledBurnt: r.events.some((e) => e.type === 'led-burnt'),
  };
}

/** Index der Simulationszeit t im Abschnitt */
export function indexAt(seg: Segment, t: number): number {
  return Math.max(0, Math.min(STEPS, Math.round((t - seg.t0) / STEP)));
}

/**
 * Erster Zeitpunkt in (tFrom, tTo], an dem ein Superkondensator die Stoßspannung überschreitet
 * (dann ist er beschädigt). Liefert null, wenn nichts passiert.
 */
export function surgeCrossing(
  run: Run,
  seg: Segment,
  tFrom: number,
  tTo: number,
): { t: number; u: number } | null {
  const k0 = indexAt(seg, tFrom);
  const k1 = indexAt(seg, tTo);
  for (let k = k0; k <= k1; k++) {
    for (const u of run.uc) {
      if (Math.abs(u[k]!) > SUPERCAP.uSurge) return { t: seg.t0 + k * STEP, u: Math.abs(u[k]!) };
    }
  }
  return null;
}

/** Erster Zeitpunkt ab t0 des Abschnitts, an dem die LED unter `limit` fällt (null: nicht im Horizont) */
export function ledOffTime(run: Run, seg: Segment, limit = 0.5e-3): number | null {
  const k = run.i.findIndex((x) => x < limit);
  return k < 0 ? null : seg.t0 + k * STEP;
}

/** Simulationszeit als „m:ss“ bzw. „h:mm:ss“ */
export function clock(t: number): string {
  const s = Math.max(0, Math.floor(t + 1e-6));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = String(s % 60).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${sec}` : `${m}:${sec}`;
}

/** Messzeitpunkte der Tabelle in Minuten */
export function measureMarks(setup: SupercapSetup): number[] {
  if (setup === 'charge' || setup === 'discharge') return [0, 2, 4, 6, 8, 10];
  if (setup === 'parallel' || setup === 'series') return [0, 5];
  return [];
}

/** Tabelle als Text mit Tabulatoren (zum Einfügen in OneNote oder eine Tabellenkalkulation) */
export function toTsv(head: readonly string[], rows: readonly (readonly string[])[]): string {
  return [head, ...rows].map((r) => r.join('\t')).join('\n');
}
