/**
 * Versuch Transformator: Stelltrafo (Wechsel- oder Gleichspannung) → Amperemeter A₁ → Voltmeter V₁ →
 * Transformator T → Amperemeter A₂ → Voltmeter V₂ → Lastwiderstand R_L (oder Leerlauf).
 * Primär- und Sekundärkreis sind galvanisch getrennt.
 */
import {
  hpsTransformer,
  LAB_TRANSFORMER,
  labTransformer,
  type Component,
  type LabCoil,
  type Meter,
  type TrafoCore,
} from '../engine';
import { GRID, LayoutBuilder, SRC_X, TOP, type Scene } from './scene';

export interface TransformerSceneParams {
  /** Spannung des Stelltrafos in V (Effektivwert bzw. Gleichspannung) */
  U: number;
  /** Wechselspannung (sonst Gleichspannung) */
  ac: boolean;
  /** Windungszahlen: Schullabor 250/500/1000, hps-Koffer 300/900 */
  N1: number;
  N2: number;
  /** Versuchsplatz hps-Koffer: Funktionsgenerator 1 kHz, Schnittbandkern (Kern geschlossen, Luftspalt oder ohne) */
  hps?: TrafoCore | undefined;
  /** Lastwiderstand in Ω; null = Leerlauf */
  RL: number | null;
  /** realistisches Modell: Kupfer, Streuung, Eisenverluste, Amperemeter mit Innenwiderstand */
  realistic: boolean;
}

/** Knoten: primär 1 (Quelle +), a (nach A₁), 0 (Masse); sekundär s (Wicklungsanfang), b (nach A₂), r (Rückleiter) */
export const TRAFO_NODES = { p1: 'a', p2: '0', s1: 's', s2: 'r' } as const;

const NNBSP = ' ';

export function transformerScene(p: TransformerSceneParams): Scene {
  const amm = (id: string, plus: string, com: string): Meter => ({
    kind: 'meter',
    id,
    plus,
    com,
    mode: 'A_DC_10A',
    range: 10,
    fuse: null,
    shunt: p.realistic ? LAB_TRANSFORMER.ammeterShunt : 0,
  });
  const volt = (id: string, plus: string, com: string): Meter => ({
    kind: 'meter',
    id,
    plus,
    com,
    mode: 'V_DC',
    range: 20,
  });
  const src: Component = {
    kind: 'vsource',
    id: 'U1',
    pos: '1',
    neg: '0',
    U: p.U,
    ...(p.ac ? { ac: true } : {}),
  };
  const A1 = amm('A1', '1', 'a');
  const V1 = volt('V1', 'a', '0');
  const T =
    p.hps !== undefined
      ? hpsTransformer('T', TRAFO_NODES, p.N1, p.N2, p.hps)
      : labTransformer('T', TRAFO_NODES, p.N1 as LabCoil, p.N2 as LabCoil, p.realistic);
  const A2 = amm('A2', 's', 'b');
  const V2 = volt('V2', 'b', 'r');
  const RL: Component | null = p.RL === null ? null : { kind: 'resistor', id: 'RL', a: 'b', b: 'r', R: p.RL };

  // Schienen oben/unten, Trafo in der Mitte; seine Anschlüsse laufen nach außen, damit die
  // Beschriftung über dem Trafo frei bleibt
  const top = TOP; // 64
  const mid = top + 12 * GRID; // 160
  const bottom = mid + 12 * GRID; // 256
  const L = new LayoutBuilder();
  const [s1, s0] = L.place(src, {
    at: { x: SRC_X, y: mid },
    rotation: 90,
    label: '',
    labelSide: 'left',
    valueText: `${p.U.toLocaleString('de-DE', { maximumFractionDigits: 1 })}${NNBSP}V${p.ac ? '~' : ' DC'}${p.hps !== undefined ? ` 1${NNBSP}kHz` : ''}`,
    spokenLabel:
      p.hps !== undefined
        ? `Funktionsgenerator, Sinus ${p.U.toLocaleString('de-DE')} Volt, 1 Kilohertz`
        : p.ac
          ? `Stelltransformator, Wechselspannung ${p.U.toLocaleString('de-DE')} Volt, 50 Hertz`
          : `Netzgerät, Gleichspannung ${p.U.toLocaleString('de-DE')} Volt`,
  });
  const xA1 = SRC_X + 10 * GRID; // 176
  const [a1p, a1c] = L.place(A1, { at: { x: xA1, y: top }, rotation: 0, label: 'A₁', labelSide: 'above' });
  const xV1 = SRC_X + 18 * GRID; // 240
  const [v1p, v1c] = L.place(V1, { at: { x: xV1, y: mid }, rotation: 90, label: 'V₁', labelSide: 'right' });
  const xT = SRC_X + 32 * GRID; // 352
  const [tp1, tp2] = L.place(T, {
    at: { x: xT, y: mid },
    rotation: 0,
    label: 'T',
    labelSide: 'above',
    valueText: `${p.N1} : ${p.N2}`,
    spokenLabel: `Transformator T, Primärwicklung ${p.N1} Windungen, Sekundärwicklung ${p.N2} Windungen`,
  });
  const xA2 = xT + 12 * GRID; // 448
  const [a2p, a2c] = L.place(A2, { at: { x: xA2, y: top }, rotation: 0, label: 'A₂', labelSide: 'above' });
  const xV2 = xT + 20 * GRID; // 512
  const [v2p, v2c] = L.place(V2, { at: { x: xV2, y: mid }, rotation: 90, label: 'V₂', labelSide: 'right' });
  const xR = xV2 + 10 * GRID; // 592
  const pIn = xT - 6 * GRID; // 304: Abzweig der Primärleitung
  const sOut = xT + 6 * GRID; // 400

  // Primärkreis
  L.wire({ from: s1, to: a1p, via: [{ x: SRC_X, y: top }] });
  L.wire({ from: a1c, to: L.point('a#j', { x: xV1, y: top }) });
  L.wire({ from: 'a#j', to: v1p });
  L.wire({
    from: 'a#j',
    to: tp1,
    via: [
      { x: pIn, y: top },
      { x: pIn, y: mid - 4 * GRID },
    ],
  });
  L.wire({ from: s0, to: L.point('0#j', { x: xV1, y: bottom }), via: [{ x: SRC_X, y: bottom }] });
  L.wire({ from: '0#j', to: v1c });
  L.wire({
    from: '0#j',
    to: tp2,
    via: [
      { x: pIn, y: bottom },
      { x: pIn, y: mid + 4 * GRID },
    ],
  });
  // Sekundärkreis
  const ts1 = 's#T';
  const ts2 = 'r#T';
  L.wire({
    from: ts1,
    to: a2p,
    via: [
      { x: sOut, y: mid - 4 * GRID },
      { x: sOut, y: top },
    ],
  });
  L.wire({ from: a2c, to: L.point('b#j', { x: xV2, y: top }) });
  L.wire({ from: 'b#j', to: v2p });
  L.wire({
    from: ts2,
    to: L.point('r#j', { x: xV2, y: bottom }),
    via: [
      { x: sOut, y: mid + 4 * GRID },
      { x: sOut, y: bottom },
    ],
  });
  L.wire({ from: 'r#j', to: v2c });
  const components: Component[] = [src, A1, V1, T, A2, V2];
  if (RL) {
    const [rp, rc] = L.place(RL, { at: { x: xR, y: mid }, rotation: 90, label: 'R_L', labelSide: 'right' });
    L.wire({ from: 'b#j', to: rp, via: [{ x: xR, y: top }] });
    L.wire({ from: 'r#j', to: rc, via: [{ x: xR, y: bottom }] });
    components.push(RL);
  } else {
    // Leerlauf: offene Klemmen der Last
    L.wire({ from: 'b#j', to: L.point('b#open', { x: xR, y: top }) });
    L.wire({ from: 'r#j', to: L.point('r#open', { x: xR, y: bottom }) });
  }
  return {
    id: 'transformer',
    title: `Transformator ${p.N1} zu ${p.N2} Windungen ${RL ? 'mit Last' : 'im Leerlauf'}`,
    circuit: { id: 'transformer', components },
    schematic: L.build(),
  };
}
