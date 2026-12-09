/**
 * Datenmodell der Schaltung (ADR 0001/0002, docs/PLAN.md § 3).
 * Alle Größen in SI-Grundeinheiten: V, A, Ω, F, H, s, Hz.
 */

export type NodeId = string;
export type ComponentId = string;

/** Bezugsknoten (Masse). Jede Schaltung muss ihn enthalten. */
export const GROUND: NodeId = '0';

export interface Resistor {
  kind: 'resistor';
  id: ComponentId;
  a: NodeId;
  b: NodeId;
  /** Widerstand in Ω, > 0 */
  R: number;
}

/** Ideale Spannungsquelle mit optionalem Innenwiderstand Ri (in Reihe). U = φ(pos) − φ(neg) bei Leerlauf. */
export interface VoltageSource {
  kind: 'vsource';
  id: ComponentId;
  pos: NodeId;
  neg: NodeId;
  U: number;
  /** Innenwiderstand in Ω, Standard 0 (ideal) */
  Ri?: number;
  /** Wechselspannungsquelle (Funktionsgenerator): nur für die Darstellung, U als Effektivwert in solveAC */
  ac?: boolean;
}

/** Ideale Stromquelle: I fließt innerhalb der Quelle von `from` nach `to` (außen also aus `to` heraus). */
export interface CurrentSource {
  kind: 'isource';
  id: ComponentId;
  from: NodeId;
  to: NodeId;
  I: number;
}

export interface Switch {
  kind: 'switch';
  id: ComponentId;
  a: NodeId;
  b: NodeId;
  closed: boolean;
}

/** Drahtbrücke. `removed: true` = gezogen (offen), z. B. um ein Amperemeter einzusetzen. */
export interface Wire {
  kind: 'wire';
  id: ComponentId;
  a: NodeId;
  b: NodeId;
  removed?: boolean;
}

/** Schmelzsicherung: leitend (sehr kleiner Widerstand) bis |I| > Irated, dann offen. */
export interface Fuse {
  kind: 'fuse';
  id: ComponentId;
  a: NodeId;
  b: NodeId;
  /** Nennstrom in A */
  Irated: number;
  blown?: boolean;
}

/**
 * Leuchtdiode: Anode `a`, Katode `b`. Durchlassrichtung a → b. Shockley-Kennlinie (engine/led/spec).
 * `burnt: true` = durchgebrannt (offen). Über dem Höchststrom brennt sie in der Rechnung durch
 * (Ereignis `led-burnt`); die UI merkt sich das in `burnt`, bis die LED ersetzt wird.
 */
export interface Led {
  kind: 'led';
  id: ComponentId;
  a: NodeId;
  b: NodeId;
  color: 'red' | 'green' | 'blue';
  /** Durchlassspannung bei 20 mA in V; ersetzt den Wert der Farbe (engine/led/spec) */
  uf?: number;
  burnt?: boolean;
}

/**
 * Kondensator: Kapazität C in F, Anfangsspannung u0 = φ(a) − φ(b) in V (Standard 0).
 * Im Gleichstrom-Arbeitspunkt (solveDC) ist er offen; den zeitlichen Verlauf liefert solveTransient.
 */
export interface Capacitor {
  kind: 'capacitor';
  id: ComponentId;
  a: NodeId;
  b: NodeId;
  C: number;
  u0?: number;
  /** gepolt (Elko, Superkondensator): nur für die Darstellung („+“ am Pluspol `a`) */
  polarized?: boolean;
}

/**
 * Spule (ideal, ohne Wicklungswiderstand): Induktivität L in H, Anfangsstrom i0 von a nach b in A
 * (Standard 0). Im Gleichstrom-Arbeitspunkt (solveDC) ist sie ein Kurzschluss; den zeitlichen
 * Verlauf liefert solveTransient.
 */
export interface Inductor {
  kind: 'inductor';
  id: ComponentId;
  a: NodeId;
  b: NodeId;
  L: number;
  i0?: number;
}

/**
 * Transformator mit Primärwicklung p1–p2 (N1 Windungen) und Sekundärwicklung s1–s2 (N2 Windungen);
 * p1 und s1 sind die gleichsinnigen Wicklungsanfänge (Punkt im Schaltzeichen).
 *
 * Ohne weitere Angaben ideal: u1/u2 = N1/N2 = ü, N1·i1 = N2·i2. Realistisches Ersatzschaltbild:
 * Wicklungswiderstände R1/R2, Selbstinduktivität L1 der Primärwicklung (L2 = L1·(N2/N1)²),
 * Kopplungsfaktor k (Streuung, Standard 1) und Eisenverlustwiderstand RFe parallel zur Primärwicklung.
 * Nur im Wechselstrom (solveAC) koppelt er; im Gleichstrom und in solveTransient sind die beiden
 * Wicklungen getrennte Widerstände R1 bzw. R2 (ohne Angabe ein Draht), weil sich der Fluss nicht ändert.
 */
export interface Transformer {
  kind: 'transformer';
  id: ComponentId;
  p1: NodeId;
  p2: NodeId;
  s1: NodeId;
  s2: NodeId;
  N1: number;
  N2: number;
  R1?: number;
  R2?: number;
  L1?: number;
  k?: number;
  RFe?: number;
}

export type MeterMode = 'off' | 'V_DC' | 'A_DC_mA' | 'A_DC_10A' | 'OHM';

/**
 * Digitalmultimeter (3½ Stellen). Wird zwischen `plus` (rote Leitung, Buchse VΩ bzw. mA/10 A)
 * und `com` (schwarze Leitung) geschaltet. Messbereich `range` als Bereichsendwert in SI,
 * z. B. 20 für 20 V, 0.2 für 200 mA, 2000 für 2 kΩ.
 */
export interface Meter {
  kind: 'meter';
  id: ComponentId;
  plus: NodeId | null;
  com: NodeId | null;
  mode: MeterMode;
  range: number;
  /** Strommessung: eigener Innenwiderstand in Ω statt des Werts nach Bereich (0 = ideales Amperemeter) */
  shunt?: number;
  /** Strommessung: Nennstrom der internen Sicherung in A statt nach Bereich; `null` = ohne Sicherung */
  fuse?: number | null;
}

export type Component =
  | Resistor
  | VoltageSource
  | CurrentSource
  | Switch
  | Wire
  | Fuse
  | Led
  | Capacitor
  | Inductor
  | Meter
  | Transformer;
export type ComponentKind = Component['kind'];

export interface Circuit {
  id: string;
  components: Component[];
}

/** Ereignisse, die die UI freundlich erklärt (Texte liefert src/content, nicht die Engine). */
export type SimEvent =
  | { type: 'short-circuit'; sourceId: ComponentId; current: number }
  | { type: 'fuse-blown'; fuseId: ComponentId; current: number }
  | { type: 'floating-node'; node: NodeId }
  | { type: 'singular'; detail: string }
  | { type: 'meter-overload'; meterId: ComponentId }
  | { type: 'ohm-under-voltage'; meterId: ComponentId; voltage: number }
  | { type: 'ammeter-parallel'; meterId: ComponentId; current: number }
  | { type: 'led-burnt'; ledId: ComponentId; current: number }
  | { type: 'no-convergence'; detail: string };

export interface Solution {
  /** Knotenpotentiale gegen GROUND in V (GROUND = 0). Knoten ohne Verbindung zu einer Quelle: NaN. */
  nodeVoltages: Map<NodeId, number>;
  /**
   * Bauteilströme in A. Resistor/Switch/Wire/Fuse/Led/Capacitor: positiv von a nach b.
   * vsource: positiv bei Abgabe (in der Quelle von neg nach pos). Details: docs/engine-api.md.
   */
  branchCurrents: Map<ComponentId, number>;
  /** Umgesetzte Leistung in W je Bauteil (Verbraucher > 0, Quelle liefert < 0). */
  power: Map<ComponentId, number>;
  events: SimEvent[];
  /** true, wenn das lineare Gleichungssystem lösbar war */
  ok: boolean;
}

/** Anzeige des Multimeters */
export interface MeterReading {
  /** Text auf dem Display, z. B. "9.00", "OL", "-0.123", "" (aus). Dezimalpunkt wie auf echten Geräten. */
  display: string;
  /** gemessener Wert in SI (NaN bei OL / aus) */
  value: number;
  /** Einheit auf dem Display: "V" | "mV" | "A" | "mA" | "µA" | "Ω" | "kΩ" | "MΩ" | "" */
  unit: string;
  overload: boolean;
  events: SimEvent[];
}
