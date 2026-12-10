/**
 * Analytische Referenzlösungen für Schwingkreise – nur für Tests, Übungen und Kennwerte.
 *
 * Freie Schwingung: Ein auf U0 geladener Kondensator C entlädt sich ab t = 0 über R und L (Reihe).
 * Mit α = R/(2L) und ω₀ = 1/√(LC):
 * - gedämpft (α < ω₀), ω_d = √(ω₀² − α²):
 *   u_C(t) = U0·e^(−αt)·(cos ω_d t + α/ω_d · sin ω_d t), i(t) = U0/(ω_d L)·e^(−αt)·sin ω_d t
 * - aperiodischer Grenzfall (α = ω₀): u_C = U0·(1 + αt)·e^(−αt), i = U0/L · t·e^(−αt)
 * - Kriechfall (α > ω₀), s₁,₂ = −α ± β, β = √(α² − ω₀²):
 *   u_C = U0/(2β)·(s₁e^(s₂t) − s₂e^(s₁t)), i = U0/(2βL)·(e^(s₁t) − e^(s₂t))
 * i fließt aus der Plusplatte des Kondensators durch R und L.
 *
 * Resonanzkurven am Generator (Effektivwert U, Innenwiderstand Ri):
 * - Reihenschwingkreis R–L–C: I = U / (Ri + R + j(ωL − 1/(ωC)))
 * - Parallelschwingkreis (R_p ∥ L ∥ C, R = 0 heißt „kein R_p“) hinter dem Vorwiderstand RV:
 *   I = U / (Ri + RV + Z_p), 1/Z_p = 1/R_p + jωC + 1/(jωL), Spannung am Kreis U_p = I·Z_p.
 *   Bei f₀ ist Z_p = R_p rein ohmsch (ohne R_p unendlich groß): Generatorstrom minimal für jedes R_p.
 */
import { cadd, cdiv, cmul, cx, type Complex } from '../ac/complex';

/** Resonanzfrequenz (Thomsonsche Schwingungsformel) f₀ = 1/(2π√(LC)) in Hz */
export function resonanceFrequency(L: number, C: number): number {
  return 1 / (2 * Math.PI * Math.sqrt(L * C));
}

/** Widerstand des aperiodischen Grenzfalls R = 2√(L/C) */
export function criticalResistance(L: number, C: number): number {
  return 2 * Math.sqrt(L / C);
}

/** Güte des Reihenschwingkreises Q = (1/R)·√(L/C) (R > 0) */
export function seriesQuality(R: number, L: number, C: number): number {
  return Math.sqrt(L / C) / R;
}

export type Damping = 'undamped' | 'underdamped' | 'critical' | 'overdamped';

/** Art der freien Schwingung; „critical“ innerhalb von 10⁻⁹ relativ */
export function dampingOf(R: number, L: number, C: number): Damping {
  if (R === 0) return 'undamped';
  const a = R / (2 * L);
  const w0 = 1 / Math.sqrt(L * C);
  if (Math.abs(a - w0) <= 1e-9 * w0) return 'critical';
  return a < w0 ? 'underdamped' : 'overdamped';
}

export interface FreeOscillation {
  /** Kondensatorspannung in V */
  uC: number;
  /** Strom aus der Plusplatte durch R und L in A */
  i: number;
}

/** Freie Schwingung des auf U0 geladenen Kondensators über R und L zur Zeit t */
export function rlcFree(U0: number, R: number, L: number, C: number, t: number): FreeOscillation {
  const a = R / (2 * L);
  const w0 = 1 / Math.sqrt(L * C);
  const kind = dampingOf(R, L, C);
  if (kind === 'critical') {
    const e = Math.exp(-a * t);
    return { uC: U0 * (1 + a * t) * e, i: (U0 / L) * t * e };
  }
  if (kind === 'overdamped') {
    const b = Math.sqrt(a * a - w0 * w0);
    const s1 = -a + b;
    const s2 = -a - b;
    const e1 = Math.exp(s1 * t);
    const e2 = Math.exp(s2 * t);
    return { uC: (U0 / (2 * b)) * (s1 * e2 - s2 * e1), i: (U0 / (2 * b * L)) * (e1 - e2) };
  }
  const wd = Math.sqrt(w0 * w0 - a * a);
  const e = Math.exp(-a * t);
  const c = Math.cos(wd * t);
  const s = Math.sin(wd * t);
  return { uC: U0 * e * (c + (a / wd) * s), i: (U0 / (wd * L)) * e * s };
}

/** Energie im Kondensator ½·C·u² und in der Spule ½·L·i² in J */
export function lcEnergy(L: number, C: number, uC: number, i: number): { WC: number; WL: number } {
  return { WC: 0.5 * C * uC * uC, WL: 0.5 * L * i * i };
}

export interface ResonanceCase {
  /** Effektivwert der Generatorspannung in V */
  U: number;
  /** Innenwiderstand des Generators in Ω (Standard 0) */
  Ri?: number;
  R: number;
  L: number;
  C: number;
  f: number;
}

/** Reihenschwingkreis am Generator: Strom-Zeiger I und Spannungen an R, L, C */
export function seriesResonance(p: ResonanceCase): { I: Complex; UR: Complex; UL: Complex; UC: Complex } {
  const w = 2 * Math.PI * p.f;
  const Z = cx((p.Ri ?? 0) + p.R, w * p.L - 1 / (w * p.C));
  const I = cdiv(cx(p.U), Z);
  return { I, UR: cmul(I, cx(p.R)), UL: cmul(I, cx(0, w * p.L)), UC: cmul(I, cx(0, -1 / (w * p.C))) };
}

/**
 * Parallelschwingkreis R ∥ L ∥ C hinter dem Vorwiderstand RV: Generatorstrom I und Spannung U_p am Kreis.
 * R ist der Parallelwiderstand R_p (0 = keiner). Ohne R_p ist Z_p bei f₀ unendlich: I = 0, U_p = U.
 */
export function parallelResonance(p: ResonanceCase & { RV: number }): {
  I: Complex;
  Up: Complex;
  Zp: Complex;
} {
  const w = 2 * Math.PI * p.f;
  const B = w * p.C - 1 / (w * p.L);
  // Rundungsrest bei f₀ als exakte Resonanz behandeln
  const Y = cx(p.R > 0 ? 1 / p.R : 0, Math.abs(B) < 1e-12 * w * p.C ? 0 : B);
  if (Y.re === 0 && Y.im === 0) return { I: cx(0), Up: cx(p.U), Zp: cx(Infinity) };
  const Zp = cdiv(cx(1), Y);
  const I = cdiv(cx(p.U), cadd(cx((p.Ri ?? 0) + p.RV), Zp));
  return { I, Up: cmul(I, Zp), Zp };
}
