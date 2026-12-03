/** Deterministischer Zufall für Aufgaben (Seed in der URL → alle sehen dieselben Werte). */
import { E12, E24 } from '../../engine';

export interface Rng {
  /** gleichverteilt in [0, 1) */
  next(): number;
  /** ganze Zahl in [min, max] (beide inklusive) */
  int(min: number, max: number): number;
  /** zufälliges Element einer nicht leeren Liste */
  pick<T>(list: readonly T[]): T;
}

/** mulberry32: kleiner, schneller 32-Bit-Generator. Gleicher Seed → gleiche Folge. */
export function createRng(seed: number): Rng {
  let a = Math.trunc(seed) >>> 0;
  const next = (): number => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const int = (min: number, max: number): number => min + Math.floor(next() * (max - min + 1));
  const pick = <T>(list: readonly T[]): T => {
    if (list.length === 0) throw new Error('pick: leere Liste');
    return list[int(0, list.length - 1)] as T;
  };
  return { next, int, pick };
}

/** Alle Normwerte der Reihe in [min, max] (inklusive), aufsteigend, z. B. 10 Ω … 100 kΩ */
export function eSeriesValues(series: 'E12' | 'E24', min: number, max: number): number[] {
  const list = series === 'E24' ? E24 : E12;
  const out: number[] = [];
  const lo = Math.floor(Math.log10(min)) - 1;
  const hi = Math.ceil(Math.log10(max)) + 1;
  for (let d = lo; d <= hi; d++) {
    for (const m of list) {
      // über die Zeichenkette rechnen, damit 4,7 · 10³ exakt 4700 ergibt
      const v = Number(`${m}e${d}`);
      if (v >= min * (1 - 1e-12) && v <= max * (1 + 1e-12)) out.push(v);
    }
  }
  return out;
}

/** Zufälliger E12-Wert in [min, max] */
export function pickE12(rng: Rng, min: number, max: number): number {
  const values = eSeriesValues('E12', min, max);
  if (values.length === 0) throw new Error(`pickE12: kein E12-Wert zwischen ${min} und ${max}`);
  return rng.pick(values);
}

/** Zufälliger E24-Wert in [min, max] */
export function pickE24(rng: Rng, min: number, max: number): number {
  const values = eSeriesValues('E24', min, max);
  if (values.length === 0) throw new Error(`pickE24: kein E24-Wert zwischen ${min} und ${max}`);
  return rng.pick(values);
}

/**
 * Zieht so lange neu, bis `ok` erfüllt ist (deterministisch, weil der Rng geseedet ist).
 * Nach `maxTries` Versuchen: Fehler – dann sind die Grenzen der Vorlage zu eng.
 */
export function drawUntil<T>(rng: Rng, draw: (rng: Rng) => T, ok: (value: T) => boolean, maxTries = 500): T {
  for (let i = 0; i < maxTries; i++) {
    const v = draw(rng);
    if (ok(v)) return v;
  }
  throw new Error('drawUntil: keine gültigen Werte gefunden');
}
