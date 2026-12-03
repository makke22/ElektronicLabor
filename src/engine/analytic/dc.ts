/**
 * Analytische Referenzlösungen für Gleichstromschaltungen – nur für Tests und Übungen,
 * nicht für die Simulation selbst.
 */

/** Ersatzwiderstand einer Reihenschaltung: R = R₁ + R₂ + … */
export function seriesResistance(rs: readonly number[]): number {
  return rs.reduce((sum, r) => sum + r, 0);
}

/** Ersatzwiderstand einer Parallelschaltung: 1/R = 1/R₁ + 1/R₂ + … (ein 0-Ω-Zweig ergibt 0) */
export function parallelResistance(rs: readonly number[]): number {
  if (rs.length === 0) return Infinity;
  if (rs.some((r) => r === 0)) return 0;
  return 1 / rs.reduce((sum, r) => sum + 1 / r, 0);
}

/** Unbelasteter Spannungsteiler: Spannung an R₂, U₂ = U·R₂/(R₁ + R₂) */
export function voltageDivider(U: number, R1: number, R2: number): number {
  return (U * R2) / (R1 + R2);
}

/** Stromteiler zweier paralleler Widerstände: Strom durch R₁, I₁ = I·R₂/(R₁ + R₂) */
export function currentDivider(I: number, R1: number, R2: number): number {
  return (I * R2) / (R1 + R2);
}
