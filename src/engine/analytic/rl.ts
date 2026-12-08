/**
 * Analytische Referenzlösungen für RL-Glieder – nur für Tests und Übungen.
 * Einschalten (U über R an L, Anfangsstrom i0): i(t) = U/R + (i0 − U/R)·e^(−t/τ),
 * u_L(t) = (U − R·i0)·e^(−t/τ), τ = L/R.
 * Abschalten über R_ges (Strom I0 fließt weiter): i(t) = I0·e^(−t/τ), u_L(t) = −R_ges·I0·e^(−t/τ).
 */

/** Zeitkonstante τ = L/R in s */
export function rlTimeConstant(L: number, R: number): number {
  return L / R;
}

/** Spulenstrom beim Einschalten an U über R (Anfangsstrom i0) */
export function rlRiseCurrent(U: number, R: number, L: number, t: number, i0 = 0): number {
  return U / R + (i0 - U / R) * Math.exp((-t * R) / L);
}

/** Spulenspannung beim Einschalten an U über R (Anfangsstrom i0) */
export function rlRiseVoltage(U: number, R: number, L: number, t: number, i0 = 0): number {
  return (U - R * i0) * Math.exp((-t * R) / L);
}

/** Spulenstrom beim Abschalten: Abbau von I0 über den Gesamtwiderstand R im Kreis */
export function rlDecayCurrent(I0: number, R: number, L: number, t: number): number {
  return I0 * Math.exp((-t * R) / L);
}

/** Spulenspannung beim Abschalten (negativ: Selbstinduktion treibt den Strom weiter) */
export function rlDecayVoltage(I0: number, R: number, L: number, t: number): number {
  return -R * I0 * Math.exp((-t * R) / L);
}
