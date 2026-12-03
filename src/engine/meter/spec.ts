/**
 * Kenndaten des Digitalmultimeters (docs/engine-api.md, Abschnitt „Multimeter-Modell“).
 * Wird von der MNA (Innenschaltung) und von readMeter (Anzeige) gemeinsam genutzt.
 */
import type { ComponentId, MeterMode } from '../model/types';

export type ActiveMeterMode = Exclude<MeterMode, 'off'>;

/** Zulässige Bereichsendwerte je Modus in SI */
export const METER_RANGES: Readonly<Record<ActiveMeterMode, readonly number[]>> = {
  V_DC: [0.2, 2, 20, 200, 600],
  A_DC_mA: [0.0002, 0.002, 0.02, 0.2],
  A_DC_10A: [10],
  OHM: [200, 2000, 20e3, 200e3, 2e6, 20e6],
};

/** Innenwiderstand im Spannungsmodus */
export const VOLTMETER_R = 10e6;
/** Interne Sicherung der mA-Buchse; der Shunt hängt vom Bereich ab (siehe ammeterSpec) */
export const FUSE_MA = 0.2;
/** Shunt und interne Sicherung im 10-A-Modus */
export const SHUNT_10A = 0.01;
export const FUSE_10A = 10;
/** Ab dieser Fremdspannung zwischen den Prüfspitzen meldet die Ohmmessung einen Fehler */
export const OHM_FOREIGN_VOLTAGE = 0.1;
/** Mindest-Leerlaufspannung der Ohm-Prüfquelle */
export const OHM_MIN_OPEN_VOLTAGE = 3;
/** 3½ Stellen: höchstens 1999 von 2000 Digits */
export const MAX_COUNTS = 1999;
export const FULL_COUNTS = 2000;

/** Prüft, ob `range` (mit Rundungstoleranz) ein zulässiger Bereich des Modus ist. */
export function isValidRange(mode: ActiveMeterMode, range: number): boolean {
  return METER_RANGES[mode].some((r) => Math.abs(r - range) <= r * 1e-9);
}

/**
 * Bereich, mit dem gerechnet wird: jeder positive endliche Wert wird übernommen,
 * sonst der größte Bereich des Modus (sicherer Fallback).
 */
export function resolveRange(mode: ActiveMeterMode, range: number): number {
  if (Number.isFinite(range) && range > 0) return range;
  const list = METER_RANGES[mode];
  return list[list.length - 1]!;
}

/** Prüfströme ab 2 kΩ je Dekade */
const OHM_CURRENTS: readonly number[] = [1e-3, 1e-4, 1e-5, 1e-6, 1e-7];

/**
 * Prüfstrom der Ohmmessung je Bereich: 200 Ω und 2 kΩ: 1 mA, 20 kΩ: 100 µA, 200 kΩ: 10 µA,
 * 2 MΩ: 1 µA, 20 MΩ: 100 nA. Damit liegt die Messspannung bei Vollausschlag bei 0,2 bis 2 V.
 * Andere Bereichswerte bekommen den Strom des nächstgrößeren Normbereichs.
 */
export function ohmTestCurrent(range: number): number {
  if (range <= 2000 * (1 + 1e-9)) return 1e-3;
  // je Dekade über 2 kΩ ein Zehntel des Stroms
  const decades = Math.ceil(Math.log10(range / 2000) - 1e-9);
  return OHM_CURRENTS[Math.min(decades, OHM_CURRENTS.length - 1)]!;
}

/**
 * Begrenzte Leerlaufspannung der Prüfquelle. Sie liegt immer deutlich über der Spannung
 * bei Bereichsendwert (Faktor 1,5), damit eine begrenzte Quelle sicher „OL“ bedeutet.
 */
export function ohmOpenVoltage(range: number): number {
  return Math.max(OHM_MIN_OPEN_VOLTAGE, 1.5 * ohmTestCurrent(range) * range);
}

/**
 * Shunt-Widerstand und Nennstrom der internen Sicherung im Strommodus.
 * mA-Buchse: Spannungsabfall bei Vollausschlag 0,2 V, also Shunt = 0,2 V / Bereich
 * (200 µA: 1 kΩ, 2 mA: 100 Ω, 20 mA: 10 Ω, 200 mA: 1 Ω).
 */
export function ammeterSpec(mode: 'A_DC_mA' | 'A_DC_10A', range: number): { shunt: number; fuse: number } {
  if (mode === 'A_DC_10A') return { shunt: SHUNT_10A, fuse: FUSE_10A };
  const r = resolveRange('A_DC_mA', range);
  // auf eine Zehnerpotenz runden, damit 0,2/0,02 exakt 10 ergibt
  return { shunt: Number((0.2 / r).toPrecision(12)), fuse: FUSE_MA };
}

/** Id der internen Sicherung eines Messgeräts */
export function meterFuseId(meterId: ComponentId): ComponentId {
  return `${meterId}:fuse`;
}
