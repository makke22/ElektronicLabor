import { createContext, useContext, useEffect, useState, type Dispatch, type SetStateAction } from 'react';

/**
 * Reglerwerte im Entdecken per Link vorgeben (Lehrermodus).
 * Jeder geteilte Regler meldet seinen aktuellen Wert in einem Register an; „Teilen“ baut daraus
 * den Link. Beim Öffnen eines Links startet der Regler mit dem Wert aus der URL.
 * Die URL wird beim Ziehen nicht verändert: das würde bei jedem Schritt das ganze Modul neu zeichnen.
 */

/** Wandelt einen Wert in Text für die URL und zurück; ungültige Werte ergeben `undefined`. */
export interface PresetCodec<T> {
  parse: (text: string) => T | undefined;
  format: (value: T) => string;
}

/** Zahl ohne Rundungsrauschen (0,30000000000000004 → „0.3“) */
const tidy = (v: number) => String(Number(v.toPrecision(12)));

/** Zahl zwischen `min` und `max`; mit `step` auf das Raster des Reglers gerundet */
export function numberCodec(min: number, max: number, step?: number): PresetCodec<number> {
  return {
    parse: (text) => {
      if (text.trim() === '') return undefined;
      const n = Number(text);
      if (!Number.isFinite(n)) return undefined;
      const clamped = Math.min(max, Math.max(min, n));
      if (step === undefined) return clamped;
      return Number(tidy(min + Math.round((clamped - min) / step) * step));
    },
    format: tidy,
  };
}

/** Position in einer Werteliste (z. B. E-Reihe), 0 … length − 1 */
export function indexCodec(length: number): PresetCodec<number> {
  return {
    parse: (text) => {
      if (!/^\d+$/.test(text)) return undefined;
      const n = Number(text);
      return n < length ? n : undefined;
    },
    format: String,
  };
}

/**
 * Position in einer Werteliste, in der URL aber als lesbarer Wert: Index 7 in der E12-Liste → „r=470“.
 * So bleibt ein Link gültig, auch wenn die Liste später länger wird.
 */
export function listCodec(values: readonly number[]): PresetCodec<number> {
  return {
    parse: (text) => {
      if (text.trim() === '') return undefined;
      const n = Number(text);
      if (!Number.isFinite(n)) return undefined;
      // tolerant vergleichen: in der Liste kann Rundungsrauschen stecken (4,7 · 10⁻⁷ …)
      const i = values.findIndex((v) => Math.abs(v - n) <= 1e-9 * Math.max(Math.abs(v), Math.abs(n)));
      return i < 0 ? undefined : i;
    },
    format: (i) => tidy(values[i] ?? Number.NaN),
  };
}

/** Mehrere Positionen einer Werteliste, durch Komma getrennt (z. B. R1, R2, R3 → „r=1000,2200,4700“) */
export function listArrayCodec(
  values: readonly number[],
  minCount: number,
  maxCount = minCount,
): PresetCodec<number[]> {
  const one = listCodec(values);
  return {
    parse: (text) => {
      const parts = text.split(',').map(one.parse);
      if (parts.length < minCount || parts.length > maxCount || parts.some((p) => p === undefined))
        return undefined;
      return parts as number[];
    },
    format: (v) => v.map(one.format).join(','),
  };
}

/** Einer von festen Werten (Text oder Zahl) */
export function choiceCodec<T extends string | number>(options: readonly T[]): PresetCodec<T> {
  return {
    parse: (text) => options.find((o) => String(o) === text),
    format: String,
  };
}

export const flagCodec: PresetCodec<boolean> = {
  parse: (text) => (text === '1' ? true : text === '0' ? false : undefined),
  format: (v) => (v ? '1' : '0'),
};

/** Register der geteilten Reglerwerte einer Modulseite (Schlüssel → Text für die URL) */
export type PresetRegistry = Map<string, string>;

export interface PresetSource {
  registry: PresetRegistry;
  /**
   * Werte aus einem geöffneten Link. Die Modulseite übernimmt sie einmal und nimmt sie aus der
   * Adresse; beim Verlassen von „Entdecken“ verfallen sie (danach starten die Regler wie gewohnt).
   */
  initial: Readonly<Record<string, string>>;
}

export const PresetContext = createContext<PresetSource | null>(null);

const NO_VALUES: Readonly<Record<string, string>> = {};

/** Werte aus dem geöffneten Link (leer ohne Link oder ohne Modulseite) */
export function usePresetValues(): Readonly<Record<string, string>> {
  return useContext(PresetContext)?.initial ?? NO_VALUES;
}

/**
 * Wie `useState`, aber teilbar: Startwert aus der URL (falls gültig), aktueller Wert im Register.
 * `codec` muss außerhalb der Komponente stehen (gleiche Identität bei jedem Rendern).
 */
export function usePreset<T>(
  key: string,
  initial: T | (() => T),
  codec: PresetCodec<T>,
): [T, Dispatch<SetStateAction<T>>] {
  const values = usePresetValues();
  const [value, setValue] = useState<T>(() => {
    const fromUrl = readPreset(values, key, codec);
    if (fromUrl !== undefined) return fromUrl;
    return typeof initial === 'function' ? (initial as () => T)() : initial;
  });

  useSharedValue(key, value, codec);
  return [value, setValue];
}

/** Startwert aus der URL lesen (für Zustände, die nicht mit `usePreset` verwaltet werden) */
export function readPreset<T>(params: Readonly<Record<string, string>>, key: string, codec: PresetCodec<T>) {
  const text = params[key];
  return text === undefined ? undefined : codec.parse(text);
}

/** Aktuellen Wert im Register anmelden, damit „Versuch teilen“ ihn in den Link schreibt. */
export function useSharedValue<T>(key: string, value: T, codec: PresetCodec<T>) {
  const registry = useContext(PresetContext)?.registry;
  useEffect(() => {
    registry?.set(key, codec.format(value));
  }, [registry, key, codec, value]);

  // erst beim Verlassen abmelden (sonst springt die Reihenfolge im Link bei jedem Schritt)
  useEffect(() => {
    return () => {
      registry?.delete(key);
    };
  }, [registry, key]);
}
