/**
 * Szenenmodell (ADR 0003): Netzliste + Schaltplan-Layout aus einer Hand.
 *
 * Koordinaten sind SVG-Nutzereinheiten im 8-pt-Raster (alle Werte Vielfache von 8).
 * Zweipolige Bauteile haben einen Anschlussabstand von PART_SPAN; `at` ist die Mitte.
 * Bei `rotation: 0` liegt der erste Anschluss links, der zweite rechts; Drehung im Uhrzeigersinn
 * (90 → erster Anschluss oben).
 */
import {
  AMMETER_SHUNT_REAL,
  networkComponents,
  SUPERCAP,
  SUPERCAP_R_LEAK,
  type Circuit,
  type Component,
  type ComponentId,
  type MeterMode,
  type Network,
  type NodeId,
} from '../engine';
import { TRANSFORMER_TERMINALS } from './symbols/terminals';

export const GRID = 8;
/** Abstand der beiden Anschlüsse eines Zweipols */
export const PART_SPAN = 8 * GRID;

export interface Point {
  x: number;
  y: number;
}

export type Rotation = 0 | 90 | 180 | 270;
export type LabelSide = 'above' | 'below' | 'left' | 'right';

export interface PartPlacement {
  /** Mitte des Bauteils */
  at: Point;
  rotation: Rotation;
  /** Anzeigename, z. B. „R₁“. Leerer Text blendet den Namen aus; fehlt er, wird er aus der ID gebildet. */
  label?: string | undefined;
  /** Seite für Name und Wert; der Spannungszählpfeil liegt gegenüber. Standard: oben bzw. rechts. */
  labelSide?: LabelSide | undefined;
  /** Formelzeichen der Bauteilspannung, z. B. „U₁“ (ohne: keine Spannungsbeschriftung) */
  voltageSymbol?: string | undefined;
  /** Wertangabe statt der aus dem Bauteil gebildeten, z. B. „0,22 µF“ wie im Arbeitsblatt */
  valueText?: string | undefined;
  /** gesprochener Name passend zu `valueText` („Kondensator C 1, 0,22 Mikrofarad“); Wert nach dem ersten Komma */
  spokenLabel?: string | undefined;
}

/** Strombeitrag eines Bauteils zu einem Leiterzug (Strom in Richtung from → to = Σ sign · I(id)) */
export interface WireCurrentTerm {
  id: ComponentId;
  sign: 1 | -1;
}

export interface SchematicWire {
  /** Schlüssel in `nodes` */
  from: NodeId;
  to: NodeId;
  /** Eckpunkte; der Zug von from über via nach to verläuft nur waagrecht/senkrecht */
  via?: Point[] | undefined;
  /** Woraus sich der Strom in diesem Leiterzug ergibt (für Zählpfeile und Stromfluss) */
  carries?: WireCurrentTerm[] | undefined;
  /** Formelzeichen für einen Strom-Zählpfeil auf diesem Leiterzug, z. B. „I“ oder „I₂“ */
  currentSymbol?: string | undefined;
  /** Seite der Strombeschriftung, Standard oben (waagrecht) bzw. rechts (senkrecht) */
  currentLabelSide?: LabelSide | undefined;
}

export interface SchematicLayout {
  /**
   * Lagepunkte. Der Schlüssel ist eine elektrische Knoten-ID (z. B. „1“) oder – für weitere
   * Punkte desselben Knotens – `${NodeId}#${suffix}` (z. B. „1#R2“). Jeder Bauteilanschluss
   * liegt auf einem Punkt seines Knotens.
   */
  nodes: Record<NodeId, Point>;
  parts: Record<ComponentId, PartPlacement>;
  wires: SchematicWire[];
}

export interface Scene {
  id: string;
  /** kurzer Titel für Screenreader, z. B. „Reihenschaltung mit 4 Widerständen“ */
  title?: string | undefined;
  circuit: Circuit;
  schematic: SchematicLayout;
}

/* ───────────── Geometrie-Hilfen ───────────── */

/** elektrischer Knoten eines Lagepunkts („1#R2“ → „1“) */
export function nodeOfPoint(pointId: string): NodeId {
  const i = pointId.indexOf('#');
  return i < 0 ? pointId : pointId.slice(0, i);
}

/** Anschlussnamen in Zeichenreihenfolge (erster, zweiter) */
export function terminalNames(c: Component): readonly [string, string] {
  switch (c.kind) {
    case 'vsource':
      return ['pos', 'neg'];
    case 'isource':
      return ['from', 'to'];
    case 'meter':
      return ['plus', 'com'];
    case 'transformer':
      // Primärwicklung; die Sekundärseite liefert transformerPoints
      return ['p1', 'p2'];
    default:
      return ['a', 'b'];
  }
}

/** Knoten der beiden Anschlüsse (in Zeichenreihenfolge); null bei offener Messleitung */
export function terminalNodes(c: Component): readonly [NodeId | null, NodeId | null] {
  switch (c.kind) {
    case 'vsource':
      return [c.pos, c.neg];
    case 'isource':
      return [c.from, c.to];
    case 'meter':
      return [c.plus, c.com];
    case 'transformer':
      return [c.p1, c.p2];
    default:
      return [c.a, c.b];
  }
}

/** Lage der vier Anschlüsse eines Transformators (immer ohne Drehung) */
export function transformerPoints(p: PartPlacement): Record<'p1' | 'p2' | 's1' | 's2', Point> {
  const at = (d: Point) => ({ x: p.at.x + d.x, y: p.at.y + d.y });
  return {
    p1: at(TRANSFORMER_TERMINALS.p1),
    p2: at(TRANSFORMER_TERMINALS.p2),
    s1: at(TRANSFORMER_TERMINALS.s1),
    s2: at(TRANSFORMER_TERMINALS.s2),
  };
}

/** dreht einen Vektor im Bildschirm-Koordinatensystem (y nach unten) im Uhrzeigersinn */
export function rotate(p: Point, rotation: Rotation): Point {
  switch (rotation) {
    case 90:
      return { x: -p.y, y: p.x };
    case 180:
      return { x: -p.x, y: -p.y };
    case 270:
      return { x: p.y, y: -p.x };
    default:
      return { x: p.x, y: p.y };
  }
}

/** Lage der beiden Anschlüsse eines platzierten Zweipols */
export function terminalPoints(p: PartPlacement): readonly [Point, Point] {
  const h = PART_SPAN / 2;
  const a = rotate({ x: -h, y: 0 }, p.rotation);
  const b = rotate({ x: h, y: 0 }, p.rotation);
  return [
    { x: p.at.x + a.x, y: p.at.y + a.y },
    { x: p.at.x + b.x, y: p.at.y + b.y },
  ];
}

/** alle Punkte eines Leiterzugs (Start, Ecken, Ende) */
export function wirePoints(layout: SchematicLayout, w: SchematicWire): Point[] {
  const from = layout.nodes[w.from];
  const to = layout.nodes[w.to];
  if (!from || !to) return [];
  return [from, ...(w.via ?? []), to];
}

const SUB = '₀₁₂₃₄₅₆₇₈₉';
/** Ziffern als tiefgestellte Zeichen: sub('R12') → „R₁₂“ */
export function subscriptDigits(s: string): string {
  return s.replace(/\d/g, (d) => SUB[Number(d)]!);
}

/** „R3“ → „R₃“; Zahlenanteil als Index */
export function defaultLabel(id: ComponentId): string {
  const m = /^([A-Za-z]+)(\d+)$/.exec(id);
  return m ? `${m[1]}${subscriptDigits(m[2]!)}` : id;
}

/* ───────────── Szenen-Generatoren ───────────── */

export interface ParallelParams {
  /** Quellenspannung in V */
  U: number;
  /** 2–6 Widerstandswerte in Ω */
  R: number[];
}

export interface SeriesParams extends ParallelParams {
  /** Amperemeter an Messstelle `at` (0 = zwischen Quelle (+) und R₁); Bereich in A (Standard 0,2 A) */
  ammeter?: { at: number; range?: number } | null;
  /** Messstellen mit I, I₂, I₃ … beschriften */
  measureLabels?: boolean;
  /** mehr Abstand zwischen den Widerständen (Standard: an, sobald gemessen wird) */
  spacious?: boolean;
  /** höchstens so viele Widerstände in einer Reihe, danach läuft die Masche um (Standard 4, mit Messplatz 3) */
  maxPerRow?: number;
}
export interface ParallelSceneParams extends ParallelParams {
  /**
   * Amperemeter an Messstelle `at`: 0 = Hauptleitung (Gesamtstrom I), k = Zweig von R(k) (Teilstrom Iₖ).
   * Bereich in A (Standard 0,2 A).
   */
  ammeter?: { at: number; range?: number } | null;
  /** höhere Zweige mit Platz für ein Messgerät (Standard: an, sobald gemessen wird) */
  spacious?: boolean;
}

export interface OhmParams {
  U: number;
  R: number;
}

export const SRC_X = 12 * GRID; // 96
export const TOP = 8 * GRID; // 64

function checkCount(n: number, what: string): void {
  if (!Number.isInteger(n) || n < 2 || n > 6) {
    throw new RangeError(`${what}: 2 bis 6 Widerstände erwartet, erhalten ${n}`);
  }
}

export class LayoutBuilder {
  readonly nodes: Record<NodeId, Point> = {};
  readonly parts: Record<ComponentId, PartPlacement> = {};
  readonly wires: SchematicWire[] = [];

  point(id: string, p: Point): string {
    this.nodes[id] = p;
    return id;
  }

  /** platziert ein Bauteil und legt für beide Anschlüsse Lagepunkte `${node}#${id}` an */
  place(c: Component, placement: PartPlacement): [string, string] {
    this.parts[c.id] = placement;
    if (c.kind === 'transformer') {
      const t = transformerPoints(placement);
      this.point(`${c.s1}#${c.id}`, t.s1);
      this.point(`${c.s2}#${c.id}`, t.s2);
      return [this.point(`${c.p1}#${c.id}`, t.p1), this.point(`${c.p2}#${c.id}`, t.p2)];
    }
    const [pa, pb] = terminalPoints(placement);
    const [na, nb] = terminalNodes(c);
    return [this.point(`${na}#${c.id}`, pa), this.point(`${nb}#${c.id}`, pb)];
  }

  wire(w: SchematicWire): void {
    this.wires.push(w);
  }

  /** Lage eines schon angelegten Punkts */
  pointAt(id: string): Point {
    return this.nodes[id]!;
  }

  build(): SchematicLayout {
    return { nodes: this.nodes, parts: this.parts, wires: this.wires };
  }
}

export const term = (id: ComponentId, sign: 1 | -1 = 1): WireCurrentTerm => ({ id, sign });

/**
 * Parallelschaltung mit n Zweigen (n = 1 ergibt den einfachen Stromkreis für das Ohmsche Gesetz).
 * Quelle links senkrecht (+ oben), Widerstände senkrecht nebeneinander, Knotenpunkte an den Abzweigen.
 */
function buildParallel(
  id: string,
  U: number,
  values: number[],
  title: string,
  ammeter: { at: number; range?: number } | null = null,
  roomy = false,
): Scene {
  const n = values.length;
  const pitch = 20 * GRID; // 160
  // Mit Messplatz sind die Zweige höher: Das Amperemeter sitzt zwischen Knoten und Widerstand.
  const yMid = TOP + (roomy ? 24 : 12) * GRID; // 256 bzw. 160
  const bottom = yMid + 12 * GRID;
  const at = ammeter?.at ?? -1;
  // Gesamtstrom: Messgerät zwischen Quelle (+) (Knoten „s“) und erstem Abzweig (Knoten „1“)
  const src: Component = { kind: 'vsource', id: 'U1', pos: at === 0 ? 's' : '1', neg: '0', U };
  const resistors: Component[] = values.map((R, i) => ({
    kind: 'resistor',
    id: `R${i + 1}`,
    a: at === i + 1 ? 'm' : '1',
    b: '0',
    R,
  }));
  const meter: Component | null =
    ammeter === null
      ? null
      : {
          kind: 'meter',
          id: 'A1',
          plus: at === 0 ? 's' : '1',
          com: at === 0 ? '1' : 'm',
          mode: 'A_DC_mA',
          range: ammeter.range ?? 0.2,
        };
  const L = new LayoutBuilder();
  const [sp, sn] = L.place(src, {
    at: { x: SRC_X, y: yMid },
    rotation: 90,
    label: '',
    labelSide: 'right',
    voltageSymbol: 'U',
  });
  const xs = resistors.map((_, i) => SRC_X + pitch * (i + 1));
  const top = xs.map((x, i) => L.point(i === 0 ? '1' : `1#j${i + 1}`, { x, y: TOP }));
  const bot = xs.map((x, i) => L.point(i === 0 ? '0' : `0#j${i + 1}`, { x, y: bottom }));
  const single = n === 1;

  resistors.forEach((r, i) => {
    const [ra, rb] = L.place(r, {
      at: { x: xs[i]!, y: yMid },
      rotation: 90,
      labelSide: 'right',
      voltageSymbol: single ? 'U' : `U${subscriptDigits(String(i + 1))}`,
    });
    // Zweigleitungen oben (Knotenpunkt → Widerstand) und unten (Widerstand → Knotenpunkt)
    const currentSymbol = single ? undefined : `I${subscriptDigits(String(i + 1))}`;
    if (meter && at === i + 1) {
      const [mp, mc] = L.place(meter, {
        at: { x: xs[i]!, y: (TOP + yMid - PART_SPAN / 2) / 2 },
        rotation: 90,
        label: '',
        labelSide: 'left',
      });
      L.wire({ from: top[i]!, to: mp, carries: [term(r.id)], currentSymbol });
      L.wire({ from: mc, to: ra, carries: [term(r.id)] });
    } else {
      L.wire({ from: top[i]!, to: ra, carries: [term(r.id)], currentSymbol });
    }
    L.wire({ from: rb, to: bot[i]!, carries: [term(r.id)] });
  });

  // Hauptleitung oben: Quelle → erster Abzweig, dann Schiene zwischen den Abzweigen
  const rest = (k: number) => resistors.slice(k).map((r) => term(r.id));
  if (meter && at === 0) {
    const [mp, mc] = L.place(meter, {
      at: { x: (SRC_X + xs[0]!) / 2, y: TOP },
      rotation: 0,
      label: '',
      labelSide: 'below',
    });
    L.wire({ from: sp, to: mp, via: [{ x: SRC_X, y: TOP }], carries: rest(0), currentSymbol: 'I' });
    L.wire({ from: mc, to: top[0]!, carries: rest(0) });
  } else {
    L.wire({
      from: sp,
      to: top[0]!,
      via: [{ x: SRC_X, y: TOP }],
      carries: rest(0),
      currentSymbol: 'I',
    });
  }
  for (let k = 1; k < n; k++) {
    L.wire({ from: top[k - 1]!, to: top[k]!, carries: rest(k) });
    L.wire({ from: bot[k]!, to: bot[k - 1]!, carries: rest(k) });
  }
  L.wire({ from: bot[0]!, to: sn, via: [{ x: SRC_X, y: bottom }], carries: rest(0) });

  return {
    id,
    title,
    circuit: { id, components: meter ? [src, meter, ...resistors] : [src, ...resistors] },
    schematic: L.build(),
  };
}

/** Einfacher Stromkreis: Spannungsquelle U1 und Widerstand R1 (Masse = „0“). */
export function ohmScene({ U, R }: OhmParams): Scene {
  return buildParallel('ohm', U, [R], 'Stromkreis mit einem Widerstand');
}

export interface LedSceneParams {
  U: number;
  /** Vorwiderstand in Ω */
  R: number;
  color: 'red' | 'green' | 'blue';
  /** LED verkehrt herum eingebaut (Katode an der Seite des Vorwiderstands) */
  reversed?: boolean | undefined;
  /** LED ist durchgebrannt (offen) */
  burnt?: boolean | undefined;
}

/**
 * LED mit Vorwiderstand: Quelle U1 links (+ oben), Vorwiderstand R1 oben waagrecht, LED D1 rechts
 * senkrecht. Richtig eingebaut liegt die Anode oben (Knoten „2“), verkehrt herum unten.
 */
export function ledScene({ U, R, color, reversed = false, burnt = false }: LedSceneParams): Scene {
  const xRight = SRC_X + 32 * GRID; // 352
  const bottom = TOP + 20 * GRID; // 224
  const yMid = (TOP + bottom) / 2; // 144
  const src: Component = { kind: 'vsource', id: 'U1', pos: '1', neg: '0', U };
  const res: Component = { kind: 'resistor', id: 'R1', a: '1', b: '2', R };
  const led: Component = {
    kind: 'led',
    id: 'D1',
    a: reversed ? '0' : '2',
    b: reversed ? '2' : '0',
    color,
    ...(burnt ? { burnt: true } : {}),
  };
  const L = new LayoutBuilder();
  const [sp, sn] = L.place(src, {
    at: { x: SRC_X, y: yMid },
    rotation: 90,
    label: '',
    labelSide: 'right',
    voltageSymbol: 'U',
  });
  const [ra, rb] = L.place(res, {
    at: { x: (SRC_X + xRight) / 2, y: TOP },
    rotation: 0,
    labelSide: 'above',
    voltageSymbol: 'U_R',
  });
  // Lichtpfeile zeigen nach rechts, Name und Farbe stehen links
  const [la, lb] = L.place(led, {
    at: { x: xRight, y: yMid },
    rotation: reversed ? 270 : 90,
    labelSide: 'left',
    voltageSymbol: reversed || burnt ? 'U_LED' : 'U_F',
  });
  const ledTop = reversed ? lb : la;
  const ledBot = reversed ? la : lb;
  const sign = reversed ? -1 : 1;
  L.wire({ from: sp, to: ra, via: [{ x: SRC_X, y: TOP }], carries: [term('R1')], currentSymbol: 'I' });
  L.wire({ from: rb, to: ledTop, via: [{ x: xRight, y: TOP }], carries: [term('D1', sign)] });
  L.wire({
    from: ledBot,
    to: sn,
    via: [
      { x: xRight, y: bottom },
      { x: SRC_X, y: bottom },
    ],
    carries: [term('D1', sign)],
  });
  return {
    id: 'led',
    title: `Stromkreis mit Vorwiderstand und Leuchtdiode${reversed ? ' (verkehrt herum eingebaut)' : ''}`,
    circuit: { id: 'led', components: [src, res, led] },
    schematic: L.build(),
  };
}

export type CapArrangement = 'single' | 'parallel' | 'series';

export interface RcSceneParams {
  U: number;
  R: number;
  /** Kapazitäten in F: eine (single) oder zwei (parallel, series) */
  C: readonly number[];
  arrangement: CapArrangement;
  /** Schalterstellung: laden (S₁ zu, S₂ offen) oder entladen (S₁ offen, S₂ zu) */
  mode: 'charge' | 'discharge';
  /** Anfangsspannungen der Kondensatoren in V (Standard 0) */
  u0?: readonly number[] | undefined;
}

/**
 * RC-Glied mit Umschaltung: Quelle U1, S₁ (laden), S₂ (entladen, legt den Vorwiderstand an Masse),
 * Ladewiderstand R1 und ein oder zwei Kondensatoren (parallel nebeneinander oder in Reihe übereinander).
 * Die beiden Schalter bilden zusammen einen Umschalter: Nie sind beide geschlossen.
 */
/* Augenblickswerte klein (CEI EN 60027-1): u_R, u_C, i; die Quellenspannung U ist konstant */
export function rcScene({ U, R, C, arrangement, mode, u0 = [] }: RcSceneParams): Scene {
  const two = arrangement !== 'single';
  if (C.length !== (two ? 2 : 1)) {
    throw new RangeError(`rcScene: ${two ? 2 : 1} Kapazitäten erwartet, erhalten ${C.length}`);
  }
  const xK = SRC_X + 20 * GRID; // 256: Umschaltpunkt
  const xC = SRC_X + 40 * GRID; // 416
  const xC2 = xC + 18 * GRID; // 560: Platz für Zählpfeil und Beschriftung von C2 zwischen C1 und C2
  // in Reihe etwas höher, damit U_R und U_C1 sich nicht überlappen
  const bottom = TOP + (arrangement === 'series' ? 24 : 20) * GRID; // 256 bzw. 224
  const yMid = (TOP + bottom) / 2;
  const cap = (id: string, a: string, b: string, k: number): Component => {
    const v = u0[k] ?? 0;
    return v === 0
      ? { kind: 'capacitor', id, a, b, C: C[k]! }
      : { kind: 'capacitor', id, a, b, C: C[k]!, u0: v };
  };
  const src: Component = { kind: 'vsource', id: 'U1', pos: '1', neg: '0', U };
  const s1: Component = { kind: 'switch', id: 'S1', a: '1', b: 'k', closed: mode === 'charge' };
  const s2: Component = { kind: 'switch', id: 'S2', a: 'k', b: '0', closed: mode === 'discharge' };
  const res: Component = { kind: 'resistor', id: 'R1', a: 'k', b: 'c', R };
  const caps: Component[] =
    arrangement === 'series'
      ? [cap('C1', 'c', 'm', 0), cap('C2', 'm', '0', 1)]
      : two
        ? [cap('C1', 'c', '0', 0), cap('C2', 'c', '0', 1)]
        : [cap('C1', 'c', '0', 0)];

  const L = new LayoutBuilder();
  const [sp, sn] = L.place(src, {
    at: { x: SRC_X, y: yMid },
    rotation: 90,
    label: '',
    labelSide: 'right',
    voltageSymbol: 'U',
  });
  const [s1a, s1b] = L.place(s1, { at: { x: (SRC_X + xK) / 2, y: TOP }, rotation: 0, labelSide: 'above' });
  const k = L.point('k', { x: xK, y: TOP });
  const [s2a, s2b] = L.place(s2, { at: { x: xK, y: yMid }, rotation: 90, labelSide: 'left' });
  const [ra, rb] = L.place(res, {
    at: { x: (xK + xC) / 2, y: TOP },
    rotation: 0,
    labelSide: 'above',
    voltageSymbol: 'u_R',
  });
  const g0 = L.point('0', { x: xK, y: bottom });

  L.wire({ from: sp, to: s1a, via: [{ x: SRC_X, y: TOP }], carries: [term('S1')] });
  L.wire({ from: s1b, to: k, carries: [term('S1')] });
  L.wire({ from: k, to: s2a, carries: [term('S2')] });
  L.wire({ from: s2b, to: g0, carries: [term('S2')] });
  L.wire({ from: k, to: ra, carries: [term('R1')], currentSymbol: 'i' });
  L.wire({ from: g0, to: sn, via: [{ x: SRC_X, y: bottom }], carries: [term('S1')] });

  const capTerms = caps.map((c) => term(c.id));
  if (arrangement === 'series') {
    const [c1a, c1b] = L.place(caps[0]!, {
      at: { x: xC, y: TOP + 8 * GRID },
      rotation: 90,
      labelSide: 'right',
      voltageSymbol: 'u_C1',
    });
    const [c2a, c2b] = L.place(caps[1]!, {
      at: { x: xC, y: TOP + 18 * GRID },
      rotation: 90,
      labelSide: 'right',
      voltageSymbol: 'u_C2',
    });
    L.wire({ from: rb, to: c1a, via: [{ x: xC, y: TOP }], carries: [term('C1')] });
    L.wire({ from: c1b, to: c2a, carries: [term('C1')] });
    L.wire({ from: c2b, to: L.point('0#c', { x: xC, y: bottom }), carries: [term('C2')] });
    L.wire({ from: '0#c', to: g0, carries: [term('C2')] });
  } else {
    const [c1a, c1b] = L.place(caps[0]!, {
      at: { x: xC, y: yMid },
      rotation: 90,
      labelSide: 'right',
      voltageSymbol: two ? undefined : 'u_C',
    });
    const top = L.point('c', { x: xC, y: TOP });
    const bot = L.point('0#c', { x: xC, y: bottom });
    L.wire({ from: rb, to: top, carries: capTerms });
    L.wire({ from: top, to: c1a, carries: [term('C1')] });
    L.wire({ from: c1b, to: bot, carries: [term('C1')] });
    L.wire({ from: bot, to: g0, carries: capTerms });
    if (two) {
      const [c2a, c2b] = L.place(caps[1]!, {
        at: { x: xC2, y: yMid },
        rotation: 90,
        labelSide: 'right',
        voltageSymbol: 'u_C',
      });
      L.wire({ from: top, to: c2a, via: [{ x: xC2, y: TOP }], carries: [term('C2')] });
      L.wire({ from: c2b, to: bot, via: [{ x: xC2, y: bottom }], carries: [term('C2')] });
    }
  }
  const title =
    arrangement === 'single'
      ? 'RC-Glied: Quelle, Umschalter, Widerstand und Kondensator'
      : `RC-Glied mit zwei Kondensatoren ${arrangement === 'series' ? 'in Reihe' : 'parallel'}`;
  return {
    id: `rc-${arrangement}`,
    title,
    circuit: { id: `rc-${arrangement}`, components: [src, s1, s2, res, ...caps] },
    schematic: L.build(),
  };
}

export interface RlSceneParams {
  U: number;
  /** Vorwiderstand in Ω (liegt beim Ein- und beim Ausschalten im Kreis) */
  R: number;
  /** Induktivität in H */
  L: number;
  /** Entladewiderstand in Ω: nimmt beim Ausschalten den Strom der Spule auf */
  RE: number;
  /** Schalterstellung: einschalten (S₁ zu, S₂ offen) oder ausschalten (S₁ offen, S₂ zu) */
  mode: 'on' | 'off';
  /** Anfangsstrom der Spule in A (Standard 0) */
  i0?: number | undefined;
}

/**
 * RL-Glied mit Umschaltung: Quelle U1, S₁ (einschalten), Vorwiderstand R1, Spule L1. Beim
 * Ausschalten öffnet S₁ und S₂ schließt: Der Strom der Spule fließt über R1 und den
 * Entladewiderstand RE weiter, an der Spule entsteht die Spannungsspitze −i·(R + R_E).
 * Augenblickswerte klein (CEI EN 60027-1): u_R, u_L, i; die Quellenspannung U ist konstant.
 */
export function rlScene({ U, R, L, RE, mode, i0 = 0 }: RlSceneParams): Scene {
  const xK = SRC_X + 20 * GRID; // 256: Umschaltpunkt
  const xL = SRC_X + 40 * GRID; // 416
  const bottom = TOP + 24 * GRID; // 256
  const yMid = (TOP + bottom) / 2;
  const src: Component = { kind: 'vsource', id: 'U1', pos: '1', neg: '0', U };
  const s1: Component = { kind: 'switch', id: 'S1', a: '1', b: 'k', closed: mode === 'on' };
  const s2: Component = { kind: 'switch', id: 'S2', a: 'k', b: 'e', closed: mode === 'off' };
  const re: Component = { kind: 'resistor', id: 'RE', a: 'e', b: '0', R: RE };
  const res: Component = { kind: 'resistor', id: 'R1', a: 'k', b: 'a', R };
  const coil: Component =
    i0 === 0
      ? { kind: 'inductor', id: 'L1', a: 'a', b: '0', L }
      : { kind: 'inductor', id: 'L1', a: 'a', b: '0', L, i0 };

  const B = new LayoutBuilder();
  const [sp, sn] = B.place(src, {
    at: { x: SRC_X, y: yMid },
    rotation: 90,
    label: '',
    labelSide: 'right',
    voltageSymbol: 'U',
  });
  const [s1a, s1b] = B.place(s1, { at: { x: (SRC_X + xK) / 2, y: TOP }, rotation: 0, labelSide: 'above' });
  const k = B.point('k', { x: xK, y: TOP });
  const [s2a, s2b] = B.place(s2, { at: { x: xK, y: TOP + 7 * GRID }, rotation: 90, labelSide: 'left' });
  const [rea, reb] = B.place(re, {
    at: { x: xK, y: TOP + 17 * GRID },
    rotation: 90,
    label: 'R_E',
    labelSide: 'left',
  });
  const [ra, rb] = B.place(res, {
    at: { x: (xK + xL) / 2, y: TOP },
    rotation: 0,
    labelSide: 'above',
    voltageSymbol: 'u_R',
  });
  const [la, lb] = B.place(coil, {
    at: { x: xL, y: yMid },
    rotation: 90,
    labelSide: 'right',
    voltageSymbol: 'u_L',
  });
  const g0 = B.point('0', { x: xK, y: bottom });
  const lBot = B.point('0#l', { x: xL, y: bottom });

  B.wire({ from: sp, to: s1a, via: [{ x: SRC_X, y: TOP }], carries: [term('S1')] });
  B.wire({ from: s1b, to: k, carries: [term('S1')] });
  B.wire({ from: k, to: s2a, carries: [term('S2')] });
  B.wire({ from: s2b, to: rea, carries: [term('RE')] });
  B.wire({ from: reb, to: g0, carries: [term('RE')] });
  B.wire({ from: k, to: ra, carries: [term('R1')] });
  B.wire({ from: rb, to: la, via: [{ x: xL, y: TOP }], carries: [term('L1')] });
  B.wire({ from: lb, to: lBot, carries: [term('L1')] });
  // Zählpfeil i auf dem langen unteren Leiter: dort ist Platz, und beim Ein- und Ausschalten
  // fließt hier derselbe Strom in dieselbe Richtung
  B.wire({ from: lBot, to: g0, carries: [term('L1')], currentSymbol: 'i', currentLabelSide: 'below' });
  B.wire({ from: g0, to: sn, via: [{ x: SRC_X, y: bottom }], carries: [term('S1')] });

  return {
    id: 'rl',
    title: 'RL-Glied: Quelle, Umschalter, Widerstand, Spule und Entladewiderstand',
    circuit: { id: 'rl', components: [src, s1, s2, re, res, coil] },
    schematic: B.build(),
  };
}

export interface MixedSceneParams {
  /** Quellenspannung in V */
  U: number;
  /** Reihen-Parallel-Netz aus Widerständen (auch teilweise vereinfacht) */
  network: Network;
}

/** Platzbedarf eines Teilnetzes: Breite und Ausdehnung über bzw. unter der Leitungsachse */
interface Extent {
  w: number;
  up: number;
  down: number;
}

const MIX_LEAD = 2 * GRID; // Zuleitung links und rechts vom Widerstand
const MIX_UP = 6 * GRID; // Platz für Name und Wert über dem Widerstand
const MIX_DOWN = 6 * GRID; // Platz für Spannungspfeil und -wert darunter
const MIX_STUB = 2 * GRID; // Abstand der Schienen einer Parallelschaltung
const MIX_GAP = 2 * GRID; // Abstand zwischen parallelen Zweigen

function mixedExtent(n: Network): Extent {
  if (n.kind === 'R') return { w: PART_SPAN + 2 * MIX_LEAD, up: MIX_UP, down: MIX_DOWN };
  const ex = n.parts.map(mixedExtent);
  if (n.kind === 'series') {
    return {
      w: ex.reduce((a, e) => a + e.w, 0),
      up: Math.max(...ex.map((e) => e.up)),
      down: Math.max(...ex.map((e) => e.down)),
    };
  }
  let down = ex[0]!.down;
  for (let k = 1; k < ex.length; k++) down += MIX_GAP + ex[k]!.up + ex[k]!.down;
  return { w: Math.max(...ex.map((e) => e.w)) + 2 * MIX_STUB, up: ex[0]!.up, down };
}

/** Ströme, die durch ein Teilnetz fließen (für Stromfluss und Zählpfeile der Leitungen) */
function mixedTerms(n: Network): WireCurrentTerm[] {
  if (n.kind === 'R') return [term(n.id)];
  if (n.kind === 'series') return mixedTerms(n.parts[0]!);
  return n.parts.flatMap(mixedTerms);
}

/** Name des Ersatzwiderstands für die Anzeige: „R23“ → R mit Index 23, „Rges“ → R mit Index ges */
function mixedLabel(id: ComponentId): string | undefined {
  if (id === 'Rges') return 'R_ges';
  const m = /^R(\d{2,})$/.exec(id);
  return m ? `R_${m[1]}` : undefined;
}

/** Formelzeichen der Teilspannung: R2 → U₂, R23 → U mit Index 23, Rges → U */
function mixedVoltage(id: ComponentId): string {
  if (id === 'Rges') return 'U';
  const d = id.slice(1);
  return d.length > 1 ? `U_${d}` : `U${subscriptDigits(d)}`;
}

/**
 * Gemischte Schaltung: Quelle links (+ oben), das Netz auf der oberen Leitung von links nach rechts.
 * Reihenschaltungen liegen nebeneinander, parallele Zweige untereinander zwischen zwei Schienen.
 * Alle Widerstände liegen waagerecht und zeigen von links (a) nach rechts (b).
 * Zählpfeile: Spannung an jedem Widerstand, Strom I in der Hauptleitung.
 */
export function mixedScene({ U, network }: MixedSceneParams): Scene {
  const components = networkComponents(network, '1', '0', 'n');
  const nodeOf = new Map<ComponentId, readonly [NodeId, NodeId]>();
  for (const c of components) if (c.kind === 'resistor') nodeOf.set(c.id, [c.a, c.b]);
  const ex = mixedExtent(network);
  const x0 = SRC_X + 10 * GRID; // Platz für den Zählpfeil I auf der oberen Leitung
  const yAxis = TOP + ex.up - MIX_UP; // erste Leitung oben (Bauteilbeschriftung darüber hat Platz)
  const bottom = yAxis + ex.down + 4 * GRID;
  const B = new LayoutBuilder();
  const src: Component = { kind: 'vsource', id: 'U1', pos: '1', neg: '0', U };
  const [sp, sn] = B.place(src, {
    at: { x: SRC_X, y: Math.round((yAxis + bottom) / 2 / GRID) * GRID },
    rotation: 90,
    label: '',
    labelSide: 'right',
    voltageSymbol: 'U',
  });
  let uid = 0;
  let groundRail: string | null = null;
  /** legt einen Lagepunkt für Knoten `node` an */
  const pt = (node: NodeId, p: Point) => B.point(`${node}#p${++uid}`, p);

  /** setzt Teilnetz `n` mit linkem Anschluss `left` (Punkt bei x, y); liefert den rechten Anschlusspunkt */
  const put = (n: Network, x: number, y: number, left: string, outNode: NodeId): string => {
    const e = mixedExtent(n);
    if (n.kind === 'R') {
      const [, nb] = nodeOf.get(n.id)!;
      const r = components.find((c) => c.id === n.id)!;
      const label = mixedLabel(n.id);
      const [ra, rb] = B.place(r, {
        at: { x: x + e.w / 2, y },
        rotation: 0,
        labelSide: 'above',
        ...(label ? { label } : {}),
        voltageSymbol: mixedVoltage(n.id),
      });
      const right = pt(nb, { x: x + e.w, y });
      B.wire({ from: left, to: ra, carries: [term(n.id)] });
      B.wire({ from: rb, to: right, carries: [term(n.id)] });
      return right;
    }
    if (n.kind === 'series') {
      let cur = left;
      let cx = x;
      n.parts.forEach((p, i) => {
        // innerer Knoten zwischen zwei Teilen: aus der Netzliste (linker Knoten des nächsten Teils)
        const out = i === n.parts.length - 1 ? outNode : firstNode(n.parts[i + 1]!);
        cur = put(p, cx, y, cur, out);
        cx += mixedExtent(p).w;
      });
      return cur;
    }
    // parallel: Zweige untereinander, Schienen bei x und x + w
    const inNode = nodeOfPoint(left);
    const exs = n.parts.map(mixedExtent);
    let off = 0;
    let prevL = left;
    let prevR = '';
    let firstR = '';
    n.parts.forEach((p, k) => {
      if (k > 0) off += exs[k - 1]!.down + MIX_GAP + exs[k]!.up;
      const yk = y + off;
      const rest = n.parts.slice(k).flatMap(mixedTerms);
      const Lk = k === 0 ? left : pt(inNode, { x, y: yk });
      if (k > 0) B.wire({ from: prevL, to: Lk, carries: rest });
      const start = pt(inNode, { x: x + MIX_STUB, y: yk });
      B.wire({ from: Lk, to: start, carries: mixedTerms(p) });
      const end = put(p, x + MIX_STUB, yk, start, outNode);
      const Rk = pt(outNode, { x: x + e.w, y: yk });
      B.wire({ from: end, to: Rk, carries: mixedTerms(p) });
      if (k > 0) B.wire({ from: Rk, to: prevR, carries: rest });
      // rechte Schiene am Masseknoten: Rückleitung beginnt am untersten Zweig (keine doppelte Schiene)
      if (k === 0) firstR = Rk;
      if (outNode === '0' && k === n.parts.length - 1) groundRail = Rk;
      prevL = Lk;
      prevR = Rk;
    });
    return firstR;
  };
  /** linker Knoten eines Teilnetzes in der Netzliste */
  const firstNode = (n: Network): NodeId => {
    if (n.kind === 'R') return nodeOf.get(n.id)![0];
    return firstNode(n.parts[0]!);
  };

  const start = pt('1', { x: x0, y: yAxis });
  const all = mixedTerms(network);
  B.wire({ from: sp, to: start, via: [{ x: SRC_X, y: yAxis }], carries: all, currentSymbol: 'I' });
  const end = put(network, x0, yAxis, start, '0');
  // Rückleitung: senkrecht unter der rechten Schiene bzw. direkt vom rechten Anschluss nach unten
  const from = groundRail ?? end;
  const xEnd = B.pointAt(from).x;
  B.wire({
    from,
    to: sn,
    via: [
      { x: xEnd, y: bottom },
      { x: SRC_X, y: bottom },
    ],
    carries: all,
  });

  return {
    id: 'mixed',
    title: 'Gemischte Schaltung',
    circuit: { id: 'mixed', components: [src, ...components] },
    schematic: B.build(),
  };
}

/**
 * Parallelschaltung mit 2–6 Zweigen nebeneinander, Knotenpunkte nach CEI EN 60617.
 * Mit `ammeter` sitzt ein Amperemeter `A1` in der Hauptleitung (at = 0, Gesamtstrom I) oder im
 * Zweig von R(at) (Teilstrom). Rot = plus auf der Seite zur Quelle (+).
 */
export function parallelScene({ U, R, ammeter = null, spacious }: ParallelSceneParams): Scene {
  const n = R.length;
  checkCount(n, 'parallelScene');
  if (ammeter !== null && (!Number.isInteger(ammeter.at) || ammeter.at < 0 || ammeter.at > n)) {
    throw new RangeError(`parallelScene: Messstelle ${ammeter.at} gibt es nicht (0 bis ${n})`);
  }
  const where =
    ammeter === null
      ? ''
      : ammeter.at === 0
        ? ', Amperemeter in der Hauptleitung'
        : `, Amperemeter im Zweig von R${subscriptDigits(String(ammeter.at))}`;
  return buildParallel(
    `parallel-${n}`,
    U,
    R,
    `Parallelschaltung mit ${n} Widerständen${where}`,
    ammeter,
    spacious ?? ammeter !== null,
  );
}

/**
 * Reihenschaltung mit 2–6 Widerständen als Rechteckmasche.
 * Bis 4 Widerstände (mit Messplatz: bis 3) liegen alle oben; sonst läuft die Masche um (oben hin,
 * unten zurück).
 *
 * Messstellen: Stelle k (0 … n−1) ist der Leiterzug **vor** R(k+1) – Stelle 0 liegt zwischen Quelle (+)
 * und R₁. Mit `ammeter` sitzt dort ein Amperemeter `A1` (rot = plus auf der Seite zur Quelle (+)).
 * `measureLabels` beschriftet die Stellen mit I, I₂, I₃ … (wie im Arbeitsblatt).
 */
export function seriesScene({
  U,
  R,
  ammeter = null,
  measureLabels = false,
  spacious,
  maxPerRow,
}: SeriesParams): Scene {
  const n = R.length;
  checkCount(n, 'seriesScene');
  if (ammeter !== null && (!Number.isInteger(ammeter.at) || ammeter.at < 0 || ammeter.at >= n)) {
    throw new RangeError(`seriesScene: Messstelle ${ammeter.at} gibt es nicht (0 bis ${n - 1})`);
  }
  const id = `series-${n}`;
  // Platz für ein Messgerät zwischen den Widerständen
  const roomy = spacious ?? (ammeter !== null || measureLabels);
  // Mit Messplatz wird die Masche ab 4 Widerständen umgebrochen, sonst wird sie zu flach
  const nTop = n <= (maxPerRow ?? (roomy ? 3 : 4)) ? n : Math.ceil(n / 2);
  const nBot = n - nTop;
  const pitch = (roomy ? 24 : 16) * GRID; // 192 bzw. 128
  const height = (nBot > 0 ? 24 : 20) * GRID; // 192 bzw. 160
  const bottom = TOP + height;
  const yMid = TOP + height / 2;
  const xRight = SRC_X + pitch * (nTop + 1);
  const at = ammeter?.at ?? -1;

  const src: Component = { kind: 'vsource', id: 'U1', pos: '1', neg: '0', U };
  const resistors: Component[] = R.map((value, i) => ({
    kind: 'resistor',
    id: `R${i + 1}`,
    a: i === at ? 'm' : String(i + 1),
    b: i === n - 1 ? '0' : String(i + 2),
    R: value,
  }));
  const meter: Component | null =
    ammeter === null
      ? null
      : {
          kind: 'meter',
          id: 'A1',
          plus: String(at + 1),
          com: 'm',
          mode: 'A_DC_mA',
          range: ammeter.range ?? 0.2,
        };
  const L = new LayoutBuilder();
  const [sp, sn] = L.place(src, {
    at: { x: SRC_X, y: yMid },
    rotation: 90,
    label: '',
    labelSide: 'right',
    voltageSymbol: 'U',
  });

  const xOf = (i: number) => (i < nTop ? SRC_X + pitch * (i + 1) : SRC_X + pitch * (nTop - (i - nTop)));
  const terminals: [string, string][] = resistors.map((r, i) => {
    const onTop = i < nTop;
    // oben von links nach rechts, unten (gedreht) von rechts nach links zurück
    return L.place(r, {
      at: { x: xOf(i), y: onTop ? TOP : bottom },
      rotation: onTop ? 0 : 180,
      labelSide: onTop ? 'above' : 'below',
      voltageSymbol: `U${subscriptDigits(String(i + 1))}`,
    });
  });

  const all = resistors.map((r) => term(r.id));
  const symbolOf = (k: number) => (k === 0 ? 'I' : `I${subscriptDigits(String(k + 1))}`);

  /** Lage des Messgeräts an Stelle k (Mitte des Leiterzugs, Richtung = Stromrichtung) */
  const meterPlacement = (k: number): PartPlacement => {
    if (k === 0) return { at: { x: SRC_X + (pitch - PART_SPAN / 2) / 2 + GRID * 2, y: TOP }, rotation: 0 };
    if (k === nTop) return { at: { x: xRight, y: yMid }, rotation: 90 };
    const x = (xOf(k - 1) + xOf(k)) / 2;
    return k < nTop ? { at: { x, y: TOP }, rotation: 0 } : { at: { x, y: bottom }, rotation: 180 };
  };

  /**
   * Leiterzug k (vor R(k+1)) von `from` nach `to`. Mit Messgerät an dieser Stelle wird er
   * aufgeteilt; `viaBefore`/`viaAfter` sind die Ecken vor bzw. hinter dem Messgerät.
   */
  const segment = (k: number, from: string, to: string, viaBefore: Point[], viaAfter: Point[] = []) => {
    const currentSymbol = measureLabels || k === 0 ? symbolOf(k) : undefined;
    if (k !== at || !meter) {
      const via = [...viaBefore, ...viaAfter];
      L.wire({ from, to, via: via.length ? via : undefined, carries: [all[k]!], currentSymbol });
      return;
    }
    const [mp, mc] = L.place(meter, { ...meterPlacement(k), label: '', labelSide: 'below' });
    L.wire({
      from,
      to: mp,
      via: viaBefore.length ? viaBefore : undefined,
      carries: [all[k]!],
      currentSymbol,
    });
    L.wire({ from: mc, to, via: viaAfter.length ? viaAfter : undefined, carries: [all[k]!] });
  };

  // Quelle (+) → R1
  segment(0, sp, terminals[0]![0], [{ x: SRC_X, y: TOP }]);
  for (let i = 0; i < n - 1; i++) {
    const k = i + 1;
    const from = terminals[i]![1];
    const to = terminals[k]![0];
    if (i === nTop - 1) {
      // Ecke rechts: von oben nach unten (Messgerät auf dem senkrechten Stück)
      segment(k, from, to, [{ x: xRight, y: TOP }], [{ x: xRight, y: bottom }]);
    } else {
      segment(k, from, to, []);
    }
  }
  // letzter Widerstand → Quelle (−)
  const lastB = terminals[n - 1]![1];
  const via: Point[] =
    nBot === 0
      ? [
          { x: xRight, y: TOP },
          { x: xRight, y: bottom },
        ]
      : [];
  via.push({ x: SRC_X, y: bottom });
  L.wire({ from: lastB, to: sn, via, carries: [all[n - 1]!] });

  return {
    id,
    title: `Reihenschaltung mit ${n} Widerständen${meter ? `, Amperemeter vor R${subscriptDigits(String(at + 1))}` : ''}`,
    circuit: { id, components: meter ? [src, meter, ...resistors] : [src, ...resistors] },
    schematic: L.build(),
  };
}

/* ───────────── Messplatz (Multimeter-Modul) ───────────── */

export type ProbePointId = 'A' | 'B' | 'C' | 'D';

export interface ProbePoint {
  id: ProbePointId;
  /** elektrischer Knoten */
  node: NodeId;
  at: Point;
}

export interface MeterBenchParams {
  /** Quellenspannung in V */
  U: number;
  R1: number;
  R2: number;
  /** Schalter S1 an der Quelle geschlossen */
  sourceOn: boolean;
  /** Drahtbrücke W1 zwischen R1 und R2 gesteckt */
  bridge: boolean;
  /**
   * Multimeter `M1` (nicht im Schaltplan gezeichnet, nur in der Netzliste). `plus`/`com` sind
   * Messpunkte oder `null` (Messspitze nicht angeschlossen).
   */
  meter: {
    plus: ProbePointId | null;
    com: ProbePointId | null;
    mode: MeterMode;
    range: number;
  };
}

export interface MeterBenchScene extends Scene {
  probePoints: readonly ProbePoint[];
}

/** Lage der Messpunkte und Ablage der Messspitzen rechts neben der Schaltung */
const BENCH_RIGHT = 464;
const BENCH_BOTTOM = 256;
export const PROBE_POINTS: readonly ProbePoint[] = [
  { id: 'A', node: '1', at: { x: 256, y: TOP } },
  { id: 'B', node: 'a', at: { x: BENCH_RIGHT, y: 96 } },
  { id: 'C', node: 'b', at: { x: BENCH_RIGHT, y: 224 } },
  { id: 'D', node: '0', at: { x: 256, y: BENCH_BOTTOM } },
];
/** Ablage der roten bzw. schwarzen Messspitze (nicht angeschlossen) */
export const PROBE_PARK = {
  red: { x: 592, y: 112 },
  black: { x: 592, y: 208 },
} as const;

/**
 * Messplatz: Quelle U1 mit Schalter S1, R1 und R2 in Reihe, dazwischen die Drahtbrücke W1
 * (zum Ziehen, damit das Amperemeter in die Lücke kann). Messpunkte A (nach dem Schalter),
 * B (nach R1), C (vor R2), D (Minus). Das Multimeter M1 hängt an den gewählten Messpunkten.
 */
export function meterBenchScene({ U, R1, R2, sourceOn, bridge, meter }: MeterBenchParams): MeterBenchScene {
  const nodeOf = (p: ProbePointId | null) => (p === null ? null : PROBE_POINTS.find((q) => q.id === p)!.node);
  const src: Component = { kind: 'vsource', id: 'U1', pos: 's', neg: '0', U };
  const sw: Component = { kind: 'switch', id: 'S1', a: 's', b: '1', closed: sourceOn };
  const r1: Component = { kind: 'resistor', id: 'R1', a: '1', b: 'a', R: R1 };
  const w1: Component = { kind: 'wire', id: 'W1', a: 'a', b: 'b', removed: !bridge };
  const r2: Component = { kind: 'resistor', id: 'R2', a: 'b', b: '0', R: R2 };
  const m1: Component = {
    kind: 'meter',
    id: 'M1',
    plus: nodeOf(meter.plus),
    com: nodeOf(meter.com),
    mode: meter.mode,
    range: meter.range,
  };

  const L = new LayoutBuilder();
  const yMid = (TOP + BENCH_BOTTOM) / 2; // 160
  const [sp, sn] = L.place(src, {
    at: { x: SRC_X, y: yMid },
    rotation: 90,
    label: '',
    labelSide: 'right',
    voltageSymbol: 'U',
  });
  const [swa, swb] = L.place(sw, { at: { x: 176, y: TOP }, rotation: 0, labelSide: 'above' });
  const [r1a, r1b] = L.place(r1, {
    at: { x: 352, y: TOP },
    rotation: 0,
    labelSide: 'above',
    voltageSymbol: 'U₁',
  });
  const [wa, wb] = L.place(w1, {
    at: { x: BENCH_RIGHT, y: yMid },
    rotation: 90,
    label: '',
    labelSide: 'right',
  });
  const [r2a, r2b] = L.place(r2, {
    at: { x: 352, y: BENCH_BOTTOM },
    rotation: 180,
    labelSide: 'below',
    voltageSymbol: 'U₂',
  });
  const pt = (id: ProbePointId) => {
    const q = PROBE_POINTS.find((x) => x.id === id)!;
    return L.point(`${q.node}#tp${id}`, q.at);
  };
  const [A, B, C, D] = (['A', 'B', 'C', 'D'] as const).map(pt) as [string, string, string, string];
  const I = [term('R1')];
  L.wire({ from: sp, to: swa, via: [{ x: SRC_X, y: TOP }], carries: I, currentSymbol: 'I' });
  L.wire({ from: swb, to: A, carries: I });
  L.wire({ from: A, to: r1a, carries: I });
  L.wire({ from: r1b, to: B, via: [{ x: BENCH_RIGHT, y: TOP }], carries: I });
  L.wire({ from: B, to: wa, carries: I });
  L.wire({ from: wb, to: C, carries: [term('R2')] });
  L.wire({ from: C, to: r2a, via: [{ x: BENCH_RIGHT, y: BENCH_BOTTOM }], carries: [term('R2')] });
  L.wire({ from: r2b, to: D, carries: [term('R2')] });
  L.wire({ from: D, to: sn, via: [{ x: SRC_X, y: BENCH_BOTTOM }], carries: [term('R2')] });

  return {
    id: 'meter-bench',
    title: `Messplatz: Quelle ${sourceOn ? 'eingeschaltet' : 'ausgeschaltet'}, R1 und R2 in Reihe, Drahtbrücke ${bridge ? 'gesteckt' : 'gezogen'}`,
    circuit: { id: 'meter-bench', components: [src, sw, r1, w1, r2, m1] },
    schematic: L.build(),
    probePoints: PROBE_POINTS,
  };
}

/* ───────────── Versuch „Der Superkondensator“ (Abb. 1, 2, 3, 6, 7) ───────────── */

export type SupercapSetup = 'charge' | 'discharge' | 'led' | 'parallel' | 'series';

export interface SupercapSceneParams {
  setup: SupercapSetup;
  /** Spannung des Netzgeräts in V (Laden, parallel, Reihe) */
  U: number;
  /** Vorwiderstand R_V bzw. Entladewiderstand R_E in Ω; 0 = ohne (Drahtbrücke) */
  R: number;
  /** Kapazität je Superkondensator in F (Toleranz im realistischen Modus) */
  C: readonly number[];
  /** Spannung je Superkondensator zu Beginn in V (Plus gegen Minus) */
  u0: readonly number[];
  /** Netzgerät eingeschaltet bzw. Kippschalter S geschlossen */
  on: boolean;
  /** realistisch: ESR und Leckwiderstand im Superkondensator, Amperemeter 0,83 Ω */
  realistic: boolean;
  /** Superkondensator C₁ falsch herum (Minus am Pluspol) */
  reversed?: boolean | undefined;
  /** Durchlassspannung der blauen LED bei 20 mA in V */
  uf?: number | undefined;
  /** LED durchgebrannt */
  burnt?: boolean | undefined;
}

/** Innenwiderstand des Superkondensators (35 mΩ) und Leckwiderstand (2,5 V / 0,3 mA) */
/** „ohne Widerstand“ (Drahtbrücke): kleiner Restwiderstand statt 0 Ω, sonst rechnet der Solver NaN */
const SC_WIRE_R = 1e-3;

/**
 * Versuchsaufbauten des Arbeitsblatts „Der Superkondensator“ mit den Namen des Arbeitsblatts:
 * - charge (Abb. 1): Netzgerät → R_V → Amperemeter → C (Voltmeter parallel)
 * - discharge (Abb. 2): geladener C → S → R_E → Amperemeter → zurück
 * - led (Abb. 3): geladener C → S → R_V → blaue LED
 * - parallel (Abb. 6), series (Abb. 7, Messpunkte 1, 2, 3): Netzgerät → R_V → zwei Superkondensatoren
 * Der Schalter des Netzgeräts ist nicht gezeichnet (`PSU`). Im realistischen Modus liegen ESR (`ESR1`)
 * und Leckwiderstand (`LEAK1`) nur in der Netzliste. Knoten des Pluspols von C₁: „c“.
 */
export function supercapScene(p: SupercapSceneParams): Scene {
  const { setup, U, R, C, u0, on, realistic, reversed = false, uf = 2.3, burnt = false } = p;
  const two = setup === 'parallel' || setup === 'series';
  const comps: Component[] = [];
  const L = new LayoutBuilder();
  const bottom = TOP + (setup === 'series' ? 24 : 20) * GRID;
  const yMid = (TOP + bottom) / 2;
  const fromSource = setup === 'charge' || two;

  /** Superkondensator k zwischen plus und minus; realistisch mit ESR in Reihe und Leckwiderstand */
  const supercap = (k: number, plus: string, minus: string): Component => {
    const id = `C${k + 1}`;
    const inner = realistic ? `${plus}~${id}` : plus;
    const flip = k === 0 && reversed;
    const [a, b] = flip ? [minus, inner] : [inner, minus];
    const v = flip ? -(u0[k] ?? 0) : (u0[k] ?? 0);
    const cap: Component = {
      kind: 'capacitor',
      id,
      a,
      b,
      C: C[k] ?? 100,
      polarized: true,
      ...(v !== 0 ? { u0: v } : {}),
    };
    comps.push(cap);
    if (realistic) {
      comps.push({ kind: 'resistor', id: `ESR${k + 1}`, a: plus, b: inner, R: SUPERCAP.esr });
      comps.push({ kind: 'resistor', id: `LEAK${k + 1}`, a: inner, b: minus, R: SUPERCAP_R_LEAK });
    }
    return cap;
  };
  const ammeter = (plus: string, com: string): Component => {
    const m: Component = {
      kind: 'meter',
      id: 'A1',
      plus,
      com,
      mode: 'A_DC_mA',
      range: 0.2,
      shunt: realistic ? AMMETER_SHUNT_REAL : 0,
      fuse: null,
    };
    comps.push(m);
    return m;
  };
  const voltmeter = (id: string, plus: string, com: string): Component => {
    const m: Component = { kind: 'meter', id, plus, com, mode: 'V_DC', range: 20 };
    comps.push(m);
    return m;
  };
  const resistor = (id: string, a: string, b: string): Component => {
    const r: Component = { kind: 'resistor', id, a, b, R: Math.max(R, SC_WIRE_R) };
    comps.push(r);
    return r;
  };
  /** Superkondensator senkrecht; „+“ oben (falsch herum: unten) */
  const placeCap = (c: Component, at: Point, symbol: string): [string, string] => {
    const flip = c.id === 'C1' && reversed;
    const [pa, pb] = L.place(c, { at, rotation: flip ? 270 : 90, labelSide: 'right', voltageSymbol: symbol });
    return flip ? [pb, pa] : [pa, pb];
  };
  const placeVoltmeter = (m: Component, x: number, yTop: number, yBot: number, from: string, to: string) => {
    const [va, vb] = L.place(m, {
      at: { x, y: (yTop + yBot) / 2 },
      rotation: 90,
      label: '',
      labelSide: 'right',
    });
    L.wire({ from, to: va, via: [{ x, y: yTop }] });
    L.wire({ from: vb, to, via: [{ x, y: yBot }] });
  };

  if (fromSource) {
    // Netzgerät links, R_V oben, Amperemeter, Superkondensator(en) rechts
    const src: Component = { kind: 'vsource', id: 'U1', pos: 's', neg: '0', U };
    const psu: Component = { kind: 'switch', id: 'PSU', a: 's', b: '1', closed: on };
    comps.push(src, psu);
    const rv = resistor('RV', '1', setup === 'charge' ? '2' : 'c');
    const am = setup === 'charge' ? ammeter('2', 'c') : null;
    const xR = SRC_X + 14 * GRID;
    const xA = SRC_X + 28 * GRID;
    const xC = SRC_X + 40 * GRID;
    const [sp, sn] = L.place(src, {
      at: { x: SRC_X, y: yMid },
      rotation: 90,
      label: 'Netzgerät',
      labelSide: 'right',
      voltageSymbol: 'U',
    });
    const [ra, rb] = L.place(rv, {
      at: { x: xR, y: TOP },
      rotation: 0,
      label: 'R_V',
      labelSide: 'above',
      voltageSymbol: 'U_R',
    });
    const g0 = L.point('0', { x: xC, y: bottom });
    const I = [term('RV')];
    L.wire({ from: sp, to: ra, via: [{ x: SRC_X, y: TOP }], carries: I });
    let capTop: string;
    if (am) {
      const [aa, ab] = L.place(am, { at: { x: xA, y: TOP }, rotation: 0, label: '', labelSide: 'above' });
      L.wire({ from: rb, to: aa, carries: I, currentSymbol: 'I' });
      capTop = L.point('c', { x: xC, y: TOP });
      L.wire({ from: ab, to: capTop, carries: I });
    } else {
      capTop = L.point('c', { x: xC, y: TOP });
      L.wire({ from: rb, to: capTop, carries: I, currentSymbol: 'I' });
    }
    L.wire({ from: g0, to: sn, via: [{ x: SRC_X, y: bottom }], carries: I });

    if (setup === 'series') {
      const c1 = supercap(0, 'c', 'm');
      const c2 = supercap(1, 'm', '0');
      const y1 = TOP + 6 * GRID;
      const y2 = TOP + 18 * GRID;
      const [c1a, c1b] = placeCap(c1, { x: xC, y: y1 }, 'U_C1');
      const [c2a, c2b] = placeCap(c2, { x: xC, y: y2 }, 'U_C2');
      const mid = L.point('m', { x: xC, y: yMid });
      L.wire({ from: capTop, to: c1a, carries: I });
      L.wire({ from: c1b, to: mid, carries: I });
      L.wire({ from: mid, to: c2a, carries: I });
      L.wire({ from: c2b, to: g0, carries: I });
      const xV = xC + 14 * GRID;
      // V1 über beide (Messpunkte 1–3), V2 über C₂ (2–3) wie in Abb. 7
      placeVoltmeter(voltmeter('V2', 'm', '0'), xV, yMid, bottom, mid, g0);
      placeVoltmeter(voltmeter('V1', 'c', '0'), xV + 10 * GRID, TOP, bottom, capTop, g0);
    } else {
      const c1 = supercap(0, 'c', '0');
      const [c1a, c1b] = placeCap(c1, { x: xC, y: yMid }, 'U_C');
      L.wire({ from: capTop, to: c1a, carries: [term('C1')] });
      L.wire({ from: c1b, to: g0, carries: [term('C1')] });
      let xV = xC + 14 * GRID;
      if (setup === 'parallel') {
        const c2 = supercap(1, 'c', '0');
        const [c2a, c2b] = placeCap(c2, { x: xV, y: yMid }, 'U_C2');
        L.wire({ from: capTop, to: c2a, via: [{ x: xV, y: TOP }], carries: [term('C2')] });
        L.wire({ from: c2b, to: g0, via: [{ x: xV, y: bottom }], carries: [term('C2')] });
        xV += 14 * GRID;
      }
      placeVoltmeter(voltmeter('V1', 'c', '0'), xV, TOP, bottom, capTop, g0);
    }
  } else {
    // geladener Superkondensator links als Quelle, Voltmeter daneben, S und Widerstand oben
    const c1 = supercap(0, 'c', '0');
    const sw: Component = { kind: 'switch', id: 'S1', a: 'c', b: '1', closed: on };
    comps.push(sw);
    const isLed = setup === 'led';
    const r = resistor(isLed ? 'RV' : 'RE', '1', '2');
    const xV = SRC_X + 10 * GRID;
    const xS = SRC_X + 18 * GRID;
    const xR = SRC_X + 30 * GRID;
    const xA = SRC_X + 42 * GRID;
    const xRight = SRC_X + (isLed ? 42 : 52) * GRID;
    const [ca, cb] = placeCap(c1, { x: SRC_X, y: yMid }, 'U_C');
    const cTop = L.point('c', { x: xV, y: TOP });
    const g0 = L.point('0', { x: xV, y: bottom });
    const [sa, sb] = L.place(sw, { at: { x: xS, y: TOP }, rotation: 0, label: 'S', labelSide: 'above' });
    const [ra, rb] = L.place(r, {
      at: { x: xR, y: TOP },
      rotation: 0,
      label: isLed ? 'R_V' : 'R_E',
      labelSide: 'above',
      voltageSymbol: 'U_R',
    });
    const I = [term('S1')];
    L.wire({ from: ca, to: cTop, via: [{ x: SRC_X, y: TOP }], carries: I });
    L.wire({ from: cTop, to: sa, carries: I, currentSymbol: 'I' });
    L.wire({ from: sb, to: ra, carries: I });
    placeVoltmeter(voltmeter('V1', 'c', '0'), xV, TOP, bottom, cTop, g0);
    if (isLed) {
      const led: Component = {
        kind: 'led',
        id: 'D1',
        a: '2',
        b: '0',
        color: 'blue',
        uf,
        ...(burnt ? { burnt: true } : {}),
      };
      comps.push(led);
      const [la, lb] = L.place(led, {
        at: { x: xRight, y: yMid },
        rotation: 90,
        labelSide: 'left',
        voltageSymbol: 'U_F',
      });
      L.wire({ from: rb, to: la, via: [{ x: xRight, y: TOP }], carries: I });
      L.wire({ from: lb, to: g0, via: [{ x: xRight, y: bottom }], carries: I });
    } else {
      const am = ammeter('2', '0');
      const [aa, ab] = L.place(am, { at: { x: xA, y: TOP }, rotation: 0, label: '', labelSide: 'above' });
      L.wire({ from: rb, to: aa, carries: I });
      L.wire({
        from: ab,
        to: g0,
        via: [
          { x: xRight, y: TOP },
          { x: xRight, y: bottom },
        ],
        carries: I,
      });
    }
    L.wire({ from: g0, to: cb, via: [{ x: SRC_X, y: bottom }], carries: I });
  }

  const TITLES: Readonly<Record<SupercapSetup, string>> = {
    charge: 'Abb. 1: Superkondensator laden',
    discharge: 'Abb. 2: Superkondensator entladen',
    led: 'Abb. 3: LED-Langzeitversuch',
    parallel: 'Abb. 6: zwei Superkondensatoren parallel',
    series: 'Abb. 7: zwei Superkondensatoren in Reihe',
  };
  return {
    id: `supercap-${setup}`,
    title: TITLES[setup],
    circuit: { id: `supercap-${setup}`, components: comps },
    schematic: L.build(),
  };
}
