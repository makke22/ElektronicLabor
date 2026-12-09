/**
 * Rechenkern des Versuchs „Der Superkondensator“ (ohne React): Abschnitte der Simulation,
 * Strombegrenzung des Netzgeräts, Fehlerfälle und Messwerte. Ein Abschnitt beginnt bei jeder
 * Änderung (Schalter, Netzgerät, Widerstand …) mit den aktuellen Spannungen der Superkondensatoren.
 */
import { supercapScene, type Scene, type SupercapSetup } from '../../circuit-view';
import {
  AMMETER_SHUNT_REAL,
  LED_I_MAX,
  PSU_CURRENT_LIMIT,
  solveTransient,
  SUPERCAP,
  supercapLedCurrent,
  supercapShortCurrent,
} from '../../engine';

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
  /** Netzgerät in der Strombegrenzung (Konstantstrom) bis zu diesem Zeitschritt (0: nie) */
  limitedUntil: number;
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

/** unter dieser Spannung gilt der Supercap als leer (Anzeige der Entladestation) */
const EMPTY_U = 0.05;

/** Widerstand im Entladekreis außer R: realistisch ESR und Amperemeter (nur Abb. 2) */
const innerR = (p: ExperimentParams) =>
  p.realistic ? SUPERCAP.esr + (p.setup === 'discharge' ? AMMETER_SHUNT_REAL : 0) : 0;

/** Kurzschlussstrom beim Entladen ohne Widerstand: I = U / (ESR + R + R_A) */
export const shortCurrent = (p: ExperimentParams, u: number) =>
  supercapShortCurrent(u, p.R + (p.realistic && p.setup === 'discharge' ? AMMETER_SHUNT_REAL : 0));

/** LED-Strom im ersten Augenblick (Kennlinie begrenzt, nicht der ESR) */
export const ledStartCurrent = (p: ExperimentParams, u: number) =>
  supercapLedCurrent(u, p.R, p.uf, p.realistic ? SUPERCAP.esr : 0);

/** Fehler, der schon beim Einschalten feststeht (ohne Rechnung) */
export function faultOnSwitch(p: ExperimentParams, seg: Segment): Fault | null {
  if (!seg.on) return null;
  // Nur das Netzgerät treibt Strom in Sperrrichtung; beim Entladen fließt der Strom nur andersherum
  if (p.reversed && fromSupply(p.setup)) return { kind: 'polarity' };
  const u = Math.abs(seg.u0[0] ?? 0);
  if (p.setup === 'led') {
    const current = ledStartCurrent(p, u);
    return current > LED_I_MAX ? { kind: 'burnt', current } : null;
  }
  if (p.setup === 'discharge' && p.R < 1 && u > EMPTY_U) {
    const current = shortCurrent(p, u);
    return current > SUPERCAP.iContinuous ? { kind: 'short', current } : null;
  }
  return null;
}

const emptyRun = (n: number): Run => ({
  uc: Array.from({ length: n }, () => new Float64Array(STEPS + 1)),
  uTotal: new Float64Array(STEPS + 1),
  i: new Float64Array(STEPS + 1),
  uR: new Float64Array(STEPS + 1),
  limitedUntil: 0,
  ledBurnt: false,
});

/** Widerstand im Ladekreis: R_V und realistisch das Amperemeter (Abb. 1) */
const chargeR = (p: ExperimentParams) => p.R + (p.realistic && p.setup === 'charge' ? AMMETER_SHUNT_REAL : 0);

/**
 * Netzgerät in der Strombegrenzung: Solange (U − U_C) / R mehr als 0,3 A wäre, liefert es konstant
 * 0,3 A (Q = I · t, parallel nach C geteilt). Danach normaler RC-Verlauf ab diesem Zustand.
 * Liefert null, wenn die Begrenzung gar nicht greift.
 */
function limitedRun(p: ExperimentParams, seg: Segment): Run | null {
  const n = capCount(p.setup);
  const series = p.setup === 'series';
  const Rt = chargeR(p);
  const sum = (u: readonly number[]) => (series ? u.reduce((a, b) => a + b, 0) : u[0]!);
  /** ab dieser Gesamtspannung reicht die Spannung des Netzgeräts ohne Begrenzung */
  const uSwitch = p.U - PSU_CURRENT_LIMIT * Rt;
  let u = seg.u0.slice(0, n);
  if (sum(u) >= uSwitch - 1e-12) return null;
  const run = emptyRun(n);
  const Cpar = p.C.slice(0, n).reduce((a, b) => a + b, 0);
  let k = 0;
  for (; k <= STEPS; k++) {
    const total = sum(u);
    if (total >= uSwitch - 1e-12) break;
    for (let j = 0; j < n; j++) run.uc[j]![k] = u[j]!;
    run.uTotal[k] = total;
    run.i[k] = PSU_CURRENT_LIMIT;
    run.uR[k] = PSU_CURRENT_LIMIT * p.R;
    u = u.map((x, j) => x + (PSU_CURRENT_LIMIT * STEP) / (series ? p.C[j]! : Cpar));
    const next = sum(u);
    // Umschaltpunkt genau treffen
    if (next > uSwitch) u = u.map((x) => (x * uSwitch) / next);
  }
  run.limitedUntil = k;
  if (k > STEPS) return run;
  // ohne nennenswerten Widerstand: Spannung steht sofort, kein Strom mehr (τ viel kleiner als ein Zeitschritt)
  const tail = Rt < 0.5 ? null : computeRun(p, { t0: seg.t0 + k * STEP, u0: u, on: true });
  for (let m = k; m <= STEPS; m++) {
    const q = m - k;
    for (let j = 0; j < n; j++) run.uc[j]![m] = tail ? tail.uc[j]![q]! : u[j]!;
    run.uTotal[m] = tail ? tail.uTotal[q]! : sum(u);
    run.i[m] = tail ? tail.i[q]! : 0;
    run.uR[m] = tail ? tail.uR[q]! : 0;
  }
  return run;
}

/** Entladen über sehr kleinen Widerstand (τ unter 20 Zeitschritten): u = u₀ · e^(−t/τ) */
function fastDischarge(p: ExperimentParams, seg: Segment, Rt: number): Run {
  const run = emptyRun(1);
  const tau = Rt * p.C[0]!;
  for (let k = 0; k <= STEPS; k++) {
    const u = (seg.u0[0] ?? 0) * Math.exp((-k * STEP) / tau);
    run.uc[0]![k] = u;
    run.uTotal[k] = u;
    run.i[k] = Math.abs(u) / Rt;
    run.uR[k] = (Math.abs(u) * p.R) / Rt;
  }
  return run;
}

/** Zeitverlauf eines Abschnitts (Startzeit des Abschnitts = 0) */
export function computeRun(p: ExperimentParams, seg: Segment): Run {
  const fault = faultOnSwitch(p, seg);
  const s = fault ? { ...seg, on: false } : seg;
  // ausgeschaltet und ideal: Die Spannung bleibt einfach stehen (ohne Rechnung, Regler bleiben flüssig)
  if (!s.on && !p.realistic) {
    const hold = emptyRun(capCount(p.setup));
    hold.uc.forEach((a, j) => a.fill(s.u0[j] ?? 0));
    hold.uTotal.fill(p.setup === 'series' ? s.u0.reduce((a, b) => a + b, 0) : (s.u0[0] ?? 0));
    return hold;
  }
  if (s.on && fromSupply(p.setup)) {
    const limited = limitedRun(p, s);
    if (limited) return limited;
  }
  if (s.on && p.setup === 'discharge') {
    const Rt = Math.max(p.R, 1e-3) + innerR(p);
    if (Rt * p.C[0]! < 20 * STEP) return fastDischarge(p, s, Rt);
  }
  const scene = sceneOf(p, s);
  const r = solveTransient(scene.circuit, { tEnd: HORIZON, steps: STEPS });
  // Sicherheitsnetz: konvergiert die Rechnung nicht, bleibt der letzte gültige Zustand stehen
  const cEnd = r.nodeVoltages.get('c')?.[STEPS];
  if (cEnd === undefined || !Number.isFinite(cEnd)) {
    const hold = emptyRun(capCount(p.setup));
    hold.uc.forEach((a, j) => a.fill(s.u0[j] ?? 0));
    hold.uTotal.fill(p.setup === 'series' ? s.u0.reduce((a, b) => a + b, 0) : (s.u0[0] ?? 0));
    return hold;
  }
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
    limitedUntil: 0,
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

/** realistisch: fester Zufallswert je Supercap, −20 % … +50 % */
export const randomSupercaps = (): readonly number[] =>
  [0, 1].map(() => Math.round(SUPERCAP.C * (0.8 + Math.random() * 0.7)));
