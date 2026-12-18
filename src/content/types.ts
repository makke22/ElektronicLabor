/**
 * Inhaltstypen für Erklären, Entdecken und Üben (docs/PLAN.md § 7).
 *
 * ## Inline-Auszeichnung in Texten
 *
 * Alle Textfelder (`text`, `items`, `prompt`, `hints`, `solution`, Fehlertexte …) sind einfache Strings
 * mit genau zwei Auszeichnungen:
 *
 * - `$…$` – Inline-Formel in KaTeX-Syntax, z. B. `$U = R \cdot I$`. Ein `$` im Fließtext ist nicht erlaubt.
 * - `**…**` – fett, z. B. `**Der Strom ist überall gleich.**` (nicht innerhalb von `$…$`).
 *
 * Zerlegen mit `parseInline` aus `./markup`.
 *
 * Alle Zahlenwerte (`value`, `expected`, `U`, `R`) sind SI-Grundeinheiten (V, A, Ω, W).
 */
import type { MixedTopology, SimEvent } from '../engine';

export type NoteVariant = 'info' | 'hint' | 'warning';

export type Block =
  | { type: 'p'; text: string }
  /** abgesetzte Formel: `tex` (KaTeX, Display-Modus), `spoken` für Screenreader */
  | { type: 'formula'; tex: string; spoken: string }
  | { type: 'example'; title: string; text: string }
  | { type: 'note'; variant: NoteVariant; text: string }
  | { type: 'list'; items: string[] };

export interface ExplainSection {
  id: string;
  title: string;
  body: Block[];
}

/** Forscherauftrag für die Entdecken-Ansicht */
export interface DiscoverTask {
  id: string;
  /** Handlungsanregung, z. B. „Verdopple R – was passiert mit I?“ */
  task: string;
  /** erwartete Beobachtung (wird nach dem Ausprobieren aufgedeckt) */
  observation: string;
}

/** SI-Grundeinheit einer Lücke */
export type BaseUnit =
  'A' | 'V' | 'Ω' | 'W' | 'F' | 'H' | 's' | 'J' | 'C' | 'Hz' | 'VA' | 'N' | 'T' | 'Wb' | 'A/m' | 'm' | 'm/s';

export interface Gap {
  id: string;
  /** KaTeX-fähiges Label, z. B. 'I', 'I_2', 'R_\\text{ges}' */
  label: string;
  /** SI-Grundeinheit des Sollwerts */
  unit: BaseUnit;
  /**
   * Einheit, die das Eingabefeld anzeigt, z. B. 'mA' oder 'kΩ'.
   * Eine Zahl **ohne** Einheit gilt dann in dieser Einheit (nicht in der Grundeinheit).
   */
  displayUnit?: string;
  /** Sollwert in SI */
  expected: number;
  /** zulässiger relativer Fehler, Standard 0,02 (±2 %) */
  tolerance: number;
}

export interface GivenValue {
  /** KaTeX-Formelzeichen, z. B. 'R_1' */
  symbol: string;
  /** Wert in SI */
  value: number;
  /** SI-Grundeinheit; leer für eine Zahl ohne Einheit (Windungszahl, Übersetzungsverhältnis) */
  unit: BaseUnit | '';
  /** signifikante Stellen der Anzeige (Standard 3), z. B. 4 für eine Zeit, die im Text genauer steht */
  digits?: number;
}

export type CircuitKind = 'ohm' | 'series' | 'parallel' | 'mixed';

export interface ExerciseCircuit {
  kind: CircuitKind;
  /** Quellenspannung in V */
  U: number;
  /** Widerstände in Ω (Reihenfolge = R₁, R₂, …) */
  R: number[];
  /** nur bei `kind: 'mixed'`: Grundschaltung (z. B. R₁ in Reihe mit R₂ ∥ R₃) */
  topology?: MixedTopology;
}

export interface Exercise {
  /** `${templateId}-${seed}` */
  id: string;
  seed: number;
  prompt: string;
  given: GivenValue[];
  gaps: Gap[];
  /** gestufte Tipps: 1. welche Formel, 2. Zwischenschritt, 3. … */
  hints: string[];
  /** Lösungsweg-Schritte für den Lehrermodus (KaTeX erlaubt) */
  solution: string[];
  circuit?: ExerciseCircuit;
}

export type Level = 1 | 2 | 3;

export interface ExerciseTemplate {
  id: string;
  moduleId: string;
  title: string;
  level: Level;
  /** deterministisch: gleicher Seed → gleiche Aufgabe */
  generate(seed: number): Exercise;
}

/** Schlüssel der Fehlertexte = Typen der Simulationsereignisse */
export type SimEventType = SimEvent['type'];

/**
 * Fehlertexte je Ereignis. Platzhalter `{current}` und `{voltage}` werden von `eventMessage`
 * mit dem formatierten Wert aus dem Ereignis ersetzt.
 */
export type ErrorTexts = Record<SimEventType, string>;

export interface ModuleContent {
  id: string;
  title: string;
  explain: ExplainSection[];
  discover: DiscoverTask[];
  exercises: ExerciseTemplate[];
  errors: ErrorTexts;
}
