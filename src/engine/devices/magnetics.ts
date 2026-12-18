/**
 * Magnetfeld und Induktion am Versuchsplatz hps-Koffer (Grundlagenversuche V 0105):
 * Spulen 300 / 900 Windungen auf einem Schnittbandkern (U- und I-Teil), Spule 100 mH,
 * Funktionsgenerator, Netzgerät.
 *
 * Alles hier sind Modellwerte für den Unterricht. Wo das hps-Lösungsheft Messwerte nennt
 * (Kopplungsgrad 16.2, Übersetzung 16.3, Spule 14.2), sind die Modelle darauf abgestimmt.
 * Abmessungen und Kennlinie des Kerns sind typische Werte (nicht vom Hersteller).
 */
import type { Transformer } from '../model/types';

/** magnetische Feldkonstante μ₀ in Vs/(Am) */
export const MU0 = 4e-7 * Math.PI;

/**
 * Magnetisierungskennlinie (Neukurve) von Elektroblech, typische Werte: Feldstärke H in A/m → Flussdichte B in T.
 * Dieselbe Tabelle steht im Arbeitsblatt „Lernpfad Magnetismus“ (Freitag 2).
 */
export const ELECTRICAL_STEEL: readonly (readonly [number, number])[] = [
  [0, 0],
  [25, 0.3],
  [50, 0.6],
  [75, 0.82],
  [100, 1.0],
  [150, 1.15],
  [200, 1.25],
  [300, 1.35],
  [400, 1.41],
  [500, 1.45],
  [700, 1.5],
  [1000, 1.55],
  [1500, 1.61],
  [2000, 1.65],
  [2500, 1.69],
  [5000, 1.8],
  [10000, 1.9],
];

const LAST = ELECTRICAL_STEEL[ELECTRICAL_STEEL.length - 1]!;

/** B(H) der Kennlinie, linear zwischen den Stützstellen; oberhalb der Tabelle wächst B nur noch wie in Luft */
export function steelB(H: number): number {
  const h = Math.abs(H);
  const s = Math.sign(H);
  for (let i = 1; i < ELECTRICAL_STEEL.length; i++) {
    const [h1, b1] = ELECTRICAL_STEEL[i]!;
    if (h <= h1) {
      const [h0, b0] = ELECTRICAL_STEEL[i - 1]!;
      return s * (b0 + ((b1 - b0) * (h - h0)) / (h1 - h0));
    }
  }
  return s * (LAST[1] + MU0 * (h - LAST[0]));
}

/** H(B), Umkehrung von `steelB` */
export function steelH(B: number): number {
  const b = Math.abs(B);
  const s = Math.sign(B);
  for (let i = 1; i < ELECTRICAL_STEEL.length; i++) {
    const [h1, b1] = ELECTRICAL_STEEL[i]!;
    if (b <= b1) {
      const [h0, b0] = ELECTRICAL_STEEL[i - 1]!;
      return s * (h0 + ((h1 - h0) * (b - b0)) / (b1 - b0));
    }
  }
  return s * (LAST[0] + (b - LAST[1]) / MU0);
}

/** Schnittbandkern und Spulen des hps-Koffers (Modellwerte) */
export const HPS_CORE = {
  /** Windungszahlen der Wechselspulen */
  coils: [300, 900] as const,
  /** Kernquerschnitt in m² */
  A: 2.5e-4,
  /** mittlere Feldlinienlänge im Eisen (U- und I-Teil) in m */
  lFe: 0.15,
  /** Länge der Spule in m (Luftspule) */
  coilLength: 0.04,
  /** Ersatz-Luftweg des offenen U-Teils (Feld schließt sich durch die Luft) in m */
  openGap: 8e-3,
  /** Restluftspalt des geschlossenen Kerns, beide Fugen zusammen, in m */
  residualGap: 6e-5,
  /** Dicke eines Blatts Papier in m (liegt in beiden Fugen) */
  paper: 1e-4,
  /** höchster Gleichstrom durch eine Spule im Arbeitsblatt in A */
  iMax: 0.15,
} as const;

export type HpsCoil = (typeof HPS_CORE.coils)[number];

/** Kern im Versuch Elektromagnet: ohne Kern, nur U-Teil, geschlossen, geschlossen mit 1 oder 2 Blatt Papier */
export type MagnetCore = 'air' | 'half' | 'closed' | 'paper1' | 'paper2';

/** Gesamtluftspalt in m eines geschlossenen bzw. halben Kerns */
export function coreGap(core: Exclude<MagnetCore, 'air'>): number {
  const { residualGap, paper, openGap } = HPS_CORE;
  if (core === 'half') return openGap;
  const sheets = core === 'paper1' ? 1 : core === 'paper2' ? 2 : 0;
  return residualGap + 2 * sheets * paper;
}

export interface MagneticCircuit {
  /** Flussdichte in T (im Eisen und im Luftspalt gleich) */
  B: number;
  /** Feldstärke im Eisen in A/m */
  HFe: number;
  /** Anteil der Durchflutung, der im Eisen „verbraucht“ wird, in A */
  thetaFe: number;
  /** Anteil der Durchflutung am Luftspalt in A */
  thetaGap: number;
}

/**
 * Magnetischer Kreis aus Eisen (Länge lFe, Kennlinie Elektroblech) und Luftspalt δ:
 * Θ = H_Fe(B) · l_Fe + B · δ / μ₀. Gesucht ist B (Bisektion, die linke Seite steigt mit B).
 */
export function solveMagneticCircuit(theta: number, lFe: number, gap: number): MagneticCircuit {
  const t = Math.abs(theta);
  const s = Math.sign(theta) || 1;
  const need = (B: number) => steelH(B) * lFe + (B * gap) / MU0;
  let lo = 0;
  let hi = 1;
  while (need(hi) < t) hi *= 2;
  for (let i = 0; i < 100; i++) {
    const m = (lo + hi) / 2;
    if (need(m) > t) hi = m;
    else lo = m;
  }
  const B = (lo + hi) / 2;
  const HFe = steelH(B);
  return { B: s * B, HFe: s * HFe, thetaFe: s * HFe * lFe, thetaGap: (s * B * gap) / MU0 };
}

/** Haltekraft eines Elektromagneten: F = B² · A / (2 μ₀), A = gesamte Polfläche */
export function holdingForce(B: number, A: number): number {
  return (B * B * A) / (2 * MU0);
}

export interface ElectromagnetResult {
  /** Durchflutung Θ = I · N in A */
  theta: number;
  /** Feldstärke in A/m: Luftspule H = Θ / l, mit Kern H im Eisen */
  H: number;
  /** Flussdichte in T */
  B: number;
  /** Fluss Φ = B · A in Wb */
  flux: number;
  /** Permeabilitätszahl des Eisens am Arbeitspunkt; Luftspule: 1 */
  muR: number;
  /** Haltekraft des I-Teils in N (nur geschlossener Kern, sonst null) */
  force: number | null;
}

/** Elektromagnet mit einer hps-Spule (N Windungen, Strom I in A) und gewähltem Kern */
export function electromagnet(N: number, I: number, core: MagnetCore): ElectromagnetResult {
  const theta = N * I;
  const { A, lFe, coilLength } = HPS_CORE;
  if (core === 'air') {
    const H = theta / coilLength;
    const B = MU0 * H;
    return { theta, H, B, flux: B * A, muR: 1, force: null };
  }
  const c = solveMagneticCircuit(theta, core === 'half' ? lFe / 2 : lFe, coreGap(core));
  const muR = c.HFe !== 0 ? c.B / (MU0 * c.HFe) : steelB(1) / (MU0 * 1);
  const force = core === 'half' ? null : holdingForce(c.B, 2 * A);
  return { theta, H: c.HFe, B: c.B, flux: c.B * A, muR, force };
}

/** Kraft auf einen geraden Leiter senkrecht zum Feld: F = B · I · l (Vorzeichen: Richtung) */
export function conductorForce(B: number, I: number, l: number): number {
  return B * I * l;
}

/** induzierte Spannung im bewegten Leiter: u = B · l · v · z */
export function motionalVoltage(B: number, l: number, v: number, z = 1): number {
  return B * l * v * z;
}

/** Induktionsgesetz (Betrag und Richtung nach Lenz): u = −N · ΔΦ / Δt */
export function inducedVoltage(N: number, dFlux: number, dt: number): number {
  return (-N * dFlux) / dt;
}

/* ---------------------------------------------------------------------------------------------
 * Induktion 1: Stabmagnet wird durch eine Spule geschoben
 * ------------------------------------------------------------------------------------------- */

/** Stabmagnet und Spule (Modellwerte) */
export const MAGNET_COIL = {
  /** Fluss durch die Spule, wenn der Magnet mittig darin steckt, in Wb */
  fluxMax: 1e-4,
  /** Breite des Flussverlaufs in m (halbe Spulenlänge) */
  a: 0.02,
  /** Startabstand vor der Spule bzw. Endabstand dahinter in m */
  travel: 0.1,
} as const;

/** Fluss durch die Spule bei Abstand x (m) des Magneten von der Spulenmitte */
export function magnetFlux(x: number): number {
  const s = x / MAGNET_COIL.a;
  return MAGNET_COIL.fluxMax * (1 + s * s) ** -1.5;
}

/** dΦ/dx in Wb/m */
export function magnetFluxSlope(x: number): number {
  const s = x / MAGNET_COIL.a;
  return (MAGNET_COIL.fluxMax * -3 * s * (1 + s * s) ** -2.5) / MAGNET_COIL.a;
}

export type MagnetMotion = 'in' | 'out' | 'rest';

export interface MagnetRun {
  /** Zeitpunkte in s */
  t: number[];
  /** Fluss durch die Spule in Wb */
  flux: number[];
  /** induzierte Spannung in V (u = −N · dΦ/dt) */
  u: number[];
  /** größter Betrag der Spannung in V (analytisch: N · v · max|dΦ/dx|) */
  peak: number;
}

/** größter Betrag von dΦ/dx (bei x = a/2) */
export const MAX_FLUX_SLOPE = (MAGNET_COIL.fluxMax * 1.5 * 1.25 ** -2.5) / MAGNET_COIL.a;

/**
 * Magnet mit Geschwindigkeit v (m/s) hinein (von −travel bis 0), heraus (0 bis +travel)
 * oder ruhend in der Spule. `steps` Stützstellen.
 */
export function magnetRun(N: number, v: number, motion: MagnetMotion, steps = 400): MagnetRun {
  const { travel } = MAGNET_COIL;
  const duration = motion === 'rest' ? 0.5 : travel / v;
  const t: number[] = [];
  const flux: number[] = [];
  const u: number[] = [];
  let peak = 0;
  for (let i = 0; i <= steps; i++) {
    const ti = (duration * i) / steps;
    const x = motion === 'in' ? -travel + v * ti : motion === 'out' ? v * ti : 0;
    const vx = motion === 'rest' ? 0 : v;
    const ui = -N * magnetFluxSlope(x) * vx;
    t.push(ti);
    flux.push(magnetFlux(x));
    u.push(ui === 0 ? 0 : ui);
    peak = Math.max(peak, Math.abs(ui));
  }
  return { t, flux, u, peak };
}

/* ---------------------------------------------------------------------------------------------
 * Induktion 2: Faradays Versuch – zwei Spulen auf dem Schnittbandkern, Primärseite am Rechteck
 * ------------------------------------------------------------------------------------------- */

/** Kern beim Trafo- bzw. Faraday-Versuch */
export type TrafoCore = 'closed' | 'gap' | 'none';

/**
 * Kopplung und Induktivitätsfaktor je Kern. Kopplung aus dem hps-Lösungsheft 16.2
 * (U₁ = 4 V, 900/900 Wdg.: 3,96 V / 3,66 V / 0,2 V); A_L ohne Kern aus „8 mH = Transformatorspule N = 900“.
 */
export const HPS_TRAFO = {
  /** Frequenz des Funktionsgenerators in Hz */
  f: 1000,
  /** höchste Ausgangsspannung des Funktionsgenerators in V (Effektivwert) */
  uMax: 8,
  coupling: { closed: 0.985, gap: 0.915, none: 0.05 } as Readonly<Record<TrafoCore, number>>,
  AL: { closed: 2e-6, gap: 5e-7, none: 8e-3 / 900 ** 2 } as Readonly<Record<TrafoCore, number>>,
} as const;

/** hps-Transformator als Bauteil: Selbstinduktivität A_L · N₁², Kopplung je Kern, Wicklungen ohne Widerstand */
export function hpsTransformer(
  id: string,
  nodes: Pick<Transformer, 'p1' | 'p2' | 's1' | 's2'>,
  N1: number,
  N2: number,
  core: TrafoCore,
): Transformer {
  return {
    kind: 'transformer',
    id,
    ...nodes,
    N1,
    N2,
    L1: HPS_TRAFO.AL[core] * N1 * N1,
    k: HPS_TRAFO.coupling[core],
  };
}

/** Faraday-Versuch am Koffer: Rechteck 0 … 6 V, 50 Hz, über 1 kΩ an die Primärspule (900 Wdg.) */
export const HPS_FARADAY = { U: 6, f: 50, R: 1000, N1: 900 } as const;

export interface FaradayResult {
  /** Zeitkonstante des Primärkreises τ = L₁ / R in s */
  tau: number;
  /** Primärstrom am Ende jeder Halbperiode (eingeschwungen) in A */
  iHigh: number;
  iLow: number;
  /** größter Betrag der Sekundärspannung in V */
  peak: number;
  /** Primärstrom i₁(t) und Sekundärspannung u₂(t), t ab der steigenden Flanke, periodisch */
  i1: (t: number) => number;
  u2: (t: number) => number;
}

/**
 * Eingeschwungener Zustand: In der Einschalt-Halbperiode steigt i₁ nach e-Funktion auf U/R zu,
 * in der Aus-Halbperiode fällt er gegen 0. u₂ = k · (N₂/N₁) · u_L1 (Leerlauf).
 */
export function faraday(N2: number, core: TrafoCore): FaradayResult {
  const { U, f, R, N1 } = HPS_FARADAY;
  const L1 = HPS_TRAFO.AL[core] * N1 * N1;
  const k = HPS_TRAFO.coupling[core];
  const tau = L1 / R;
  const half = 1 / (2 * f);
  const a = Math.exp(-half / tau);
  const Iend = U / R;
  const iHigh = Iend / (1 + a);
  const iLow = a * iHigh;
  const i1 = (t: number) => {
    const tp = ((t % (2 * half)) + 2 * half) % (2 * half);
    if (tp < half) return Iend + (iLow - Iend) * Math.exp(-tp / tau);
    return iHigh * Math.exp(-(tp - half) / tau);
  };
  const ratio = (k * N2) / N1;
  const u2 = (t: number) => {
    const tp = ((t % (2 * half)) + 2 * half) % (2 * half);
    const uL = tp < half ? U - R * i1(t) : -R * i1(t);
    return ratio * uL;
  };
  const peak = ratio * Math.max(U - R * iLow, R * iHigh);
  return { tau, iHigh, iLow, peak, i1, u2 };
}
