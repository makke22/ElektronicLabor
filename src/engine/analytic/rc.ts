/**
 * Analytische Referenzlösungen für RC-Glieder – nur für Tests und Übungen.
 * Laden über R an U: u_C(t) = U·(1 − e^(−t/τ)), i(t) = U/R·e^(−t/τ).
 * Entladen über R von U0: u_C(t) = U0·e^(−t/τ), i(t) = −U0/R·e^(−t/τ) (Strom aus dem Kondensator).
 */

/** Zeitkonstante τ = R·C in s */
export function timeConstant(R: number, C: number): number {
  return R * C;
}

/** Ersatzkapazität parallel: C = C₁ + C₂ + … */
export function parallelCapacitance(cs: readonly number[]): number {
  return cs.reduce((s, c) => s + c, 0);
}

/** Ersatzkapazität in Reihe: 1/C = 1/C₁ + 1/C₂ + … */
export function seriesCapacitance(cs: readonly number[]): number {
  if (cs.length === 0) return 0;
  return 1 / cs.reduce((s, c) => s + 1 / c, 0);
}

/** Kondensatorspannung beim Laden von u0 auf U über R */
export function rcChargeVoltage(U: number, R: number, C: number, t: number, u0 = 0): number {
  return U + (u0 - U) * Math.exp(-t / (R * C));
}

/** Ladestrom (in den Kondensator hinein) beim Laden von u0 auf U über R */
export function rcChargeCurrent(U: number, R: number, C: number, t: number, u0 = 0): number {
  return ((U - u0) / R) * Math.exp(-t / (R * C));
}
