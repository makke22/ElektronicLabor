import type { Transformer } from '../model/types';

/**
 * Versuchstransformator mit Wechselspulen auf einem geschlossenen U-I-Kern (Modellwerte für den
 * Unterricht, Größenordnung handelsüblicher Schul-Trafos). Selbstinduktivität und Eisenverlust-
 * widerstand wachsen mit N² (L = A_L · N², R_Fe = ρ_Fe · N²); der Kupferwiderstand ist je Spule
 * angegeben (mehr Windungen, dünnerer Draht).
 */
export const LAB_TRANSFORMER = {
  /** Windungszahlen der Wechselspulen */
  coils: [250, 500, 1000] as const,
  /** Kupferwiderstand je Spule in Ω */
  copper: { 250: 0.6, 500: 2.5, 1000: 9.5 } as Readonly<Record<number, number>>,
  /** Induktivitätsfaktor des Kerns in H je Windung² */
  AL: 1.6e-6,
  /** Kopplungsfaktor (Streuung am Luftspalt zwischen U- und I-Kern) */
  k: 0.97,
  /** Eisenverlustwiderstand je Windung² in Ω (Leerlauf-Leistungsfaktor cos φ₀ ≈ 0,13) */
  rhoFe: 4e-3,
  /** Netzfrequenz in Hz */
  f: 50,
  /** höchste Ausgangsspannung des Stelltrafos am Versuchsplatz in V (Effektivwert) */
  uMax: 12,
  /** Innenwiderstand der Amperemeter im 10-A-Bereich in Ω (Shunt und Messleitungen) */
  ammeterShunt: 0.03,
  /** Strombegrenzung des Netzgeräts bei Gleichspannung in A */
  psuLimit: 5,
} as const;

export type LabCoil = (typeof LAB_TRANSFORMER.coils)[number];

/** Werte des Versuchstransformators als Bauteil (ideal: nur Windungszahlen) */
export function labTransformer(
  id: string,
  nodes: Pick<Transformer, 'p1' | 'p2' | 's1' | 's2'>,
  N1: LabCoil,
  N2: LabCoil,
  realistic: boolean,
): Transformer {
  const t: Transformer = { kind: 'transformer', id, ...nodes, N1, N2 };
  if (!realistic) return t;
  const { copper, AL, k, rhoFe } = LAB_TRANSFORMER;
  return { ...t, R1: copper[N1]!, R2: copper[N2]!, L1: AL * N1 * N1, k, RFe: rhoFe * N1 * N1 };
}
