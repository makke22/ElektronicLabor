/**
 * Schwingkreis: freie Schwingung (Kondensator am Netzgerät laden, dann über R und L entladen) und
 * Resonanzkreise am Funktionsgenerator (Reihen- und Parallelschwingkreis).
 */
import type { Component } from '../engine';
import { GRID, LayoutBuilder, SRC_X, TOP, term, type Scene } from './scene';

const NNBSP = ' ';
const BOTTOM = TOP + 24 * GRID; // 256
const MID = (TOP + BOTTOM) / 2; // 160

export type SwingMode = 'charge' | 'swing';

export interface LcSceneParams {
  /** Ladespannung des Netzgeräts in V */
  U0: number;
  /** Dämpfungswiderstand in Ω; 0 = kein Widerstand (nur Leitung) */
  R: number;
  L: number;
  C: number;
  /** Schalter: „charge“ lädt C am Netzgerät, „swing“ verbindet C mit R und L */
  mode: SwingMode;
}

/**
 * Freie Schwingung: Netzgerät U → S₁ → Knoten k; C₁ von k nach Masse; S₂ → R₁ → L₁ zurück nach Masse.
 * Knoten: „1“ (Netzgerät), „k“ (Plusplatte), „r“ (hinter S₂), „b“ (zwischen R₁ und L₁), „0“.
 */
export function lcScene({ U0, R, L, C, mode }: LcSceneParams): Scene {
  const xK = SRC_X + 16 * GRID; // 224
  const xS2 = xK + 8 * GRID; // 288
  const xR = xK + 20 * GRID; // 384
  const xL = xK + 32 * GRID; // 480
  const withR = R > 0;
  const nodeB = withR ? 'b' : 'r';

  const src: Component = { kind: 'vsource', id: 'U1', pos: '1', neg: '0', U: U0 };
  const s1: Component = { kind: 'switch', id: 'S1', a: '1', b: 'k', closed: mode === 'charge' };
  const cap: Component = { kind: 'capacitor', id: 'C1', a: 'k', b: '0', C, u0: U0 };
  const s2: Component = { kind: 'switch', id: 'S2', a: 'k', b: 'r', closed: mode === 'swing' };
  const res: Component = { kind: 'resistor', id: 'R1', a: 'r', b: 'b', R };
  const coil: Component = { kind: 'inductor', id: 'L1', a: nodeB, b: '0', L };

  const B = new LayoutBuilder();
  const [sp, sn] = B.place(src, {
    at: { x: SRC_X, y: MID },
    rotation: 90,
    label: '',
    labelSide: 'left',
    voltageSymbol: 'U',
  });
  const [s1a, s1b] = B.place(s1, { at: { x: (SRC_X + xK) / 2, y: TOP }, rotation: 0, labelSide: 'above' });
  const k = B.point('k', { x: xK, y: TOP });
  const [ca, cb] = B.place(cap, {
    at: { x: xK, y: MID },
    rotation: 90,
    labelSide: 'left',
    voltageSymbol: 'u_C',
  });
  const g0 = B.point('0', { x: xK, y: BOTTOM });
  const [s2a, s2b] = B.place(s2, { at: { x: xS2, y: TOP }, rotation: 0, labelSide: 'above' });
  const [la, lb] = B.place(coil, {
    at: { x: xL, y: MID },
    rotation: 90,
    labelSide: 'right',
    voltageSymbol: 'u_L',
  });
  const lBot = B.point('0#l', { x: xL, y: BOTTOM });

  B.wire({ from: sp, to: s1a, via: [{ x: SRC_X, y: TOP }], carries: [term('S1')] });
  B.wire({ from: s1b, to: k, carries: [term('S1')] });
  B.wire({ from: k, to: ca, carries: [term('C1')] });
  B.wire({ from: cb, to: g0, carries: [term('C1')] });
  B.wire({ from: k, to: s2a, carries: [term('S2')] });
  if (withR) {
    const [ra, rb] = B.place(res, {
      at: { x: xR, y: TOP },
      rotation: 0,
      labelSide: 'above',
      voltageSymbol: 'u_R',
    });
    B.wire({ from: s2b, to: ra, carries: [term('R1')] });
    B.wire({ from: rb, to: la, via: [{ x: xL, y: TOP }], carries: [term('L1')] });
  } else {
    B.wire({ from: s2b, to: la, via: [{ x: xL, y: TOP }], carries: [term('L1')] });
  }
  B.wire({ from: lb, to: lBot, carries: [term('L1')] });
  B.wire({ from: lBot, to: g0, carries: [term('L1')], currentSymbol: 'i', currentLabelSide: 'below' });
  B.wire({ from: g0, to: sn, via: [{ x: SRC_X, y: BOTTOM }], carries: [term('S1')] });

  return {
    id: 'lc',
    title: 'Schwingkreis: Netzgerät, Umschalter, Kondensator, Widerstand und Spule',
    circuit: { id: 'lc', components: withR ? [src, s1, cap, s2, res, coil] : [src, s1, cap, s2, coil] },
    schematic: B.build(),
  };
}

export type ResonanceKind = 'series' | 'parallel';

export interface ResonanceSceneParams {
  kind: ResonanceKind;
  /** Effektivwert des Funktionsgenerators in V */
  U: number;
  /** Innenwiderstand des Generators in Ω */
  Ri: number;
  /** Frequenz in Hz (nur Beschriftung) */
  f: number;
  /** Verlustwiderstand in Ω (Reihe: R₁ im Kreis; parallel: Wicklungswiderstand der Spule) */
  R: number;
  L: number;
  C: number;
  /** Vorwiderstand vor dem Parallelschwingkreis in Ω */
  RV: number;
}

const hz = (f: number) => `${f.toLocaleString('de-DE', { maximumSignificantDigits: 3 })}${NNBSP}Hz`;

/**
 * Resonanzkreis am Funktionsgenerator G.
 * Reihe: G → R₁ → L₁ → C₁ → Masse (Knoten „1“, „2“, „3“). Parallel: G → R_V → Knoten p; C₁ von p nach
 * Masse; R₁ → L₁ von p über q nach Masse.
 */
export function resonanceScene(p: ResonanceSceneParams): Scene {
  const gen: Component = { kind: 'vsource', id: 'G', pos: '1', neg: '0', U: p.U, Ri: p.Ri, ac: true };
  const B = new LayoutBuilder();
  const [gp, gn] = B.place(gen, {
    at: { x: SRC_X, y: MID },
    rotation: 90,
    label: 'G',
    labelSide: 'left',
    valueText: `${p.U.toLocaleString('de-DE')}${NNBSP}V~ · ${hz(p.f)}`,
    spokenLabel: `Funktionsgenerator G, ${p.U.toLocaleString('de-DE')} Volt, ${p.f.toLocaleString('de-DE', { maximumSignificantDigits: 3 })} Hertz`,
  });

  if (p.kind === 'series') {
    const withR = p.R > 0;
    const nL = withR ? '2' : '1';
    const res: Component = { kind: 'resistor', id: 'R1', a: '1', b: '2', R: p.R };
    const coil: Component = { kind: 'inductor', id: 'L1', a: nL, b: '3', L: p.L };
    const cap: Component = { kind: 'capacitor', id: 'C1', a: '3', b: '0', C: p.C };
    const xR = SRC_X + 14 * GRID; // 208
    const xL = SRC_X + 28 * GRID; // 320
    const xC = SRC_X + 40 * GRID; // 416
    const [la, lb] = B.place(coil, {
      at: { x: xL, y: TOP },
      rotation: 0,
      labelSide: 'above',
      voltageSymbol: 'U_L',
    });
    const [ca, cb] = B.place(cap, {
      at: { x: xC, y: MID },
      rotation: 90,
      labelSide: 'right',
      voltageSymbol: 'U_C',
    });
    const g0 = B.point('0', { x: xC, y: BOTTOM });
    if (withR) {
      const [ra, rb] = B.place(res, {
        at: { x: xR, y: TOP },
        rotation: 0,
        labelSide: 'above',
        voltageSymbol: 'U_R',
      });
      B.wire({ from: gp, to: ra, via: [{ x: SRC_X, y: TOP }], carries: [term('R1')] });
      B.wire({ from: rb, to: la, carries: [term('L1')] });
    } else {
      B.wire({ from: gp, to: la, via: [{ x: SRC_X, y: TOP }], carries: [term('L1')] });
    }
    B.wire({ from: lb, to: ca, via: [{ x: xC, y: TOP }], carries: [term('C1')] });
    B.wire({ from: cb, to: g0, carries: [term('C1')] });
    B.wire({
      from: g0,
      to: gn,
      via: [{ x: SRC_X, y: BOTTOM }],
      carries: [term('C1')],
      currentSymbol: 'I',
      currentLabelSide: 'below',
    });
    return {
      id: 'resonance-series',
      title: 'Reihenschwingkreis am Funktionsgenerator',
      circuit: { id: 'resonance-series', components: withR ? [gen, res, coil, cap] : [gen, coil, cap] },
      schematic: B.build(),
    };
  }

  const withR = p.R > 0;
  const nL = withR ? 'q' : 'p';
  const rv: Component = { kind: 'resistor', id: 'RV', a: '1', b: 'p', R: p.RV };
  const cap: Component = { kind: 'capacitor', id: 'C1', a: 'p', b: '0', C: p.C };
  const res: Component = { kind: 'resistor', id: 'R1', a: 'p', b: 'q', R: p.R };
  const coil: Component = { kind: 'inductor', id: 'L1', a: nL, b: '0', L: p.L };
  const xV = SRC_X + 14 * GRID; // 208
  const xP = SRC_X + 28 * GRID; // 320
  const xB = SRC_X + 42 * GRID; // 432
  const [va, vb] = B.place(rv, {
    at: { x: xV, y: TOP },
    rotation: 0,
    label: 'R_V',
    labelSide: 'above',
  });
  const pTop = B.point('p', { x: xP, y: TOP });
  const [ca, cb] = B.place(cap, {
    at: { x: xP, y: MID },
    rotation: 90,
    labelSide: 'left',
    voltageSymbol: 'U_p',
  });
  const g0 = B.point('0', { x: xP, y: BOTTOM });
  const bBot = B.point('0#b', { x: xB, y: BOTTOM });
  B.wire({
    from: gp,
    to: va,
    via: [{ x: SRC_X, y: TOP }],
    carries: [term('RV')],
    currentSymbol: 'I',
    currentLabelSide: 'above',
  });
  B.wire({ from: vb, to: pTop, carries: [term('RV')] });
  B.wire({ from: pTop, to: ca, carries: [term('C1')] });
  B.wire({ from: cb, to: g0, carries: [term('C1')] });
  if (withR) {
    const [ra, rb] = B.place(res, { at: { x: xB, y: TOP + 7 * GRID }, rotation: 90, labelSide: 'right' });
    const [la, lb] = B.place(coil, { at: { x: xB, y: TOP + 17 * GRID }, rotation: 90, labelSide: 'right' });
    B.wire({ from: pTop, to: ra, via: [{ x: xB, y: TOP }], carries: [term('R1')] });
    B.wire({ from: rb, to: la, carries: [term('L1')] });
    B.wire({ from: lb, to: bBot, carries: [term('L1')] });
  } else {
    const [la, lb] = B.place(coil, { at: { x: xB, y: MID }, rotation: 90, labelSide: 'right' });
    B.wire({ from: pTop, to: la, via: [{ x: xB, y: TOP }], carries: [term('L1')] });
    B.wire({ from: lb, to: bBot, carries: [term('L1')] });
  }
  B.wire({ from: bBot, to: g0, carries: [term('L1')] });
  B.wire({ from: g0, to: gn, via: [{ x: SRC_X, y: BOTTOM }], carries: [term('RV')] });
  return {
    id: 'resonance-parallel',
    title: 'Parallelschwingkreis hinter einem Vorwiderstand am Funktionsgenerator',
    circuit: {
      id: 'resonance-parallel',
      components: withR ? [gen, rv, cap, res, coil] : [gen, rv, cap, coil],
    },
    schematic: B.build(),
  };
}
