/**
 * Szenenmodell (ADR 0003): Netzliste + Schaltplan-Layout aus einer Hand.
 *
 * Koordinaten sind SVG-Nutzereinheiten im 8-pt-Raster (alle Werte Vielfache von 8).
 * Zweipolige Bauteile haben einen Anschlussabstand von PART_SPAN; `at` ist die Mitte.
 * Bei `rotation: 0` liegt der erste Anschluss links, der zweite rechts; Drehung im Uhrzeigersinn
 * (90 → erster Anschluss oben).
 */
import type { Circuit, Component, ComponentId, NodeId } from '../engine';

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
    default:
      return [c.a, c.b];
  }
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

const SRC_X = 12 * GRID; // 96
const TOP = 8 * GRID; // 64

function checkCount(n: number, what: string): void {
  if (!Number.isInteger(n) || n < 2 || n > 6) {
    throw new RangeError(`${what}: 2 bis 6 Widerstände erwartet, erhalten ${n}`);
  }
}

class LayoutBuilder {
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
    const [pa, pb] = terminalPoints(placement);
    const [na, nb] = terminalNodes(c);
    return [this.point(`${na}#${c.id}`, pa), this.point(`${nb}#${c.id}`, pb)];
  }

  wire(w: SchematicWire): void {
    this.wires.push(w);
  }

  build(): SchematicLayout {
    return { nodes: this.nodes, parts: this.parts, wires: this.wires };
  }
}

const term = (id: ComponentId, sign: 1 | -1 = 1): WireCurrentTerm => ({ id, sign });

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
