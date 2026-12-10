/** Link zu einer Aufgabe für die Klasse (alle Angaben stecken in der URL, kein Server). */

/** Query-Wert, mit dem der Lösungsweg bis zur richtigen Antwort gesperrt ist */
export const SOLUTION_LOCKED = 'aus';

export interface ShareParams {
  /** Vorlage, z. B. 'ohm-strom' */
  t: string;
  seed: number;
  /** Lösungsweg erst nach richtiger Antwort */
  lockSolution: boolean;
}

/**
 * Baut aus der aktuellen Adresse den Aufgaben-Link: gleiche Seite, gleiche Modul-Route,
 * Query nur mit Vorlage, Seed und (optional) Sperre.
 */
export function exerciseLink(
  p: ShareParams,
  location: Pick<Location, 'origin' | 'pathname' | 'hash'>,
): string {
  const route = location.hash.startsWith('#/') ? (location.hash.split('?')[0] ?? '#/') : '#/';
  const q = new URLSearchParams({ t: p.t, seed: String(p.seed) });
  if (p.lockSolution) q.set('loesung', SOLUTION_LOCKED);
  return `${location.origin}${location.pathname}${route}?${q.toString()}`;
}
