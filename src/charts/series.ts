/** Linienmuster und Markierungen: Information hängt nie nur an der Farbe. */
export type LinePattern = 'solid' | 'dashed' | 'dotted' | 'dashdot';
/** Form der Punktmarkierung */
export type MarkerShape = 'cross' | 'diamond' | 'circle' | 'square';

/** Strichmuster in CSS-Pixeln (bei „dotted“ mit runden Enden gezeichnet) */
export const DASH: Readonly<Record<LinePattern, readonly number[]>> = {
  solid: [],
  dashed: [9, 5],
  dotted: [0.01, 5],
  dashdot: [10, 4, 0.01, 4],
};

/** Linienbreite in CSS-Pixeln */
export const LINE_WIDTH = 2.5;

/** Muster als SVG-`stroke-dasharray` (Legende) */
export function dashArray(pattern: LinePattern = 'solid'): string | undefined {
  const d = DASH[pattern];
  return d.length ? d.join(' ') : undefined;
}
