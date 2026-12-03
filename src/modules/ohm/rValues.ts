import { E12 } from '../../engine';

/**
 * Widerstandsregler: Normwerte der E12-Reihe (CEI EN 60063) von 10 Ω bis 10 kΩ.
 * 12 Rasterpunkte je Dekade – gleiche Reglerwege bedeuten gleiche Verhältnisse (logarithmisch),
 * und jeder Wert ist ein Widerstand, den es in der Werkstatt wirklich gibt.
 */
export const R_VALUES: readonly number[] = [
  ...[10, 100, 1000].flatMap((decade) => E12.map((v) => Number((v * decade).toPrecision(3)))),
  10_000,
];

export const R_DEFAULT_INDEX = Math.max(0, R_VALUES.indexOf(470));
