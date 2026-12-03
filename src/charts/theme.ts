/** Farben und Schrift für Canvas-Diagramme aus den Design-Tokens (src/ui/tokens.css). */

/** Farbrollen eines Diagramms. Physikfarben: Spannung Blau, Strom Rot/Orange, Widerstand Grau, Leistung Gelb. */
export type ChartColor = 'voltage' | 'current' | 'resistance' | 'power' | 'label';

export interface ChartTheme {
  colors: Record<ChartColor, string>;
  /** Text der Teilung */
  text: string;
  /** Rasterlinien */
  grid: string;
  /** Fläche hinter dem Diagramm (Halo um Markierungen und Beschriftungen) */
  surface: string;
  fontSize: number;
  fontFamily: string;
}

/** Token je Farbrolle; `-fg` erfüllt ≥ 4,5 : 1 auf allen Flächen (also auch 3 : 1 für Linien). */
export const COLOR_TOKENS: Readonly<Record<ChartColor, string>> = {
  voltage: '--q-voltage-fg',
  current: '--q-current-fg',
  resistance: '--q-resistance-fg',
  power: '--q-power-fg',
  label: '--color-label',
};

const FALLBACK: ChartTheme = {
  colors: {
    voltage: '#0050c8',
    current: '#c42e00',
    resistance: '#5c5c61',
    power: '#855d00',
    label: '#000000',
  },
  text: '#5c5c61',
  grid: 'rgba(60, 60, 67, 0.29)',
  surface: '#ffffff',
  fontSize: 12,
  fontFamily: 'system-ui, sans-serif',
};

/** Liest die Tokens am Element (berücksichtigt Theme-Inseln mit `data-theme`). */
export function readChartTheme(el: Element): ChartTheme {
  const cs = getComputedStyle(el);
  const v = (name: string, fallback: string) => cs.getPropertyValue(name).trim() || fallback;
  const colors = { ...FALLBACK.colors };
  for (const key of Object.keys(COLOR_TOKENS) as ChartColor[]) {
    colors[key] = v(COLOR_TOKENS[key], FALLBACK.colors[key]);
  }
  const fontSize = Number.parseFloat(cs.fontSize);
  return {
    colors,
    text: v('--color-label-secondary', FALLBACK.text),
    grid: v('--color-separator', FALLBACK.grid),
    surface: v('--chart-surface', v('--color-grouped-bg-secondary', FALLBACK.surface)),
    fontSize: Number.isFinite(fontSize) && fontSize > 0 ? fontSize : FALLBACK.fontSize,
    fontFamily: cs.fontFamily || FALLBACK.fontFamily,
  };
}

/**
 * Meldet Theme-Wechsel: `prefers-color-scheme` des Systems und Änderungen von `data-theme`
 * (am `<html>` und an Theme-Inseln darunter, z. B. in der Dev-Galerie). Liefert die Abmeldung.
 */
export function subscribeThemeChange(onChange: () => void): () => void {
  const cleanups: (() => void)[] = [];
  if (typeof window.matchMedia === 'function') {
    const mqls = ['(prefers-color-scheme: dark)', '(forced-colors: active)'].map((q) => window.matchMedia(q));
    for (const mql of mqls) {
      mql.addEventListener?.('change', onChange);
      cleanups.push(() => mql.removeEventListener?.('change', onChange));
    }
  }
  if (typeof MutationObserver === 'function') {
    const mo = new MutationObserver(onChange);
    mo.observe(document.documentElement, {
      attributes: true,
      subtree: true,
      attributeFilter: ['data-theme', 'data-presentation'],
    });
    cleanups.push(() => mo.disconnect());
  }
  return () => cleanups.forEach((fn) => fn());
}
