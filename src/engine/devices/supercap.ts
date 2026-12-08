import { ledVoltage } from '../led/spec';

/**
 * Superkondensator Samxon DRE107S0EL60RR (Datenblatt) für den Versuch „Der Superkondensator“
 * (docs/aufgaben/superkondensator-anweisung.md). Modell: idealer Kondensator C in Reihe mit dem
 * Innenwiderstand ESR, parallel ein Leckwiderstand. Im Idealmodus nur C.
 */
export const SUPERCAP = {
  /** Kapazität in F */
  C: 100,
  /** Nennspannung in V: darüber Warnung */
  uRated: 2.5,
  /** Stoßspannung in V: darüber beschädigt */
  uSurge: 2.7,
  /** Innenwiderstand (DC) in Ω */
  esr: 0.035,
  /** Leckstrom nach 72 h in A (bei Nennspannung) */
  iLeak: 0.3e-3,
  /** zulässiger Dauerstrom in A (Datenblatt) */
  iContinuous: 5.2,
  /** Kapazitätstoleranz (realistisch): −20 % … +50 % */
  tolerance: [-0.2, 0.5] as const,
} as const;

/** Leckwiderstand = Nennspannung / Leckstrom ≈ 8,33 kΩ */
export const SUPERCAP_R_LEAK = SUPERCAP.uRated / SUPERCAP.iLeak;

/** Kurzschlussstrom des geladenen Superkondensators über einen Widerstand R: I = U / (ESR + R) */
export function supercapShortCurrent(u: number, R = 0): number {
  return u / (SUPERCAP.esr + R);
}

/** Innenwiderstand des Amperemeters im mA-Bereich (realistisch): 0,25 V bei 300 mA */
export const AMMETER_SHUNT_REAL = 0.83;
/** Strombegrenzung des Netzgeräts in A */
export const PSU_CURRENT_LIMIT = 0.3;

/**
 * Strom einer blauen LED direkt am Superkondensator über einen Widerstand R (ohne Vorwiderstand:
 * R = 0): u = U_D(I) + (R + rIn) · I, gelöst mit Bisektion. rIn = ESR (realistisch) bzw. 0.
 * Die LED-Kennlinie begrenzt den Strom, nicht der ESR: bei 2,5 V und U_F = 2,3 V etwa 1 A.
 */
export function supercapLedCurrent(u: number, R: number, uf: number, rIn = 0): number {
  if (u <= 0) return 0;
  const f = (I: number) => u - ledVoltage('blue', I, uf) - (R + rIn) * I;
  let lo = 0;
  let hi = R + rIn > 0 ? u / (R + rIn) : 1e3;
  for (let k = 0; k < 200; k++) {
    const mid = (lo + hi) / 2;
    if (f(mid) > 0) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}
