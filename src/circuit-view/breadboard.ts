/**
 * Steckbrett (Breadboard): Geometrie, Kontaktreihen und Netzliste.
 *
 * Aufbau wie ein übliches Steckbrett für Schülerversuche:
 * - oben zwei Versorgungsschienen (+ und −), unten zwei weitere,
 * - je Spalte zwei Kontaktreihen: Löcher a–e (obere Hälfte) und f–j (untere Hälfte),
 *   getrennt durch den Mittelsteg.
 * Jedes Bauteil steckt mit seinen Beinen in Löchern. Löcher derselben Kontaktreihe bzw.
 * Schiene sind leitend verbunden – sie bilden einen Knoten der Netzliste.
 */
import { GROUND, type Circuit, type Component, type NodeId } from '../engine';
import type { Point } from './scene';

export const BB_COLS = 16;
export const BB_PITCH = 24;
export const BB_ROWS = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j'] as const;
export type BoardRow = (typeof BB_ROWS)[number];
/** Schienen: oben plus/minus, unten plus/minus */
export const BB_RAILS = ['tp', 'tm', 'bp', 'bm'] as const;
export type BoardRail = (typeof BB_RAILS)[number];

/** Loch: Reihe a–j bzw. Schiene und Spalte 1 … BB_COLS, z. B. „c7“ oder „tp3“ */
export type HoleId = `${BoardRow}${number}` | `${BoardRail}${number}`;

const X0 = 48;
const Y = {
  tp: 24,
  tm: 48,
  a: 96,
  b: 120,
  c: 144,
  d: 168,
  e: 192,
  f: 240,
  g: 264,
  h: 288,
  i: 312,
  j: 336,
  bp: 384,
  bm: 408,
} as const;

/** Außenmaße des Bretts in Schaltplan-Einheiten */
export const BB_SIZE = { x: 0, y: 0, width: X0 * 2 + (BB_COLS - 1) * BB_PITCH, height: 432 } as const;

function parse(hole: HoleId): { row: BoardRow | BoardRail; col: number } {
  const m = /^(tp|tm|bp|bm|[a-j])(\d+)$/.exec(hole);
  if (!m) throw new RangeError(`Loch ${hole} gibt es nicht`);
  const col = Number(m[2]);
  if (col < 1 || col > BB_COLS) throw new RangeError(`Loch ${hole}: Spalte 1 bis ${BB_COLS}`);
  return { row: m[1] as BoardRow | BoardRail, col };
}

export function holeAt(hole: HoleId): Point {
  const { row, col } = parse(hole);
  return { x: X0 + (col - 1) * BB_PITCH, y: Y[row] };
}

/**
 * Kontaktreihe (= Knoten) eines Lochs. Obere Hälfte „o7“, untere „u7“; Schienen „tp“, „tm“, „bp“, „bm“.
 * Die obere Minus-Schiene ist der Bezugsknoten (Masse) der Netzliste.
 */
export function stripOf(hole: HoleId): NodeId {
  const { row, col } = parse(hole);
  if (row === 'tm') return GROUND;
  if (row === 'tp' || row === 'bp' || row === 'bm') return row;
  return 'abcde'.includes(row) ? `o${col}` : `u${col}`;
}

/** Alle Löcher einer Kontaktreihe bzw. Schiene */
export function holesOfStrip(strip: NodeId): HoleId[] {
  const cols = Array.from({ length: BB_COLS }, (_, k) => k + 1);
  if (strip === GROUND) return cols.map((c) => `tm${c}` as HoleId);
  if (strip === 'tp' || strip === 'bp' || strip === 'bm') return cols.map((c) => `${strip}${c}` as HoleId);
  const m = /^([ou])(\d+)$/.exec(strip);
  if (!m) return [];
  const rows = m[1] === 'o' ? BB_ROWS.slice(0, 5) : BB_ROWS.slice(5);
  return rows.map((r) => `${r}${m[2]}` as HoleId);
}

export const ALL_HOLES: readonly HoleId[] = [
  ...BB_RAILS.slice(0, 2).flatMap((r) => Array.from({ length: BB_COLS }, (_, k) => `${r}${k + 1}` as HoleId)),
  ...BB_ROWS.flatMap((r) => Array.from({ length: BB_COLS }, (_, k) => `${r}${k + 1}` as HoleId)),
  ...BB_RAILS.slice(2).flatMap((r) => Array.from({ length: BB_COLS }, (_, k) => `${r}${k + 1}` as HoleId)),
];

/* ───────────── Bauteile auf dem Brett ───────────── */

export type BoardPart =
  | { kind: 'resistor'; id: string; pins: [HoleId, HoleId]; R: number }
  | { kind: 'jumper'; id: string; pins: [HoleId, HoleId]; color: 'red' | 'black' | 'blue' };

export interface Board {
  /** Batterie: Plus an die obere Plus-Schiene, Minus an die obere Minus-Schiene */
  U: number;
  parts: BoardPart[];
}

/** Netzliste des Aufbaus: Knoten sind die Kontaktreihen, in denen Beine stecken */
export function boardCircuit(board: Board, id = 'breadboard'): Circuit {
  const components: Component[] = [{ kind: 'vsource', id: 'U1', pos: 'tp', neg: GROUND, U: board.U }];
  for (const p of board.parts) {
    const [a, b] = p.pins.map(stripOf) as [NodeId, NodeId];
    if (p.kind === 'resistor') components.push({ kind: 'resistor', id: p.id, a, b, R: p.R });
    else components.push({ kind: 'wire', id: p.id, a, b });
  }
  return { id, components };
}

/* ───────────── Aufbauten ───────────── */

export type BoardCircuitKind = 'series' | 'parallel';
/** Aufbaufehler: richtig, beide Beine in einer Kontaktreihe, über den Mittelsteg gesteckt */
export type BoardFault = 'none' | 'same-strip' | 'across-gap';
export const BOARD_FAULTS: readonly BoardFault[] = ['none', 'same-strip', 'across-gap'];

/**
 * Vorgefertigte Aufbauten: Reihen- oder Parallelschaltung aus R₁ und R₂ an der Batterie,
 * richtig gesteckt oder mit einem typischen Steckfehler.
 */
export function boardLayout(
  kind: BoardCircuitKind,
  R: readonly [number, number],
  U: number,
  fault: BoardFault = 'none',
): Board {
  const [R1, R2] = R;
  if (kind === 'series') {
    // + → o3 → R₁ → o8 → R₂ → o13 → −
    const r2: [HoleId, HoleId] = fault === 'same-strip' ? ['c8', 'e8'] : ['c8', 'c13'];
    // Rückleiter zur Minus-Schiene: richtig aus o13, beim Fehler aus o8 bzw. aus der unteren Hälfte u13
    const back: [HoleId, HoleId] =
      fault === 'same-strip' ? ['a8', 'tm8'] : fault === 'across-gap' ? ['f13', 'tm13'] : ['a13', 'tm13'];
    return {
      U,
      parts: [
        { kind: 'jumper', id: 'J1', pins: ['tp3', 'a3'], color: 'red' },
        { kind: 'resistor', id: 'R1', pins: ['b3', 'b8'], R: R1 },
        { kind: 'resistor', id: 'R2', pins: r2, R: R2 },
        { kind: 'jumper', id: 'J2', pins: back, color: 'black' },
      ],
    };
  }
  // parallel: R₁ und R₂ zwischen o4 und o10
  const r2: [HoleId, HoleId] = fault === 'same-strip' ? ['d4', 'e4'] : ['d4', 'd10'];
  const back: [HoleId, HoleId] = fault === 'across-gap' ? ['f10', 'tm10'] : ['a10', 'tm10'];
  return {
    U,
    parts: [
      { kind: 'jumper', id: 'J1', pins: ['tp4', 'a4'], color: 'red' },
      { kind: 'resistor', id: 'R1', pins: ['b4', 'b10'], R: R1 },
      { kind: 'resistor', id: 'R2', pins: r2, R: R2 },
      { kind: 'jumper', id: 'J2', pins: back, color: 'black' },
    ],
  };
}
