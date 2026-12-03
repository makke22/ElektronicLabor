import { useSyncExternalStore } from 'react';
import { useReducedMotionConfig, type Transition } from 'framer-motion';

const forcedColorsQuery = '(forced-colors: active)';
function subscribeForcedColors(cb: () => void): () => void {
  if (typeof window === 'undefined' || !window.matchMedia) return () => {};
  const mql = window.matchMedia(forcedColorsQuery);
  mql.addEventListener('change', cb);
  return () => mql.removeEventListener('change', cb);
}
function getForcedColors(): boolean {
  return typeof window !== 'undefined' && !!window.matchMedia?.(forcedColorsQuery).matches;
}

/**
 * Spring-Presets nach Apple-Vorbild (kurze, gedämpfte Federn ohne Nachschwingen,
 * „bouncy“ nur für spielerische Rückmeldungen).
 */
export const springs = {
  /** Bedienelemente: Segment-Thumb, Toggle-Knopf – schnell, kein Überschwingen */
  snappy: { type: 'spring', stiffness: 520, damping: 40, mass: 1 },
  /** Flächen: Sheets, Panels, Seitenwechsel */
  gentle: { type: 'spring', stiffness: 260, damping: 32, mass: 1 },
  /** spielerische Rückmeldung, z. B. richtige Antwort */
  bouncy: { type: 'spring', stiffness: 400, damping: 18, mass: 0.9 },
} as const satisfies Record<string, Transition>;

export type SpringName = keyof typeof springs;

/** Übergang ohne Bewegung: Endzustand sofort. */
export const instant: Transition = { duration: 0 };

export interface ReducedMotionSafe {
  /** true, wenn das System oder die App-Einstellung reduzierte Bewegung verlangt */
  reduced: boolean;
  /** Liefert das Spring-Preset oder – bei reduzierter Bewegung – einen sofortigen Übergang. */
  transition: (name?: SpringName) => Transition;
}

/**
 * Berücksichtigt `prefers-reduced-motion` und `<MotionConfig reducedMotion="always">`
 * (App-Einstellung „Bewegung reduzieren“).
 */
export function useReducedMotionSafe(): ReducedMotionSafe {
  // In Windows-Kontrastdesigns (forced-colors) wären Zwischenzustände von Animationen schlecht lesbar.
  const forcedColors = useSyncExternalStore(subscribeForcedColors, getForcedColors, () => false);
  const reduced = (useReducedMotionConfig() ?? false) || forcedColors;
  return {
    reduced,
    transition: (name: SpringName = 'snappy') => (reduced ? instant : springs[name]),
  };
}
