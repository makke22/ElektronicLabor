/**
 * Richtung der Kraft auf dem Bildschirm: Feld nach rechts (N links), Strom in das Blatt → Kraft nach unten.
 * F = I · l × B; jede Umpolung (Strom oder Feld) dreht die Kraft um.
 */
export function forceDown(I: number, fieldFlipped: boolean): boolean {
  return I > 0 !== fieldFlipped;
}
