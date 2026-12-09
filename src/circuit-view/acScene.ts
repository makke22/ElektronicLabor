/**
 * Szenen für den Wechselstrom-Teil des Superkondensator-Arbeitsblatts:
 * Abb. 4 (Koffer-Kondensatoren in Reihe mit Messwiderstand), Abb. 5 (parallel mit Amperemetern)
 * und Abb. 8 (RC-Glied am Funktionsgenerator mit Oszilloskop).
 */
import type { Component } from '../engine';
import { GRID, LayoutBuilder, SRC_X, TOP, term, type Point, type Scene } from './scene';

export type AcFigure = 'ac-series' | 'ac-parallel' | 'scope';

export interface AcSceneParams {
  fig: AcFigure;
  /** Generator: Effektivwert (Abb. 4/5) bzw. Spitze-Spitze (Abb. 8) der Leerlaufspannung in V */
  U: number;
  /** Innenwiderstand des Generators in Ω (realistisch 50 Ω) */
  Ri: number;
  /** tatsächliche Kapazitäten C₁ … C₃ in F (Abb. 8: nur C₁) */
  C: readonly number[];
  /** Aufdruck der Kapazitäten in F (Beschriftung) */
  Cnom: readonly number[];
  /** Amperemeter-Innenwiderstand in Ω (Abb. 5) */
  shunt: number;
  /** Widerstand in Ω: R_M (Abb. 4) bzw. R (Abb. 8) */
  R: number;
}

/** Lage der Messpunkte (Abb. 4: A–E, Abb. 8: Tastköpfe K1/K2) im Schaltplan */
export interface AcPointLabel {
  label: string;
  at: Point;
  /** Textlage relativ zum Punkt */
  dx: number;
  dy: number;
}

export interface AcScene extends Scene {
  points: AcPointLabel[];
}

const NNBSP = ' ';
/** „0,22 µF“ wie im Arbeitsblatt (nicht „220 nF“) */
export const microFarad = (c: number) =>
  `${(c * 1e6).toLocaleString('de-DE', { maximumFractionDigits: 2 })}${NNBSP}µF`;
const ohmText = (r: number) =>
  r >= 1000
    ? `${(r / 1000).toLocaleString('de-DE', { maximumFractionDigits: 2 })}${NNBSP}kΩ`
    : `${r}${NNBSP}Ω`;

export function acScene(p: AcSceneParams): AcScene {
  const comps: Component[] = [];
  const L = new LayoutBuilder();
  const points: AcPointLabel[] = [];
  const gen = (pos: string, neg: string): Component => {
    const g: Component = {
      kind: 'vsource',
      id: 'G',
      pos,
      neg,
      U: p.U,
      ac: true,
      ...(p.Ri > 0 ? { Ri: p.Ri } : {}),
    };
    comps.push(g);
    return g;
  };
  const num = (v: number) => v.toLocaleString('de-DE', { maximumFractionDigits: 2 });
  /** Aufdruck sprechen, nicht den tatsächlichen Wert (der ist im Realmodus das Messergebnis) */
  const capSpoken = (k: number) =>
    `Kondensator C ${p.fig === 'scope' ? '' : k + 1}, ${num(p.Cnom[k]! * 1e6)} Mikrofarad`.replace(
      'C ,',
      'C,',
    );
  const cap = (k: number, a: string, b: string): Component => {
    const c: Component = { kind: 'capacitor', id: `C${k + 1}`, a, b, C: p.C[k]! };
    comps.push(c);
    return c;
  };

  if (p.fig === 'ac-series') {
    const bottom = TOP + 20 * GRID;
    const yMid = (TOP + bottom) / 2;
    const xR = SRC_X + 14 * GRID;
    const xC1 = SRC_X + 30 * GRID;
    const xC2 = SRC_X + 46 * GRID;
    const xRight = SRC_X + 58 * GRID;
    const g = gen('A', '0');
    const rm: Component = { kind: 'resistor', id: 'RM', a: 'A', b: 'B', R: p.R };
    comps.push(rm);
    const c1 = cap(0, 'B', 'C');
    const c2 = cap(1, 'C', 'D');
    const c3 = cap(2, 'D', '0');
    const I = [term('RM')];
    const [ga, gb] = L.place(g, {
      at: { x: SRC_X, y: yMid },
      rotation: 90,
      label: 'Generator',
      labelSide: 'right',
      valueText: `${p.U.toLocaleString('de-DE', { maximumFractionDigits: 2 })}${NNBSP}V~`,
      spokenLabel: `Funktionsgenerator, Sinus ${num(p.U)} Volt Effektivwert`,
    });
    const [ra, rb] = L.place(rm, {
      at: { x: xR, y: TOP },
      rotation: 0,
      label: 'R_M',
      labelSide: 'above',
      valueText: ohmText(p.R),
    });
    const [c1a, c1b] = L.place(c1, {
      at: { x: xC1, y: TOP },
      rotation: 0,
      labelSide: 'above',
      valueText: microFarad(p.Cnom[0]!),
      spokenLabel: capSpoken(0),
    });
    const [c2a, c2b] = L.place(c2, {
      at: { x: xC2, y: TOP },
      rotation: 0,
      labelSide: 'above',
      valueText: microFarad(p.Cnom[1]!),
      spokenLabel: capSpoken(1),
    });
    const [c3a, c3b] = L.place(c3, {
      at: { x: xRight, y: yMid },
      rotation: 90,
      labelSide: 'right',
      valueText: microFarad(p.Cnom[2]!),
      spokenLabel: capSpoken(2),
    });
    const A = L.point('A', { x: SRC_X, y: TOP });
    const B = L.point('B', { x: (xR + xC1) / 2, y: TOP });
    const C = L.point('C', { x: (xC1 + xC2) / 2, y: TOP });
    const D = L.point('D', { x: xRight, y: TOP });
    // Messpunkt E ist der Bezugsknoten (Masse)
    const E = L.point('0', { x: xRight, y: bottom });
    L.wire({ from: ga, to: A, carries: I });
    L.wire({ from: A, to: ra, carries: I, currentSymbol: 'I' });
    L.wire({ from: rb, to: B, carries: I });
    L.wire({ from: B, to: c1a, carries: I });
    L.wire({ from: c1b, to: C, carries: I });
    L.wire({ from: C, to: c2a, carries: I });
    L.wire({ from: c2b, to: D, carries: I });
    L.wire({ from: D, to: c3a, carries: I });
    L.wire({ from: c3b, to: E, carries: I });
    L.wire({ from: E, to: gb, via: [{ x: SRC_X, y: bottom }], carries: I });
    const at = (id: string) => L.pointAt(id);
    points.push(
      { label: 'A', at: at(A), dx: -10, dy: -8 },
      { label: 'B', at: at(B), dx: 0, dy: 22 },
      { label: 'C', at: at(C), dx: 0, dy: 22 },
      { label: 'D', at: at(D), dx: 10, dy: -8 },
      { label: 'E', at: at(E), dx: 10, dy: 18 },
    );
    return {
      id: 'supercap-ac-series',
      title: 'Abb. 4: drei Kondensatoren in Reihe mit Messwiderstand am Generator',
      circuit: { id: 'supercap-ac-series', components: comps },
      schematic: L.build(),
      points,
    };
  }

  if (p.fig === 'ac-parallel') {
    const bottom = TOP + 26 * GRID;
    const yA = TOP + 8 * GRID;
    const yC = TOP + 18 * GRID;
    const yMid = (TOP + bottom) / 2;
    const xTot = SRC_X + 13 * GRID;
    const xs = [SRC_X + 26 * GRID, SRC_X + 40 * GRID, SRC_X + 54 * GRID];
    const xV = SRC_X + 68 * GRID;
    const g = gen('g', '0');
    const amm = (id: string, plus: string, com: string): Component => {
      const m: Component = {
        kind: 'meter',
        id,
        plus,
        com,
        mode: 'A_DC_mA',
        range: 0.2,
        shunt: p.shunt,
        fuse: null,
      };
      comps.push(m);
      return m;
    };
    const tot = amm('Iges', 'g', '1');
    const [ga, gb] = L.place(g, {
      at: { x: SRC_X, y: yMid },
      rotation: 90,
      label: 'Generator',
      labelSide: 'right',
      valueText: `${p.U.toLocaleString('de-DE', { maximumFractionDigits: 2 })}${NNBSP}V~`,
      spokenLabel: `Funktionsgenerator, Sinus ${num(p.U)} Volt Effektivwert`,
    });
    const [ta, tb] = L.place(tot, {
      at: { x: xTot, y: TOP },
      rotation: 0,
      label: 'I_ges',
      labelSide: 'above',
    });
    const all = [term('Iges')];
    L.wire({ from: ga, to: ta, via: [{ x: SRC_X, y: TOP }], carries: all });
    let prevTop = tb;
    let prevBot: string | null = null;
    xs.forEach((x, k) => {
      const m = amm(`I${k + 1}`, '1', `c${k + 1}`);
      const c = cap(k, `c${k + 1}`, '0');
      const top = L.point(`1#n${k}`, { x, y: TOP });
      const bot = L.point(`0#n${k}`, { x, y: bottom });
      const [ma, mb] = L.place(m, { at: { x, y: yA }, rotation: 90, label: `I_${k + 1}`, labelSide: 'left' });
      const [ca, cb] = L.place(c, {
        at: { x, y: yC },
        rotation: 90,
        labelSide: 'right',
        valueText: microFarad(p.Cnom[k]!),
        spokenLabel: capSpoken(k),
      });
      L.wire({ from: prevTop, to: top, carries: xs.slice(k).map((_, j) => term(`I${k + j + 1}`)) });
      L.wire({ from: top, to: ma, carries: [term(`I${k + 1}`)] });
      L.wire({ from: mb, to: ca, carries: [term(`C${k + 1}`)] });
      L.wire({ from: cb, to: bot, carries: [term(`C${k + 1}`)] });
      if (prevBot)
        L.wire({ from: bot, to: prevBot, carries: xs.slice(k).map((_, j) => term(`C${k + j + 1}`)) });
      prevTop = top;
      prevBot = bot;
    });
    const gBot = L.point('0#g', { x: SRC_X, y: bottom });
    L.wire({ from: '0#n0', to: gBot, carries: all });
    L.wire({ from: gBot, to: gb, carries: all });
    // Voltmeter U_C rechts an den Kondensatoren
    const vm: Component = { kind: 'meter', id: 'V1', plus: '1', com: '0', mode: 'V_DC', range: 20 };
    comps.push(vm);
    const [va, vb] = L.place(vm, { at: { x: xV, y: yMid }, rotation: 90, label: 'U_C', labelSide: 'right' });
    L.wire({ from: prevTop, to: va, via: [{ x: xV, y: TOP }] });
    L.wire({ from: vb, to: prevBot!, via: [{ x: xV, y: bottom }] });
    return {
      id: 'supercap-ac-parallel',
      title: 'Abb. 5: drei Kondensatoren parallel am Generator mit Amperemetern',
      circuit: { id: 'supercap-ac-parallel', components: comps },
      schematic: L.build(),
      points,
    };
  }

  // Abb. 8: Generator → R → C, Kanal 1 an der Quelle, Kanal 2 am Kondensator
  const bottom = TOP + 18 * GRID;
  const yMid = (TOP + bottom) / 2;
  const xR = SRC_X + 16 * GRID;
  const xC = SRC_X + 32 * GRID;
  const g = gen('1', '0');
  const r: Component = { kind: 'resistor', id: 'R1', a: '1', b: '2', R: p.R };
  comps.push(r);
  const c = cap(0, '2', '0');
  const [ga, gb] = L.place(g, {
    at: { x: SRC_X, y: yMid },
    rotation: 90,
    label: 'Generator',
    labelSide: 'right',
    valueText: `${p.U.toLocaleString('de-DE', { maximumFractionDigits: 2 })}${NNBSP}V${NNBSP}ss`,
    spokenLabel: `Funktionsgenerator, ${num(p.U)} Volt Spitze-Spitze`,
  });
  const [ra, rb] = L.place(r, {
    at: { x: xR, y: TOP },
    rotation: 0,
    label: 'R',
    labelSide: 'above',
    valueText: ohmText(p.R),
  });
  const [ca, cb] = L.place(c, {
    at: { x: xC, y: yMid },
    rotation: 90,
    label: 'C',
    labelSide: 'right',
    valueText: microFarad(p.Cnom[0]!),
    spokenLabel: capSpoken(0),
  });
  const n1 = L.point('1', { x: SRC_X, y: TOP });
  const n2 = L.point('2', { x: xC, y: TOP });
  const g0 = L.point('0', { x: xC, y: bottom });
  const I = [term('R1')];
  L.wire({ from: ga, to: n1, carries: I });
  L.wire({ from: n1, to: ra, carries: I, currentSymbol: 'i' });
  L.wire({ from: rb, to: n2, carries: I });
  L.wire({ from: n2, to: ca, carries: I });
  L.wire({ from: cb, to: g0, carries: I });
  L.wire({ from: g0, to: gb, via: [{ x: SRC_X, y: bottom }], carries: I });
  points.push(
    { label: 'K1', at: L.pointAt(n1), dx: -10, dy: -8 },
    { label: 'K2', at: L.pointAt(n2), dx: 12, dy: -8 },
  );
  return {
    id: 'supercap-ac-scope',
    title: 'Abb. 8: RC-Glied am Funktionsgenerator, Kanal 1 an der Quelle, Kanal 2 am Kondensator',
    circuit: { id: 'supercap-ac-scope', components: comps },
    schematic: L.build(),
    points,
  };
}
