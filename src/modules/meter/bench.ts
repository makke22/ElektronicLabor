/**
 * Messplatz des Multimeter-Moduls: Zustand, Übergänge (mit Gerätesicherung, die durchgebrannt
 * bleibt, bis man sie ersetzt), Einordnung der Messung und Messaufträge. Ohne React – testbar.
 */
import { meterBenchScene, type ProbePointId } from '../../circuit-view';
import { METER_RANGES, readMeter, type MeterMode, type MeterReading } from '../../engine';
import { R_VALUES } from '../shared/rValues';

/** Stellung des Drehschalters (mit passender Buchse für die rote Leitung) */
export type MeterFunction = 'off' | 'V' | 'mA' | 'A10' | 'OHM';
export type CurrentSocket = 'mA' | 'A10';
export type FuseReason = 'parallel' | 'overcurrent';
export type GoalId = 'u-r1' | 'u-src' | 'i' | 'r2';

export const MODE: Record<MeterFunction, MeterMode> = {
  off: 'off',
  V: 'V_DC',
  mA: 'A_DC_mA',
  A10: 'A_DC_10A',
  OHM: 'OHM',
};

/** Bereiche je Stellung (leer bei „Aus“) */
export function rangesOf(f: MeterFunction): readonly number[] {
  return f === 'off' ? [] : METER_RANGES[MODE[f] as Exclude<MeterMode, 'off'>];
}

export interface BenchState {
  U: number;
  /** Indizes in R_VALUES */
  r1: number;
  r2: number;
  sourceOn: boolean;
  bridge: boolean;
  red: ProbePointId | null;
  black: ProbePointId | null;
  func: MeterFunction;
  /** gewählter Bereich je Stellung (Index in rangesOf) */
  rangeIdx: Record<MeterFunction, number>;
  /** durchgebrannte Gerätesicherung je Strombuchse und warum */
  blown: Record<CurrentSocket, FuseReason | null>;
  done: readonly GoalId[];
}

const idx = (r: number) => Math.max(0, R_VALUES.indexOf(r));

export const INITIAL: BenchState = {
  U: 9,
  r1: idx(1000),
  r2: idx(2200),
  sourceOn: true,
  bridge: true,
  red: null,
  black: null,
  func: 'V',
  // V: 20 V, mA: 200 mA, 10 A, Ω: 2 kΩ
  rangeIdx: { off: 0, V: 2, mA: 3, A10: 0, OHM: 1 },
  blown: { mA: null, A10: null },
  done: [],
};

export const rOf = (i: number) => R_VALUES[i] ?? 100;
export const isCurrent = (f: MeterFunction): f is CurrentSocket => f === 'mA' || f === 'A10';
export const rangeOf = (s: BenchState) => rangesOf(s.func)[s.rangeIdx[s.func]] ?? 0;

/** Schaltung mit Multimeter; eine durchgebrannte Sicherung trennt die Strombuchse (rote Leitung offen) */
export function benchScene(s: BenchState, U = s.U) {
  const dead = isCurrent(s.func) && s.blown[s.func] !== null;
  return meterBenchScene({
    U,
    R1: rOf(s.r1),
    R2: rOf(s.r2),
    sourceOn: s.sourceOn,
    bridge: s.bridge,
    meter: { plus: dead ? null : s.red, com: s.black, mode: MODE[s.func], range: rangeOf(s) },
  });
}

const readings = new WeakMap<BenchState, MeterReading>();

/** Anzeige zum Zustand; je Zustandsobjekt nur einmal gelöst (Frame-Budget) */
export function readBench(s: BenchState): MeterReading {
  let r = readings.get(s);
  if (!r) {
    r = readMeter(benchScene(s).circuit, 'M1');
    readings.set(s, r);
  }
  return r;
}

/** Elektrischer Knoten eines Messpunkts; mit gesteckter Brücke sind B und C derselbe Knoten */
function nodeOf(s: BenchState, p: ProbePointId): string {
  if (p === 'A') return '1';
  if (p === 'D') return '0';
  if (p === 'B') return 'a';
  return s.bridge ? 'a' : 'b';
}

export type Span = 'R1' | 'R2' | 'source' | 'gap' | 'mixed' | 'same' | 'open';

/** Wozwischen die Messspitzen liegen (unabhängig von der Polung) */
export function spanOf(s: BenchState): Span {
  if (s.red === null || s.black === null) return 'open';
  const pair = [nodeOf(s, s.red), nodeOf(s, s.black)].sort().join('');
  if (pair[0] === pair[1]) return 'same';
  switch (pair) {
    case '1a':
      return 'R1';
    case '0a':
      // gezogene Brücke: B hängt nur noch über R₁ an der Quelle
      return s.bridge ? 'R2' : 'mixed';
    case '0b':
      return 'R2';
    case '01':
      return 'source';
    case 'ab':
      return 'gap';
    default:
      return 'mixed'; // „1b“ gibt es nur mit gezogener Brücke: R₁ und die Lücke
  }
}

const SPAN_TEXT: Record<Span, string> = {
  R1: 'an R₁',
  R2: 'an R₂',
  source: 'an der Quelle (über R₁ und R₂)',
  gap: 'in der Lücke der Drahtbrücke',
  mixed: 'über ein Bauteil und die offene Lücke',
  same: 'zweimal am selben Punkt',
  open: '',
};

/** Liegt das Messgerät in Reihe (in der Lücke der gezogenen Brücke)? */
export const inSeries = (s: BenchState) => !s.bridge && spanOf(s) === 'gap';
/** Messgerät liegt bei gezogener Brücke im Kreis – genau in der Lücke oder über ein Bauteil und die Lücke */
export const inLoop = (s: BenchState) => !s.bridge && (spanOf(s) === 'gap' || spanOf(s) === 'mixed');

/* ───────────── Übergänge ───────────── */

export type BenchAction =
  | {
      type: 'set';
      patch: Partial<Pick<BenchState, 'U' | 'r1' | 'r2' | 'sourceOn' | 'bridge' | 'red' | 'black' | 'func'>>;
    }
  | { type: 'range'; index: number }
  | { type: 'replace-fuse' }
  | { type: 'reset' };

export interface Transition {
  state: BenchState;
  /** gerade durchgebrannte Sicherung */
  blew: FuseReason | null;
  /** gerade erfüllte Messaufträge */
  achieved: GoalId[];
}

export function step(prev: BenchState, action: BenchAction): Transition {
  let s: BenchState;
  switch (action.type) {
    case 'set':
      s = { ...prev, ...action.patch };
      break;
    case 'range':
      s = { ...prev, rangeIdx: { ...prev.rangeIdx, [prev.func]: action.index } };
      break;
    case 'replace-fuse':
      s = isCurrent(prev.func) ? { ...prev, blown: { ...prev.blown, [prev.func]: null } } : prev;
      break;
    case 'reset':
      s = { ...INITIAL, done: prev.done };
      break;
  }
  let blew: FuseReason | null = null;
  const reading = readBench(s);
  if (isCurrent(s.func) && s.blown[s.func] === null && reading.events.some((e) => e.type === 'fuse-blown')) {
    blew = inLoop(s) ? 'overcurrent' : 'parallel';
    s = { ...s, blown: { ...s.blown, [s.func]: blew } };
  }
  const now = blew ? readBench(s) : reading;
  const achieved = GOALS.filter((g) => !s.done.includes(g.id) && g.test(s, now)).map((g) => g.id);
  if (achieved.length) s = { ...s, done: [...s.done, ...achieved] };
  return { state: s, blew, achieved };
}

/* ───────────── Messaufträge ───────────── */

const valid = (r: MeterReading) => !r.overload && Number.isFinite(r.value) && r.display !== 'Err';
/** Die Anzeige zeigt mehr als lauter Nullen (sonst ist der Wert für den Bereich zu klein) */
export const showsValue = (r: MeterReading) => valid(r) && Number(r.display) !== 0;

export interface Goal {
  id: GoalId;
  /** Auftrag (RichText) */
  text: string;
  /** Rückmeldung, wenn erfüllt */
  done: string;
  test: (s: BenchState, r: MeterReading) => boolean;
}

export const GOALS: readonly Goal[] = [
  {
    id: 'u-r1',
    text: 'Miss die Spannung $U_1$ an $R_1$.',
    done: 'Spannung an R₁ gemessen: Das Voltmeter liegt parallel zum Bauteil.',
    test: (s, r) => s.func === 'V' && s.sourceOn && spanOf(s) === 'R1' && showsValue(r) && r.value > 0,
  },
  {
    id: 'u-src',
    text: 'Miss die Quellenspannung $U$.',
    done: 'Quellenspannung gemessen.',
    test: (s, r) => s.func === 'V' && s.sourceOn && spanOf(s) === 'source' && showsValue(r) && r.value > 0,
  },
  {
    id: 'i',
    text: 'Miss den Strom $I$.',
    done: 'Strom gemessen: Das Amperemeter liegt in Reihe, in der Lücke der Drahtbrücke.',
    test: (s, r) => isCurrent(s.func) && s.sourceOn && inSeries(s) && showsValue(r) && r.value > 0,
  },
  {
    id: 'r2',
    text: 'Miss den Widerstand $R_2$.',
    done: 'R₂ gemessen – spannungsfrei, so wie es sein muss.',
    test: (s, r) => s.func === 'OHM' && (!s.sourceOn || !s.bridge) && spanOf(s) === 'R2' && showsValue(r),
  },
];

/* ───────────── Einordnung der Messung ───────────── */

export type AdviceKind =
  | 'meter-off'
  | 'fuse'
  | 'probe-missing'
  | 'same-point'
  | 'bridge-in'
  | 'ohm-in-circuit'
  | 'ammeter-bypass'
  | 'zero'
  | 'ohm-under-voltage'
  | 'overload'
  | 'ammeter-parallel'
  | 'voltmeter-in-series'
  | 'leads-swapped'
  | 'range-too-large'
  | 'ok';

export interface Advice {
  kind: AdviceKind;
  /** was gerade gemessen wird, z. B. „Spannung an R₁“ (nur bei sinnvoller Messung) */
  what?: string;
  /** Spannung an den Messspitzen bei „ohm-under-voltage“ */
  voltage?: number;
}

const QUANTITY: Record<MeterFunction, string> = {
  off: '',
  V: 'Spannung',
  mA: 'Strom',
  A10: 'Strom',
  OHM: 'Widerstand',
};

/** Die wichtigste Rückmeldung zur aktuellen Messung (eine, nach Vorrang) */
export function adviceFor(s: BenchState, r: MeterReading): Advice {
  if (s.func === 'off') return { kind: 'meter-off' };
  if (isCurrent(s.func) && s.blown[s.func] !== null) return { kind: 'fuse' };
  const span = spanOf(s);
  if (span === 'open') return { kind: 'probe-missing' };
  if (span === 'same') {
    // B und C sind verschiedene Punkte, aber durch die Brücke verbunden
    const pair = [s.red, s.black].sort().join('');
    return pair === 'BC' ? { kind: 'bridge-in' } : { kind: 'same-point' };
  }
  const under = r.events.find((e) => e.type === 'ohm-under-voltage');
  if (under && under.type === 'ohm-under-voltage')
    return { kind: 'ohm-under-voltage', voltage: under.voltage };
  if (r.overload) return { kind: 'overload' };
  // B2: Quelle hängt noch an der Schaltung – auch bei 0 V misst das Ohmmeter Parallelzweige mit
  if (s.func === 'OHM' && s.sourceOn && s.bridge) return { kind: 'ohm-in-circuit' };
  if (isCurrent(s.func) && span === 'mixed') return { kind: 'ammeter-bypass' };
  if (isCurrent(s.func) && !inSeries(s)) return { kind: 'ammeter-parallel' };
  if (s.func === 'V' && inLoop(s)) return { kind: 'voltmeter-in-series' };
  if (r.value < 0) return { kind: 'leads-swapped' };
  const what =
    s.func === 'OHM' && span === 'source'
      ? 'den Gesamtwiderstand R₁ + R₂'
      : `${QUANTITY[s.func]} ${SPAN_TEXT[span]}`;
  // B1/K4: Anzeige bleibt bei 0 – keine Spannung, kein Strom oder Bereich zu groß
  if (Number(r.display) === 0) return { kind: 'zero', what };
  // Bereich zu groß: Ein kleinerer Bereich würde den Wert noch ohne OL zeigen
  const list = rangesOf(s.func);
  const i = s.rangeIdx[s.func];
  if (i > 0 && Math.abs(r.value) > 0 && Math.abs(r.value) < list[i - 1]! * 0.95) {
    return { kind: 'range-too-large', what };
  }
  return { kind: 'ok', what };
}
