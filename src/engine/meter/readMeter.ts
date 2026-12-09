/**
 * Anzeige des Digitalmultimeters (3½ Stellen). Das Messgerät ist Teil der Schaltung und wird
 * mit seiner Innenschaltung mitgerechnet (docs/engine-api.md, „Multimeter-Modell“).
 */
import { expandTransformers } from '../model/transformer';
import type { Circuit, Meter, MeterReading, SimEvent } from '../model/types';
import { solveCore, type CoreResult } from '../mna/solve';
import { siPrefix } from '../units/prefix';
import {
  FULL_COUNTS,
  MAX_COUNTS,
  OHM_FOREIGN_VOLTAGE,
  meterFuseId,
  ohmTestCurrent,
  resolveRange,
  type ActiveMeterMode,
} from './spec';

interface DisplaySpec {
  /** Faktor der Anzeigeeinheit (z. B. 1e-3 für mA) */
  factor: number;
  unit: string;
  decimals: number;
}

const BASE_UNIT: Readonly<Record<ActiveMeterMode, string>> = {
  V_DC: 'V',
  A_DC_mA: 'A',
  A_DC_10A: 'A',
  OHM: 'Ω',
};

/**
 * Anzeigeeinheit und Dezimalstellen aus dem Bereich: Die Auflösung ist die kleinste
 * Zehnerpotenz ≥ Bereich/2000 (2 V → 0,001 V, 200 mA → 0,1 mA, 600 V → 1 V, 10 A → 0,01 A).
 */
export function displaySpec(mode: ActiveMeterMode, range: number): DisplaySpec {
  const p = siPrefix(range);
  const inUnit = range / p.factor;
  const exp = Math.ceil(Math.log10(inUnit / FULL_COUNTS) - 1e-9);
  return { factor: p.factor, unit: p.symbol + BASE_UNIT[mode], decimals: Math.max(0, -exp) };
}

/** Zahl so formatieren, wie das Display sie zeigt (Dezimalpunkt, keine „-0.00“) */
export function formatDisplay(value: number, spec: DisplaySpec): string {
  const s = (value / spec.factor).toFixed(spec.decimals);
  return Number(s) === 0 ? s.replace('-', '') : s;
}

/** Überlauf: mehr als 1999 Digits (kleine Toleranz gegen Rundungsfehler des Lösers) */
export function isOverload(value: number, range: number): boolean {
  return Math.abs(value) > ((range * MAX_COUNTS) / FULL_COUNTS) * (1 + 1e-9);
}

const BLANK: MeterReading = { display: '', value: NaN, unit: '', overload: false, events: [] };

/** Ereignisse des Lösers, die dieses Messgerät betreffen */
function meterEvents(r: CoreResult, meterId: string): SimEvent[] {
  const fuseId = meterFuseId(meterId);
  return r.events.filter(
    (e) =>
      (e.type === 'fuse-blown' && e.fuseId === fuseId) ||
      (e.type === 'ammeter-parallel' && e.meterId === meterId),
  );
}

/** Spannung zwischen zwei Knoten; Knoten in verschiedenen Inseln haben keine definierte Spannung (→ 0). */
function voltageBetween(r: CoreResult, plus: string, com: string): number {
  const a = r.nodeIndex.get(plus)!;
  const b = r.nodeIndex.get(com)!;
  if (r.island[a] !== r.island[b]) return 0;
  return r.phi[a]! - r.phi[b]!;
}

/**
 * Liest die Anzeige des Messgeräts `meterId`. Wirft nie; unbekannte Id oder `off` → leeres Display.
 */
export function readMeter(circuit: Circuit, meterId: string): MeterReading {
  const c = expandTransformers(circuit);
  const index = c.components.findIndex((x) => x.id === meterId && x.kind === 'meter');
  if (index < 0) return { ...BLANK, events: [] };
  const meter = c.components[index] as Meter;
  if (meter.mode === 'off') return { ...BLANK, events: [] };

  const mode = meter.mode;
  const range = resolveRange(mode, meter.range);
  const spec = displaySpec(mode, range);
  const events: SimEvent[] = [];

  const overload = (): MeterReading => {
    events.push({ type: 'meter-overload', meterId });
    return { display: 'OL', value: NaN, unit: spec.unit, overload: true, events };
  };
  const show = (value: number): MeterReading => {
    if (!Number.isFinite(value))
      return { display: 'Err', value: NaN, unit: spec.unit, overload: false, events };
    if (isOverload(value, range)) return overload();
    return { display: formatDisplay(value, spec), value, unit: spec.unit, overload: false, events };
  };

  // Nicht angeschlossene Messleitung
  if (meter.plus === null || meter.com === null) {
    return mode === 'OHM' ? overload() : show(0);
  }
  const plus = meter.plus;
  const com = meter.com;

  if (mode === 'OHM') {
    // Fremdspannung prüfen: Schaltung mit ausgeschaltetem Messgerät rechnen (Kopie, keine Mutation)
    const offCircuit: Circuit = {
      ...c,
      components: c.components.map((x, i) => (i === index ? { ...meter, mode: 'off' as const } : x)),
    };
    const off = solveCore(offCircuit);
    const foreign = voltageBetween(off, plus, com);
    if (Math.abs(foreign) > OHM_FOREIGN_VOLTAGE) {
      events.push({ type: 'ohm-under-voltage', meterId, voltage: foreign });
      return { display: 'Err', value: NaN, unit: spec.unit, overload: false, events };
    }
    const r = solveCore(c);
    // Begrenzte Prüfquelle bedeutet: Widerstand weit über dem Bereich (oder offen)
    if (r.clamped.has(meterId)) return overload();
    return show(voltageBetween(r, plus, com) / ohmTestCurrent(range));
  }

  const r = solveCore(c);
  if (mode === 'V_DC') return show(voltageBetween(r, plus, com));

  // Strommodus
  events.push(...meterEvents(r, meterId));
  if (r.blown.has(meterFuseId(meterId))) return show(0);
  return show(r.current[index]!);
}
