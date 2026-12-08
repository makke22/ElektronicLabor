/**
 * Analytische Formeln für Kondensatoren am Wechselstrom (eingeschwungener Zustand) und für das
 * RC-Glied am Funktionsgenerator (Oszilloskop-Versuch). Spannungen als Effektivwerte, außer wo
 * „Spitze-Spitze“ steht.
 */

/** Blindwiderstand X_C = 1 / (2π·f·C) in Ω */
export function capacitiveReactance(f: number, C: number): number {
  return 1 / (2 * Math.PI * f * C);
}

/** Kapazität aus dem Blindwiderstand: C = 1 / (2π·f·X_C) in F */
export function capacitanceFromReactance(f: number, X: number): number {
  return 1 / (2 * Math.PI * f * X);
}

/** Betrag der Impedanz einer Reihenschaltung aus R und X: Z = √(R² + X²) */
export function seriesImpedance(R: number, X: number): number {
  return Math.hypot(R, X);
}

export type Waveform = 'square' | 'sine';

export interface RcWaveParams {
  wave: Waveform;
  /** Spitze-Spitze-Wert der Leerlaufspannung; die Kurve liegt zwischen 0 und Uss (Offset Uss/2) */
  Uss: number;
  f: number;
  /** Vorwiderstand in Ω */
  R: number;
  C: number;
  /** Innenwiderstand des Generators in Ω (Standard 0) */
  Ri?: number;
}

export interface RcWaveSample {
  /** Leerlaufspannung des Generators */
  source: number;
  /** Klemmenspannung des Generators (Kanal 1) */
  terminal: number;
  /** Spannung am Kondensator (Kanal 2) */
  uC: number;
}

/**
 * RC-Tiefpass am Generator im eingeschwungenen Zustand. t = 0 ist die steigende Flanke
 * (Rechteck) bzw. der Nulldurchgang nach oben (Sinus um Uss/2).
 * Rechteck, Halbperiode h, x = e^(−h/τ): u_C pendelt zwischen Uss·x/(1+x) und Uss/(1+x).
 * Sinus: u_C = Uss/2 + Û/√(1+(ωτ)²) · sin(ωt − arctan ωτ) mit Û = Uss/2.
 */
export function rcWave(p: RcWaveParams): (t: number) => RcWaveSample {
  const Ri = p.Ri ?? 0;
  const Rt = p.R + Ri;
  const tau = Rt * p.C;
  const T = 1 / p.f;
  const h = T / 2;
  const half = p.Uss / 2;
  const sample = (source: number, uC: number): RcWaveSample => {
    const i = (source - uC) / Rt;
    return { source, terminal: source - Ri * i, uC };
  };
  if (p.wave === 'square') {
    const x = Math.exp(-h / tau);
    const lo = (p.Uss * x) / (1 + x);
    const hi = p.Uss / (1 + x);
    return (t) => {
      const s = ((t % T) + T) % T;
      return s < h
        ? sample(p.Uss, p.Uss + (lo - p.Uss) * Math.exp(-s / tau))
        : sample(0, hi * Math.exp(-(s - h) / tau));
    };
  }
  const w = 2 * Math.PI * p.f;
  const gain = 1 / Math.hypot(1, w * tau);
  const phase = Math.atan(w * tau);
  return (t) => sample(half + half * Math.sin(w * t), half + half * gain * Math.sin(w * t - phase));
}
