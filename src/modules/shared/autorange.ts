import type { Circuit } from '../../engine';
import { readMeter, type MeterReading } from '../../engine';

/** Strombereiche der mA-Buchse (Bereichsendwerte in A), vom kleinsten zum größten */
export const MA_RANGES: readonly number[] = [0.0002, 0.002, 0.02, 0.2];

export interface AutorangeMeasurement {
  reading: MeterReading;
  /** gewählter Bereich in A */
  range: number;
}

/**
 * Amperemeter `A1` mit automatischer Bereichswahl: der kleinste Bereich ohne OL und ohne
 * durchgebrannte Sicherung (wie ein Multimeter mit Autorange). Liegt der Strom über 200 mA,
 * bleibt das Ergebnis des größten Bereichs (OL bzw. Sicherung).
 */
const cache = new Map<string, AutorangeMeasurement>();
const CACHE_SIZE = 32;

export function autorange(build: (range: number) => Circuit, key?: string): AutorangeMeasurement {
  // Frame-Budget: Derselbe Zustand wird beim Regelschritt sofort (Anzeige) und kurz danach mit
  // niedriger Priorität (Schaltplan) gemessen – das zweite Mal aus dem Zwischenspeicher.
  if (key !== undefined) {
    const hit = cache.get(key);
    if (hit) return hit;
    const m = measure(build);
    if (cache.size >= CACHE_SIZE) cache.delete(cache.keys().next().value!);
    cache.set(key, m);
    return m;
  }
  return measure(build);
}

function measure(build: (range: number) => Circuit): AutorangeMeasurement {
  let last: AutorangeMeasurement | null = null;
  for (const range of MA_RANGES) {
    const reading = readMeter(build(range), 'A1');
    last = { reading, range };
    if (!reading.overload && !reading.events.some((e) => e.type === 'fuse-blown')) return last;
  }
  return last!;
}

/** Bereich als Text, z. B. „20 mA“ */
export function rangeLabel(range: number): string {
  return range < 0.001 ? `${Math.round(range * 1e6)} µA` : `${Math.round(range * 1e3)} mA`;
}
