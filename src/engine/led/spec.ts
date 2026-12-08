/**
 * Leuchtdiode (LED): Shockley-Modell I = I_S · (e^(U/(n·U_T)) − 1), docs/PLAN.md § 4.
 *
 * Parameter so gewählt, dass die Durchlassspannung U_F bei 20 mA 1,8 V (rot), 2,1 V (grün)
 * bzw. 3,0 V (blau) beträgt. Emissionskoeffizient n = 2 (typisch für LEDs), U_T bei 25 °C.
 * Grenzwerte wie bei üblichen 5-mm-LEDs: Nennstrom 20 mA, Höchststrom 30 mA.
 */

export type LedColor = 'red' | 'green' | 'blue';

/** Temperaturspannung bei 25 °C in V */
export const THERMAL_VOLTAGE = 0.025693;
/** Emissionskoeffizient */
export const LED_N = 2;
/** n · U_T in V */
export const LED_NVT = LED_N * THERMAL_VOLTAGE;
/** Nennstrom (Datenblatt-Betriebsstrom) in A */
export const LED_I_RATED = 0.02;
/** Höchster zulässiger Dauerstrom in A: darüber brennt die LED durch */
export const LED_I_MAX = 0.03;
/** Durchlassspannung bei Nennstrom in V */
export const LED_UF: Readonly<Record<LedColor, number>> = { red: 1.8, green: 2.1, blue: 3.0 };
/** kleiner Leitwert parallel (Sperrrichtung, numerische Stabilität) in S */
export const LED_GMIN = 1e-12;

/**
 * Sättigungsstrom I_S so, dass I(U_F) = 20 mA. `uf` ersetzt die Durchlassspannung der Farbe,
 * z. B. 2,3 V für die blaue LED im Superkondensator-Versuch (U_D = U_F + n·U_T·ln(I / 20 mA)).
 */
export function ledSaturationCurrent(color: LedColor, uf: number = LED_UF[color]): number {
  return LED_I_RATED / Math.expm1(uf / LED_NVT);
}

/** Strom durch die LED (Anode → Katode) bei der Spannung u (inklusive GMIN) */
export function ledCurrent(color: LedColor, u: number, uf?: number): number {
  return ledSaturationCurrent(color, uf) * Math.expm1(u / LED_NVT) + LED_GMIN * u;
}

/** differentieller Leitwert dI/dU bei u */
export function ledConductance(color: LedColor, u: number, uf?: number): number {
  return (ledSaturationCurrent(color, uf) / LED_NVT) * Math.exp(u / LED_NVT) + LED_GMIN;
}

/** Spannung an der LED bei Strom I > 0 (Umkehrung, ohne GMIN) */
export function ledVoltage(color: LedColor, I: number, uf?: number): number {
  return LED_NVT * Math.log1p(I / ledSaturationCurrent(color, uf));
}

/**
 * Spannungsbegrenzung je Newton-Schritt (wie pnjlim in SPICE): Oberhalb der kritischen Spannung
 * darf die Diodenspannung nur logarithmisch wachsen – sonst läuft e^(U/nU_T) über.
 */
export function limitLedStep(color: LedColor, uNew: number, uOld: number, uf?: number): number {
  const Is = ledSaturationCurrent(color, uf);
  const vcrit = LED_NVT * Math.log(LED_NVT / (Math.SQRT2 * Is));
  if (uNew > vcrit && Math.abs(uNew - uOld) > 2 * LED_NVT) {
    if (uOld > 0) {
      const arg = 1 + (uNew - uOld) / LED_NVT;
      return arg > 0 ? uOld + LED_NVT * Math.log(arg) : vcrit;
    }
    return LED_NVT * Math.log(uNew / LED_NVT);
  }
  return uNew;
}
