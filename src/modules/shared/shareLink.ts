/** Link zu einer Aufgabe für die Klasse (alle Angaben stecken in der URL, kein Server). */

import { encodeTaskToken } from './taskToken';

/** Query-Wert, mit dem der Lösungsweg bis zur richtigen Antwort gesperrt ist (ältere, lesbare Links) */
export const SOLUTION_LOCKED = 'aus';

/** Query-Schlüssel für den verpackten Aufgaben-Link */
export const TASK_PARAM = 'a';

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
  // gesperrt: verpackt (`?a=…`), damit die Sperre nicht einfach aus der Adresse gelöscht wird
  const q = p.lockSolution
    ? new URLSearchParams({ [TASK_PARAM]: encodeTaskToken({ t: p.t, seed: p.seed, lock: true }) })
    : new URLSearchParams({ t: p.t, seed: String(p.seed) });
  return `${location.origin}${location.pathname}${route}?${q.toString()}`;
}

/** Query-Schlüssel und -Wert, mit denen ein Link direkt „Entdecken“ öffnet */
export const VIEW_PARAM = 'ansicht';
export const VIEW_DISCOVER = 'entdecken';

/** Schlüssel, die Üben und Ansicht belegen; Reglerwerte dürfen sie nicht verwenden */
export const RESERVED_PARAMS: readonly string[] = ['t', 'seed', 'loesung', TASK_PARAM, VIEW_PARAM];

/**
 * Link zu „Entdecken“ mit den aktuellen Reglerstellungen, z. B. `#/ohm?ansicht=entdecken&r=12&u=9`.
 * Schlüssel alphabetisch, damit derselbe Stand immer denselben Link (und QR-Code) ergibt.
 */
export function discoverLink(
  values: Readonly<Record<string, string>>,
  location: Pick<Location, 'origin' | 'pathname' | 'hash'>,
): string {
  const route = location.hash.startsWith('#/') ? (location.hash.split('?')[0] ?? '#/') : '#/';
  const q = new URLSearchParams({ [VIEW_PARAM]: VIEW_DISCOVER });
  for (const key of Object.keys(values).sort()) {
    if (!RESERVED_PARAMS.includes(key)) q.set(key, values[key] ?? '');
  }
  return `${location.origin}${location.pathname}${route}?${q.toString()}`;
}
